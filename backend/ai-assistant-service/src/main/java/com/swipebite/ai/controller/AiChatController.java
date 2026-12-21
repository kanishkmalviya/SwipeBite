package com.swipebite.ai.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.swipebite.ai.dto.ChatRequest;
import com.swipebite.ai.dto.ChatResponse;
import com.swipebite.ai.mcp.McpToolContext;
import com.swipebite.ai.service.AiChatService;
import com.swipebite.ai.service.LlmService;

@RestController
@RequestMapping("/api/ai")
public class AiChatController {

    private final AiChatService aiChatService;
    private final LlmService llmService;

    public AiChatController(AiChatService aiChatService, LlmService llmService) {
        this.aiChatService = aiChatService;
        this.llmService = llmService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "llmConfigured", llmService.isConfigured()
        ));
    }

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> customerChat(
            @RequestBody ChatRequest request,
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        McpToolContext context = new McpToolContext(userId, "CUSTOMER", authorization);
        return ResponseEntity.ok(aiChatService.handleChat(request, context));
    }

    @PostMapping("/admin/chat")
    public ResponseEntity<ChatResponse> adminChat(
            @RequestBody ChatRequest request,
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        McpToolContext context = new McpToolContext(userId, "ADMIN", authorization);
        return ResponseEntity.ok(aiChatService.handleChat(request, context));
    }
}
