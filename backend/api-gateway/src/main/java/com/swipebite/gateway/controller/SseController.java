package com.swipebite.gateway.controller;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.swipebite.gateway.service.JwtService;

import io.jsonwebtoken.Claims;

@RestController
@RequestMapping("/api/events")
public class SseController {

    private static final long SSE_TIMEOUT_MS = 5 * 60 * 1000L;

    private final JwtService jwtService;
    private final ConcurrentHashMap<Long, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<Long, String> userRoles = new ConcurrentHashMap<>();

    public SseController(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    /**
     * Opens a 5-minute SSE stream for the authenticated user identified by the JWT query parameter.
     */
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@RequestParam(name = "token", required = false) String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing JWT token");
        }

        String rawToken = token.startsWith("Bearer ") ? token.substring(7).trim() : token.trim();

        final Long userId;
        final String role;
        try {
            Claims claims = jwtService.extractClaims(rawToken);
            userId = extractUserId(claims);
            role = claims.get("role", String.class);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired JWT token", e);
        }

        if (userId == null || role == null || role.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid JWT claims");
        }

        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        emitters.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>()).add(emitter);
        userRoles.put(userId, role);

        emitter.onCompletion(() -> removeEmitter(userId, emitter));
        emitter.onTimeout(() -> {
            removeEmitter(userId, emitter);
            emitter.complete();
        });
        emitter.onError(ex -> removeEmitter(userId, emitter));

        try {
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data(Map.of("userId", userId, "role", role)));
        } catch (IOException | IllegalStateException e) {
            removeEmitter(userId, emitter);
            emitter.completeWithError(e);
        }

        return emitter;
    }

    /**
     * Sends an SSE event to all active connections for a specific userId.
     */
    public void sendToUser(Long userId, String eventName, Object data) {
        if (userId == null) {
            return;
        }
        List<SseEmitter> userEmitters = emitters.get(userId);
        if (userEmitters != null) {
            for (SseEmitter emitter : userEmitters) {
                sendEvent(userId, emitter, eventName, data);
            }
        }
    }

    /**
     * Broadcasts an SSE event to all connected users matching the given role.
     */
    public void broadcastByRole(String role, String eventName, Object data) {
        if (role == null || role.isBlank()) {
            return;
        }
        userRoles.forEach((userId, userRole) -> {
            if (role.equalsIgnoreCase(userRole)) {
                sendToUser(userId, eventName, data);
            }
        });
    }

    private void sendEvent(Long userId, SseEmitter emitter, String eventName, Object data) {
        try {
            SseEmitter.SseEventBuilder event = SseEmitter.event().data(data);
            if (eventName != null && !eventName.isBlank()) {
                event.name(eventName);
            }
            emitter.send(event);
        } catch (IOException | IllegalStateException ex) {
            removeEmitter(userId, emitter);
            emitter.completeWithError(ex);
        }
    }

    private void removeEmitter(Long userId, SseEmitter emitter) {
        List<SseEmitter> list = emitters.get(userId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(userId, list);
                userRoles.remove(userId);
            }
        }
    }

    private Long extractUserId(Claims claims) {
        Object rawUserId = claims.get("userId");
        if (rawUserId instanceof Number number) {
            return number.longValue();
        }
        if (rawUserId instanceof String str && !str.isBlank()) {
            return Long.parseLong(str);
        }
        return null;
    }
}
