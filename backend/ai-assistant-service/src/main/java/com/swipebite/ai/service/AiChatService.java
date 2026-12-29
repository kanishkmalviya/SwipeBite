package com.swipebite.ai.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.swipebite.ai.dto.ChatRequest;
import com.swipebite.ai.dto.ChatResponse;
import com.swipebite.ai.mcp.McpClientService;
import com.swipebite.ai.mcp.McpToolContext;

@Service
public class AiChatService {

    private final McpClientService mcpClient;
    private final LlmService llmService;
    private final ObjectMapper objectMapper;

    public AiChatService(McpClientService mcpClient, LlmService llmService, ObjectMapper objectMapper) {
        this.mcpClient = mcpClient;
        this.llmService = llmService;
        this.objectMapper = objectMapper;
    }

    public int warmupTools(McpToolContext context) {
        return mcpClient.listTools(context).size();
    }

    public ChatResponse handleChat(ChatRequest request, McpToolContext context) {
        if (request == null || request.message() == null || request.message().isBlank()) {
            throw new IllegalArgumentException("Message cannot be empty");
        }

        List<Map<String, Object>> availableTools = mcpClient.listTools(context);

        if (!llmService.isConfigured()) {
            return new ChatResponse(
                    "AI Assistant is connected to SwipeBite MCP Server (" + availableTools.size()
                            + " tools available for " + context.role()
                            + "), but `LLM_API_KEY` is not configured yet on the backend.",
                    List.of(),
                    null,
                    false);
        }

        String scopeRule = " STRICT DOMAIN RULE: Only answer questions related to SwipeBite, cart items/quantities, orders, payments, deliveries, restaurants, food/menus, IndiaRestros discovery, or the user's live location food search. If the user asks anything unrelated (e.g. history, politics, general knowledge, coding, celebrities), politely decline and say: 'I can only help with SwipeBite cart, orders, payments, deliveries, restaurants, and food discovery.'";
        String systemPrompt;
        if (context.isAdmin()) {
            systemPrompt = "You are SwipeBite Admin Analytics AI. Use only the provided MCP tools to answer business, revenue, order, payment, restaurant, and delivery questions. Never invent numbers or percentages. Always state the timezone when reporting metrics."
                    + scopeRule;
        } else if (context.isRestaurant()) {
            systemPrompt = "You are SwipeBite Restaurant AI Assistant. Use only the provided MCP tools to help the restaurant owner view incoming orders, menu items, and sales/order analytics for their own restaurants only. Never invent revenue or order counts."
                    + scopeRule;
        } else if (context.isDeliveryPartner()) {
            systemPrompt = "You are SwipeBite Delivery Partner AI Assistant. Use only the provided MCP tools to help the delivery partner view their assigned deliveries, delivery details, and completion stats. Never invent ETA, location, or earnings."
                    + scopeRule;
        } else {
            String locNote = context.hasLiveLocation()
                    ? " The customer has live GPS tracking enabled (lat=" + context.latitude() + ", lon="
                            + context.longitude()
                            + "); prefer nearby search with lat/lon when they ask for nearby restaurants or dishes."
                    : "";
            String cartNote = "";
            if (request.cart() != null) {
                int count = request.cart().itemCount() != null ? request.cart().itemCount() : 0;
                double sub = request.cart().subtotal() != null ? request.cart().subtotal() : 0.0;
                cartNote = " CUSTOMER LIVE CART: " + count + " items, subtotal ₹" + sub
                        + ", items=" + request.cart().items()
                        + ". Clearly distinguish cart items from placed orders.";
            }
            systemPrompt = "You are SwipeBite Customer Assistant. Use only the provided MCP tools to help the customer track orders, check payment status, view their profile, and discover restaurants, dishes, menus, places, or table booking options (including IndiaRestros MCP tools for India-wide restaurant/dish discovery). Never invent order statuses, payment details, or restaurant data. Format replies cleanly with short sections and bullet points, without raw markdown symbols like ### or **."
                    + locNote + cartNote + scopeRule;
        }

        List<Map<String, Object>> messages = new ArrayList<>();
        messages.add(Map.of("role", "system", "content", systemPrompt));
        if (request.history() != null) {
            int start = Math.max(0, request.history().size() - 6);
            for (int i = start; i < request.history().size(); i++) {
                Map<String, String> h = request.history().get(i);
                if (h.get("role") != null && h.get("content") != null) {
                    messages.add(Map.of("role", h.get("role"), "content", h.get("content")));
                }
            }
        }
        messages.add(Map.of("role", "user", "content", request.message()));

        List<String> toolsUsed = new ArrayList<>();
        Object lastToolData = null;

        for (int step = 0; step < 4; step++) {
            JsonNode completion = llmService.chatCompletion(messages, availableTools);
            JsonNode choiceMessage = completion.path("choices").path(0).path("message");
            JsonNode toolCalls = choiceMessage.path("tool_calls");

            if (!toolCalls.isArray() || toolCalls.isEmpty()) {
                String content = choiceMessage.path("content").asText("I could not generate a response.");
                return new ChatResponse(content, toolsUsed, lastToolData, true);
            }

            Map<String, Object> assistantMsg = new LinkedHashMap<>();
            assistantMsg.put("role", "assistant");
            assistantMsg.put("content",
                    choiceMessage.path("content").isNull() ? "" : choiceMessage.path("content").asText(""));
            assistantMsg.put("tool_calls",
                    objectMapper.convertValue(toolCalls, new TypeReference<List<Map<String, Object>>>() {
                    }));
            messages.add(assistantMsg);

            for (JsonNode tc : toolCalls) {
                String toolCallId = tc.path("id").asText();
                String toolName = tc.path("function").path("name").asText();
                String argsJson = tc.path("function").path("arguments").asText("{}");

                Map<String, Object> args;
                try {
                    args = objectMapper.readValue(argsJson, new TypeReference<>() {
                    });
                } catch (Exception e) {
                    args = Map.of();
                }

                Object toolResult;
                try {
                    toolResult = mcpClient.callTool(toolName, args, context);
                    toolsUsed.add(toolName);
                    lastToolData = toolResult;
                } catch (Exception e) {
                    toolResult = Map.of("error", e.getMessage());
                }

                String resultText;
                try {
                    resultText = objectMapper.writeValueAsString(toolResult);
                } catch (Exception e) {
                    resultText = String.valueOf(toolResult);
                }

                messages.add(Map.of(
                        "role", "tool",
                        "tool_call_id", toolCallId,
                        "content", resultText));
            }
        }

        return new ChatResponse(
                "I gathered the requested data, but reached the maximum reasoning steps. Please try a more specific question.",
                toolsUsed,
                lastToolData,
                true);
    }
}
