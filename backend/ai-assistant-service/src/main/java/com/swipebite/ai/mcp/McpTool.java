package com.swipebite.ai.mcp;

import java.util.Map;

public interface McpTool {

    McpToolDefinition definition();

    Object execute(Map<String, Object> arguments, McpToolContext context);
}
