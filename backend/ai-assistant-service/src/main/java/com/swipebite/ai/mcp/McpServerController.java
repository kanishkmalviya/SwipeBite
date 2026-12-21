package com.swipebite.ai.mcp;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Streamable HTTP MCP Server endpoint (JSON-RPC 2.0).
 * Supports initialize, tools/list, and tools/call.
 */
@RestController
@RequestMapping("/mcp")
public class McpServerController {

    private final McpToolRegistry toolRegistry;
    private final ObjectMapper objectMapper;
    private final String protocolVersion;

    public McpServerController(
            McpToolRegistry toolRegistry,
            ObjectMapper objectMapper,
            @Value("${ai.mcp.protocol-version:2024-11-05}") String protocolVersion) {
        this.toolRegistry = toolRegistry;
        this.objectMapper = objectMapper;
        this.protocolVersion = protocolVersion;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> handleJsonRpc(
            @RequestBody Map<String, Object> request,
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Authenticated-Role", required = false) String role,
            @RequestHeader(value = "Authorization", required = false) String authorization) {

        Object id = request.get("id");
        String method = String.valueOf(request.getOrDefault("method", ""));
        @SuppressWarnings("unchecked")
        Map<String, Object> params = request.get("params") instanceof Map<?, ?> m
                ? (Map<String, Object>) m
                : Map.of();

        McpToolContext context = new McpToolContext(userId, role, authorization);

        try {
            return switch (method) {
                case "initialize" -> ResponseEntity.ok(jsonRpcResult(id, Map.of(
                        "protocolVersion", protocolVersion,
                        "capabilities", Map.of("tools", Map.of("listChanged", false)),
                        "serverInfo", Map.of("name", "swipebite-mcp-server", "version", "1.0.0")
                )));
                case "tools/list" -> {
                    List<Map<String, Object>> toolList = toolRegistry.listToolsForRole(role).stream()
                            .map(def -> {
                                Map<String, Object> item = new LinkedHashMap<>();
                                item.put("name", def.name());
                                item.put("description", def.description());
                                item.put("inputSchema", def.inputSchema());
                                return item;
                            })
                            .toList();
                    yield ResponseEntity.ok(jsonRpcResult(id, Map.of("tools", toolList)));
                }
                case "tools/call" -> {
                    String toolName = String.valueOf(params.getOrDefault("name", ""));
                    @SuppressWarnings("unchecked")
                    Map<String, Object> arguments = params.get("arguments") instanceof Map<?, ?> a
                            ? (Map<String, Object>) a
                            : Map.of();
                    Object result = toolRegistry.executeTool(toolName, arguments, context);
                    String textPayload = objectMapper.writeValueAsString(result);
                    yield ResponseEntity.ok(jsonRpcResult(id, Map.of(
                            "content", List.of(Map.of("type", "text", "text", textPayload)),
                            "structuredContent", result,
                            "isError", false
                    )));
                }
                default -> ResponseEntity.ok(jsonRpcError(id, -32601, "Method not found: " + method));
            };
        } catch (SecurityException se) {
            return ResponseEntity.ok(jsonRpcError(id, -32003, se.getMessage()));
        } catch (IllegalArgumentException iae) {
            return ResponseEntity.ok(jsonRpcError(id, -32602, iae.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.ok(jsonRpcError(id, -32603, "MCP tool execution failed: " + e.getMessage()));
        }
    }

    private Map<String, Object> jsonRpcResult(Object id, Object result) {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("jsonrpc", "2.0");
        resp.put("id", id);
        resp.put("result", result);
        return resp;
    }

    private Map<String, Object> jsonRpcError(Object id, int code, String message) {
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("jsonrpc", "2.0");
        resp.put("id", id);
        resp.put("error", Map.of("code", code, "message", message));
        return resp;
    }
}
