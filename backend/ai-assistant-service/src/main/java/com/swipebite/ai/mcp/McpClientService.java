package com.swipebite.ai.mcp;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * MCP Client communicating with SwipeBite's internal MCP Server and
 * the external IndiaRestros MCP Server over Streamable HTTP (JSON-RPC 2.0).
 */
@Service
public class McpClientService {

    private static final Logger log = LoggerFactory.getLogger(McpClientService.class);

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String mcpServerUrl;
    private final String indiaRestrosMcpUrl;

    private volatile List<Map<String, Object>> cachedExternalTools = List.of();
    private final Set<String> externalToolNames = ConcurrentHashMap.newKeySet();

    public McpClientService(
            RestTemplate restTemplate,
            ObjectMapper objectMapper,
            @Value("${ai.mcp.server-url:http://localhost:8089/mcp}") String mcpServerUrl,
            @Value("${ai.mcp.indiarestros-url:https://indiarestros.com/mcp}") String indiaRestrosMcpUrl) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.mcpServerUrl = mcpServerUrl;
        this.indiaRestrosMcpUrl = indiaRestrosMcpUrl != null ? indiaRestrosMcpUrl.trim() : "";
    }

    public List<Map<String, Object>> listTools(McpToolContext context) {
        List<Map<String, Object>> combined = new ArrayList<>();

        Map<String, Object> rpcRequest = Map.of(
                "jsonrpc", "2.0",
                "id", UUID.randomUUID().toString(),
                "method", "tools/list",
                "params", Map.of()
        );
        Map<String, Object> result = sendRpc(mcpServerUrl, rpcRequest, context, true);
        Object toolsObj = result.get("tools");
        if (toolsObj != null) {
            List<Map<String, Object>> internalTools = objectMapper.convertValue(toolsObj, new TypeReference<>() {});
            combined.addAll(internalTools);
        }

        if (context.isCustomer() && !indiaRestrosMcpUrl.isEmpty()) {
            combined.addAll(getIndiaRestrosTools());
        }

        return combined;
    }

    public Object callTool(String toolName, Map<String, Object> arguments, McpToolContext context) {
        boolean isExternal = externalToolNames.contains(toolName);
        if (isExternal && !context.isCustomer()) {
            throw new SecurityException("External restaurant discovery tools are only available to CUSTOMER");
        }

        Map<String, Object> finalArgs = new java.util.LinkedHashMap<>(arguments != null ? arguments : Map.of());
        if (isExternal && context.hasLiveLocation()
                && ("search_restaurants".equals(toolName) || "search_dishes".equals(toolName))) {
            finalArgs.putIfAbsent("lat", context.latitude());
            finalArgs.putIfAbsent("lon", context.longitude());
        }

        Map<String, Object> rpcRequest = Map.of(
                "jsonrpc", "2.0",
                "id", UUID.randomUUID().toString(),
                "method", "tools/call",
                "params", Map.of(
                        "name", toolName,
                        "arguments", finalArgs
                )
        );

        String targetUrl = isExternal ? indiaRestrosMcpUrl : mcpServerUrl;
        Map<String, Object> result = sendRpc(targetUrl, rpcRequest, context, !isExternal);
        if (result.containsKey("structuredContent")) {
            return result.get("structuredContent");
        }
        return result.getOrDefault("content", result);
    }

    private List<Map<String, Object>> getIndiaRestrosTools() {
        if (!cachedExternalTools.isEmpty()) {
            return cachedExternalTools;
        }
        try {
            Map<String, Object> listReq = Map.of(
                    "jsonrpc", "2.0",
                    "id", UUID.randomUUID().toString(),
                    "method", "tools/list",
                    "params", Map.of()
            );
            Map<String, Object> result = sendRpc(indiaRestrosMcpUrl, listReq, null, false);
            Object toolsObj = result.get("tools");
            if (toolsObj != null) {
                List<Map<String, Object>> tools = objectMapper.convertValue(toolsObj, new TypeReference<>() {});
                externalToolNames.clear();
                for (Map<String, Object> t : tools) {
                    Object name = t.get("name");
                    if (name != null) {
                        externalToolNames.add(String.valueOf(name));
                    }
                }
                cachedExternalTools = List.copyOf(tools);
                log.info("Loaded {} tools from IndiaRestros MCP ({})", tools.size(), indiaRestrosMcpUrl);
                return cachedExternalTools;
            }
        } catch (Exception e) {
            log.warn("IndiaRestros MCP unavailable ({}): {}", indiaRestrosMcpUrl, e.getMessage());
        }
        return List.of();
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> sendRpc(
            String url,
            Map<String, Object> rpcRequest,
            McpToolContext context,
            boolean includeAuthHeaders) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON, MediaType.TEXT_EVENT_STREAM));

        if (includeAuthHeaders && context != null) {
            if (context.userId() != null) {
                headers.set("X-Authenticated-User-Id", String.valueOf(context.userId()));
            }
            if (context.role() != null) {
                headers.set("X-Authenticated-Role", context.role());
            }
            if (context.authorizationHeader() != null) {
                headers.set("Authorization", context.authorizationHeader());
            }
        }

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(rpcRequest, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
        Map<String, Object> body = response.getBody();
        if (body == null) {
            throw new IllegalStateException("Empty response from MCP server: " + url);
        }
        if (body.containsKey("error")) {
            Map<String, Object> err = (Map<String, Object>) body.get("error");
            throw new IllegalStateException(String.valueOf(err.getOrDefault("message", "MCP error")));
        }
        Object res = body.get("result");
        return res instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    }
}
