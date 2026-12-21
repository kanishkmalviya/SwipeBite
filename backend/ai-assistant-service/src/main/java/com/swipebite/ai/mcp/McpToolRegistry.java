package com.swipebite.ai.mcp;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class McpToolRegistry {

    private static final Logger log = LoggerFactory.getLogger(McpToolRegistry.class);

    private final Map<String, McpTool> tools = new LinkedHashMap<>();

    public McpToolRegistry(List<McpTool> toolBeans) {
        for (McpTool tool : toolBeans) {
            McpToolDefinition def = tool.definition();
            tools.put(def.name(), tool);
        }
        log.info("Registered {} MCP tools", tools.size());
    }

    public List<McpToolDefinition> listToolsForRole(String role) {
        return tools.values().stream()
                .map(McpTool::definition)
                .filter(def -> isRolePermitted(def.requiredRole(), role))
                .toList();
    }

    public Optional<McpTool> findTool(String name) {
        return Optional.ofNullable(tools.get(name));
    }

    public Object executeTool(String name, Map<String, Object> arguments, McpToolContext context) {
        McpTool tool = tools.get(name);
        if (tool == null) {
            throw new IllegalArgumentException("Unknown MCP tool: " + name);
        }
        String requiredRole = tool.definition().requiredRole();
        if (!isRolePermitted(requiredRole, context.role())) {
            throw new SecurityException("Access denied for MCP tool '" + name + "' (requires " + requiredRole + ")");
        }
        Map<String, Object> safeArgs = arguments != null ? arguments : Map.of();
        return tool.execute(safeArgs, context);
    }

    private boolean isRolePermitted(String requiredRole, String actualRole) {
        if (requiredRole == null || requiredRole.isBlank() || "ANY".equalsIgnoreCase(requiredRole)) {
            return true;
        }
        if (actualRole == null) {
            return false;
        }
        return requiredRole.equalsIgnoreCase(actualRole);
    }
}
