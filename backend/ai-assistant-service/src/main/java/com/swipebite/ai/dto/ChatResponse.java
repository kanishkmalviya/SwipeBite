package com.swipebite.ai.dto;

import java.util.List;

public record ChatResponse(
        String reply,
        List<String> toolsUsed,
        Object data,
        boolean llmConfigured
) {
}
