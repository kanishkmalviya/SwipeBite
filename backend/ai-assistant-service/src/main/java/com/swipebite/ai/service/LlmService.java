package com.swipebite.ai.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class LlmService {

    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final int timeoutSeconds;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public LlmService(
            @Value("${ai.llm.api-key:}") String apiKey,
            @Value("${ai.llm.model:gpt-4o-mini}") String model,
            @Value("${ai.llm.base-url:https://api.openai.com/v1}") String baseUrl,
            @Value("${ai.llm.timeout-seconds:30}") int timeoutSeconds,
            ObjectMapper objectMapper) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.timeoutSeconds = timeoutSeconds;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isEmpty();
    }

    public JsonNode chatCompletion(List<Map<String, Object>> messages, List<Map<String, Object>> mcpTools) {
        if (!isConfigured()) {
            throw new IllegalStateException("LLM_API_KEY is not configured.");
        }

        try {
            List<Map<String, Object>> openAiTools = new ArrayList<>();
            for (Map<String, Object> tool : mcpTools) {
                openAiTools.add(Map.of(
                        "type", "function",
                        "function", Map.of(
                                "name", tool.get("name"),
                                "description", tool.get("description"),
                                "parameters", tool.get("inputSchema")
                        )
                ));
            }

            Map<String, Object> bodyMap = new LinkedHashMap<>();
            bodyMap.put("model", model);
            bodyMap.put("messages", messages);
            bodyMap.put("temperature", 0.2);
            if (!openAiTools.isEmpty()) {
                bodyMap.put("tools", openAiTools);
                bodyMap.put("tool_choice", "auto");
            }

            String jsonBody = objectMapper.writeValueAsString(bodyMap);
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/chat/completions"))
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            HttpResponse<String> response = null;
            for (int attempt = 0; attempt < 3; attempt++) {
                response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() != 503 && response.statusCode() != 429) {
                    break;
                }
                if (attempt < 2) {
                    Thread.sleep(1500L * (attempt + 1));
                }
            }

            if (response.statusCode() == 429) {
                throw new IllegalStateException("AI is busy right now (rate limit). Please try again in a few seconds.");
            }
            if (response.statusCode() == 503) {
                throw new IllegalStateException("Gemini is experiencing temporary high demand. Please retry in a moment.");
            }
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("LLM provider error (HTTP " + response.statusCode() + "): " + response.body());
            }
            return objectMapper.readTree(response.body());
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to contact LLM provider: " + e.getMessage(), e);
        }
    }
}
