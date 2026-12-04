
package com.swipebite.gateway.filter;

import java.io.IOException;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.swipebite.gateway.service.JwtService;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        System.out.println("\n========== GATEWAY JWT FILTER ==========");
        System.out.println("REQUEST URI: " + request.getRequestURI());

        String authHeader = request.getHeader("Authorization");

        System.out.println("AUTH HEADER: "
                + (authHeader == null ? "NOT PRESENT" : "PRESENT"));

        // No token: continue to Spring Security authorization rules
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {

            System.out.println("NO BEARER TOKEN - CONTINUING REQUEST");

            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);
        String authenticatedUserId;

        try {
            Claims claims = jwtService.extractClaims(token);

            String email = claims.getSubject();
            String role = claims.get("role", String.class);
            Long userId = claims.get("userId", Long.class);

            System.out.println("JWT EMAIL: " + email);
            System.out.println("JWT ROLE: " + role);
            System.out.println("JWT USER ID: " + userId);

            if (email == null || role == null || userId == null) {

                System.out.println("INVALID JWT CLAIMS");

                response.sendError(
                        HttpServletResponse.SC_UNAUTHORIZED,
                        "Invalid JWT token");

                return;
            }

            authenticatedUserId = userId.toString();

            if (SecurityContextHolder.getContext()
                    .getAuthentication() == null) {

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                email,
                                null,
                                List.of(
                                        new SimpleGrantedAuthority(
                                                "ROLE_" + role)));

                SecurityContextHolder.getContext()
                        .setAuthentication(authentication);
            }

        } catch (Exception e) {

            System.out.println(
                    "JWT VALIDATION ERROR: " + e.getMessage());

            response.sendError(
                    HttpServletResponse.SC_UNAUTHORIZED,
                    "Invalid or expired JWT token");

            return;
        }

        final String userIdHeader = authenticatedUserId;

        HttpServletRequestWrapper wrappedRequest =
                new HttpServletRequestWrapper(request) {

            @Override
            public String getHeader(String name) {

                if ("X-Authenticated-User-Id"
                        .equalsIgnoreCase(name)) {

                    return userIdHeader;
                }

                return super.getHeader(name);
            }

            @Override
            public Enumeration<String> getHeaders(String name) {

                if ("X-Authenticated-User-Id"
                        .equalsIgnoreCase(name)) {

                    return Collections.enumeration(
                            Collections.singletonList(userIdHeader));
                }

                return super.getHeaders(name);
            }
        };

        System.out.println("JWT FILTER COMPLETED");

        filterChain.doFilter(wrappedRequest, response);
    }
}
