
package com.swipebite.gateway.config;

import jakarta.servlet.DispatcherType;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.restclient.RestClientCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.swipebite.gateway.filter.JwtAuthenticationFilter;

import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;

        @Value("${CORS_ALLOWED_ORIGINS:http://localhost:3000,http://localhost:5173}")
        private String corsAllowedOrigins;

        public SecurityConfig(
                        JwtAuthenticationFilter jwtAuthenticationFilter) {
                this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        }

        @Bean
        public RestClientCustomizer restClientCustomizer() {
                return restClientBuilder -> restClientBuilder.requestInterceptor((request, body, execution) -> {
                        request.getHeaders().set("Accept-Encoding", "identity");
                        return execution.execute(request, body);
                });
        }

        @Bean
        public CorsConfigurationSource corsConfigurationSource() {

                CorsConfiguration configuration = new CorsConfiguration();

                List<String> allowedOrigins = Arrays.stream(corsAllowedOrigins.split(","))
                                .map(String::trim)
                                .filter(origin -> !origin.isEmpty())
                                .toList();

                configuration.setAllowedOrigins(allowedOrigins);

                configuration.setAllowedMethods(
                                List.of("GET", "POST", "PUT", "PATCH",
                                                "DELETE", "OPTIONS"));

                configuration.setAllowedHeaders(
                                List.of("Authorization", "Content-Type",
                                                "X-Requested-With"));

                configuration.setExposedHeaders(
                                List.of("Authorization"));

                configuration.setAllowCredentials(true);

                UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();

                source.registerCorsConfiguration("/**", configuration);

                return source;
        }

        @Bean
        public SecurityFilterChain securityFilterChain(
                        HttpSecurity http) throws Exception {

                http
                                .cors(cors -> cors.configurationSource(
                                                corsConfigurationSource()))

                                .csrf(csrf -> csrf.disable())

                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(
                                                                SessionCreationPolicy.STATELESS))

                                .authorizeHttpRequests(auth -> auth

                                                .dispatcherTypeMatchers(
                                                                DispatcherType.ERROR,
                                                                DispatcherType.ASYNC)
                                                .permitAll()

                                                // CORS Preflight
                                                .requestMatchers(HttpMethod.OPTIONS, "/**")
                                                .permitAll()

                                                // Public APIs
                                                .requestMatchers(
                                                                "/api/auth/**",
                                                                "/api/users/register",
                                                                "/api/users/register/restaurant",
                                                                "/api/users/register/delivery-partner",
                                                                "/api/events/**")
                                                .permitAll()

                                                // Admin-only APIs
                                                .requestMatchers("/api/admin/**")
                                                .hasRole("ADMIN")

                                                // User Profile APIs (Customer, Restaurant, Delivery Partner, Admin)
                                                .requestMatchers("/api/users/**")
                                                .hasAnyRole("CUSTOMER", "RESTAURANT", "DELIVERY_PARTNER")

                                                // Restaurant APIs
                                                .requestMatchers(
                                                                HttpMethod.GET, "/api/restaurants/**")
                                                .hasAnyRole("CUSTOMER", "RESTAURANT")

                                                .requestMatchers(
                                                                HttpMethod.POST, "/api/restaurants/**")
                                                .hasRole("RESTAURANT")

                                                .requestMatchers(
                                                                HttpMethod.PUT, "/api/restaurants/**")
                                                .hasRole("RESTAURANT")

                                                .requestMatchers(
                                                                HttpMethod.DELETE, "/api/restaurants/**")
                                                .hasRole("RESTAURANT")

                                                // Delivery APIs
                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/deliveries/customer/**")
                                                .hasRole("CUSTOMER")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/deliveries/partner/**")
                                                .hasRole("DELIVERY_PARTNER")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/deliveries/order/**")
                                                .hasAnyRole(
                                                                "CUSTOMER", "RESTAURANT",
                                                                "DELIVERY_PARTNER")

                                                .requestMatchers(
                                                                HttpMethod.GET,
                                                                "/api/deliveries/*")
                                                .hasAnyRole(
                                                                "CUSTOMER", "RESTAURANT",
                                                                "DELIVERY_PARTNER")

                                                .requestMatchers(
                                                                HttpMethod.POST, "/api/deliveries")
                                                .hasRole("RESTAURANT")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/deliveries/*/assign/**")
                                                .hasAnyRole("RESTAURANT", "DELIVERY_PARTNER")

                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/deliveries/*/status")
                                                .hasRole("DELIVERY_PARTNER")

                                                // Payment APIs
                                                .requestMatchers("/api/payments/**")
                                                .hasRole("CUSTOMER")

                                                // Order APIs
                                                .requestMatchers(
                                                                HttpMethod.PUT,
                                                                "/api/orders/*/status")
                                                .hasAnyRole("RESTAURANT", "DELIVERY_PARTNER")

                                                // Swipe APIs
                                                .requestMatchers("/api/swipes/**")
                                                .hasRole("CUSTOMER")

                                                .anyRequest().authenticated())

                                .exceptionHandling(exception -> exception
                                                .authenticationEntryPoint(
                                                                new HttpStatusEntryPoint(
                                                                                HttpStatus.UNAUTHORIZED)))

                                .addFilterBefore(
                                                jwtAuthenticationFilter,
                                                UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }
}
