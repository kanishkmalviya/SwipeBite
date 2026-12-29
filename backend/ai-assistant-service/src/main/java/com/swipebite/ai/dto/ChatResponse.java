package com.swipebite.ai.dto;

import java.util.List;
import java.util.Map;

public record ChatResponse(
        String reply,
        List<String> toolsUsed,
        Object data,
        boolean llmConfigured,
        Map<String, Object> cartAction
) {
    public ChatResponse(String reply, List<String> toolsUsed, Object data, boolean llmConfigured) {
        this(reply, toolsUsed, data, llmConfigured, null);
    }
}
