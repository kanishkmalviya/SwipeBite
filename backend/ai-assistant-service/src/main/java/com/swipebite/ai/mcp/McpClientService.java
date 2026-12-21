package com.swipebite.ai.mcp;

import java.util.List;
import java.util.Map;
import java.util.UUID;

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
 * MCP Client communicating with the MCP Server over Streamable HTTP (JSON-RPC 2.0).
 */
@Service
public class McpClientService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String mcpServerUrl;

    public McpClientService(
            RestTemplate restTemplate,
            ObjectMapper objectMapper,
            @Value("${ai.mcp.server-url:http://localhost:8089/mcp}") String mcpServerUrl) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.mcpServerUrl = mcpServerUrl;
    }

    public List<Map<String, Object>> listTools(McpToolContext context) {
        Map<String, Object> rpcRequest = Map.of(
                "jsonrpc", "2.0",
                "id", UUID.randomUUID().toString(),
                "method", "tools/list",
                "params", Map.of()
        );
        Map<String, Object> result = sendRpc(rpcRequest, context);
        Object toolsObj = result.get("tools");
        if (toolsObj == null) {
            return List.of();
        }
        return objectMapper.convertValue(toolsObj, new TypeReference<>() {});
    }

    public Object callTool(String toolName, Map<String, Object> arguments, McpToolContext context) {
        Map<String, Object> rpcRequest = Map.of(
                "jsonrpc", "2.0",
                "id", UUID.randomUUID().toString(),
                "method", "tools/call",
                "params", Map.of(
                        "name", toolName,
                        "arguments", arguments != null ? arguments : Map.of()
                )
        );
        Map<String, Object> result = sendRpc(rpcRequest, context);
        return result.getOrDefault("structuredContent", result);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> sendRpc(Map<String, Object> rpcRequest, McpToolContext context) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (context.userId() != null) {
            headers.set("X-Authenticated-User-Id", String.valueOf(context.userId()));
        }
        if (context.role() != null) {
            headers.set("X-Authenticated-Role", context.role());
        }
        if (context.authorizationHeader() != null) {
            headers.set("Authorization", context.authorizationHeader());
        }

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(rpcRequest, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(mcpServerUrl, entity, Map.class);
        Map<String, Object> body = response.getBody();
        if (body == null) {
            throw new IllegalStateException("Empty response from MCP server");
        }
        if (body.containsKey("error")) {
            Map<String, Object> err = (Map<String, Object>) body.get("error");
            throw new IllegalStateException(String.valueOf(err.getOrDefault("message", "MCP error")));
        }
        Object res = body.get("result");
        return res instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    }
}
