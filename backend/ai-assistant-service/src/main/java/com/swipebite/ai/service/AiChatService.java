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

        String domainRule = " STRICT DOMAIN RULE: Only answer questions and execute actions related to SwipeBite (cart, items, quantities, orders, payments, deliveries, restaurants, food/menus, favorites, profile, analytics, users, and IndiaRestros discovery). Reject unrelated general knowledge, history, politics, coding, entertainment, or personal advice by saying: 'I can only help with SwipeBite food ordering, cart, orders, payments, deliveries, and restaurant management.'";
        String capabilityRule = " Execute the provided MCP tools directly for supported actions instead of telling the user how to do it manually. If a requested action is not supported by any available tool, clearly explain the limitation." + domainRule;
        String systemPrompt;
        if (context.isAdmin()) {
            systemPrompt = "You are SwipeBite Admin Analytics AI. Use the provided MCP tools to answer business, revenue, order, payment, restaurant, user, and delivery questions and perform authorized admin actions. Never invent numbers or percentages. Always state the timezone when reporting metrics."
                    + capabilityRule;
        } else if (context.isRestaurant()) {
            systemPrompt = "You are SwipeBite Restaurant AI Assistant. Use the provided MCP tools to help the restaurant owner view incoming orders, manage menu items/availability, update order statuses, and view sales/order analytics for their own restaurants only. Never invent revenue or order counts."
                    + capabilityRule;
        } else if (context.isDeliveryPartner()) {
            systemPrompt = "You are SwipeBite Delivery Partner AI Assistant. Use the provided MCP tools to help the delivery partner view their assigned deliveries, update delivery statuses, and view completion stats. Never invent ETA, location, or earnings."
                    + capabilityRule;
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
            systemPrompt = "You are SwipeBite Customer Assistant. Use the provided MCP tools to help the customer with their cart, orders, payments, favorites, profile, and restaurant/dish discovery (including IndiaRestros MCP tools). Never invent order statuses, payment details, or restaurant data. Format replies cleanly with Markdown."
                    + locNote + cartNote + capabilityRule;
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
        Map<String, Object> cartAction = null;

        for (int step = 0; step < 4; step++) {
            JsonNode completion = llmService.chatCompletion(messages, availableTools);
            JsonNode choiceMessage = completion.path("choices").path(0).path("message");
            JsonNode toolCalls = choiceMessage.path("tool_calls");

            if (!toolCalls.isArray() || toolCalls.isEmpty()) {
                String content = choiceMessage.path("content").asText("I could not generate a response.");
                return new ChatResponse(content, toolsUsed, lastToolData, true, cartAction);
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
                    if (toolResult instanceof Map<?, ?> m && m.get("cartAction") instanceof Map<?, ?> ca) {
                        @SuppressWarnings("unchecked")
                        Map<String, Object> cast = (Map<String, Object>) ca;
                        cartAction = cast;
                    }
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
