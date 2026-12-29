package com.swipebite.ai.client;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import com.swipebite.ai.mcp.McpToolContext;

@Component
public class SwipeBiteApiClient {

    private final RestTemplate restTemplate;
    private final String gatewayUrl;

    public SwipeBiteApiClient(
            RestTemplate restTemplate,
            @Value("${swipebite.gateway.url:http://localhost:8080}") String gatewayUrl) {
        this.restTemplate = restTemplate;
        this.gatewayUrl = gatewayUrl.endsWith("/") ? gatewayUrl.substring(0, gatewayUrl.length() - 1) : gatewayUrl;
    }

    public List<Map<String, Object>> getList(String path, McpToolContext context) {
        ResponseEntity<List<Map<String, Object>>> resp = restTemplate.exchange(
                gatewayUrl + path,
                HttpMethod.GET,
                new HttpEntity<>(buildHeaders(context)),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody() != null ? resp.getBody() : List.of();
    }

    public Map<String, Object> getMap(String path, McpToolContext context) {
        ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                gatewayUrl + path,
                HttpMethod.GET,
                new HttpEntity<>(buildHeaders(context)),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody() != null ? resp.getBody() : Map.of();
    }

    public Map<String, Object> put(String path, Object body, McpToolContext context) {
        HttpHeaders headers = buildHeaders(context);
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                gatewayUrl + path,
                HttpMethod.PUT,
                new HttpEntity<>(body, headers),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody() != null ? resp.getBody() : Map.of();
    }

    public Map<String, Object> patch(String path, Object body, McpToolContext context) {
        HttpHeaders headers = buildHeaders(context);
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                gatewayUrl + path,
                HttpMethod.PATCH,
                new HttpEntity<>(body, headers),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody() != null ? resp.getBody() : Map.of();
    }

    public Map<String, Object> post(String path, Object body, McpToolContext context) {
        HttpHeaders headers = buildHeaders(context);
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<Map<String, Object>> resp = restTemplate.exchange(
                gatewayUrl + path,
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                new ParameterizedTypeReference<>() {}
        );
        return resp.getBody() != null ? resp.getBody() : Map.of();
    }

    public void delete(String path, McpToolContext context) {
        restTemplate.exchange(
                gatewayUrl + path,
                HttpMethod.DELETE,
                new HttpEntity<>(buildHeaders(context)),
                Void.class
        );
    }

    private HttpHeaders buildHeaders(McpToolContext context) {
        HttpHeaders headers = new HttpHeaders();
        if (context != null && context.authorizationHeader() != null && !context.authorizationHeader().isBlank()) {
            headers.set("Authorization", context.authorizationHeader());
        }
        return headers;
    }
}
