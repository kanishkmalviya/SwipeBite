package com.swipebite.ai.controller;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
    private final ObjectMapper objectMapper;

    public AiChatController(AiChatService aiChatService, LlmService llmService, ObjectMapper objectMapper) {
        this.aiChatService = aiChatService;
        this.llmService = llmService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "llmConfigured", llmService.isConfigured()
        ));
    }

    @PostMapping("/warmup")
    public ResponseEntity<Map<String, Object>> warmup(
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-Authenticated-Role", required = false) String role,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long resolvedUserId = resolveUserId(userId, authorization);
        String resolvedRole = (role != null && !role.isBlank()) ? role : "CUSTOMER";
        McpToolContext context = new McpToolContext(resolvedUserId, resolvedRole, authorization);
        int toolCount = aiChatService.warmupTools(context);
        return ResponseEntity.ok(Map.of(
                "status", "WARMED_UP",
                "role", resolvedRole,
                "toolsCached", toolCount,
                "llmConfigured", llmService.isConfigured()
        ));
    }

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> customerChat(
            @RequestBody ChatRequest request,
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long resolvedUserId = resolveUserId(userId, authorization);
        if (resolvedUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        ChatRequest.UserLocation loc = request != null ? request.location() : null;
        McpToolContext context = (loc != null && loc.isValid())
                ? new McpToolContext(resolvedUserId, "CUSTOMER", authorization,
                        loc.latitude(), loc.longitude(), loc.accuracy(), true)
                : new McpToolContext(resolvedUserId, "CUSTOMER", authorization);
        return ResponseEntity.ok(aiChatService.handleChat(request, context));
    }

    @PostMapping("/admin/chat")
    public ResponseEntity<ChatResponse> adminChat(
            @RequestBody ChatRequest request,
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long resolvedUserId = resolveUserId(userId, authorization);
        if (resolvedUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        McpToolContext context = new McpToolContext(resolvedUserId, "ADMIN", authorization);
        return ResponseEntity.ok(aiChatService.handleChat(request, context));
    }

    @PostMapping("/restaurant/chat")
    public ResponseEntity<ChatResponse> restaurantChat(
            @RequestBody ChatRequest request,
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long resolvedUserId = resolveUserId(userId, authorization);
        if (resolvedUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        McpToolContext context = new McpToolContext(resolvedUserId, "RESTAURANT", authorization);
        return ResponseEntity.ok(aiChatService.handleChat(request, context));
    }

    @PostMapping("/delivery/chat")
    public ResponseEntity<ChatResponse> deliveryChat(
            @RequestBody ChatRequest request,
            @RequestHeader(value = "X-Authenticated-User-Id", required = false) Long userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        Long resolvedUserId = resolveUserId(userId, authorization);
        if (resolvedUserId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        McpToolContext context = new McpToolContext(resolvedUserId, "DELIVERY_PARTNER", authorization);
        return ResponseEntity.ok(aiChatService.handleChat(request, context));
    }

    private Long resolveUserId(Long headerUserId, String authorization) {
        if (headerUserId != null) {
            return headerUserId;
        }
        if (authorization != null && authorization.startsWith("Bearer ")) {
            try {
                String[] parts = authorization.substring(7).split("\\.");
                if (parts.length >= 2) {
                    String payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
                    JsonNode node = objectMapper.readTree(payload);
                    if (node.hasNonNull("userId")) {
                        return node.get("userId").asLong();
                    }
                }
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ChatResponse> handleException(Exception ex) {
        String msg = ex.getMessage() != null ? ex.getMessage() : ex.getClass().getSimpleName();
        return ResponseEntity.ok(new ChatResponse(
                "AI Assistant error: " + msg,
                List.of(),
                null,
                llmService.isConfigured()
        ));
    }
}
