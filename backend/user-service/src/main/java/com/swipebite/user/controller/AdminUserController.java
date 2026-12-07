package com.swipebite.user.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.swipebite.user.UserMapper;
import com.swipebite.user.dto.UserRequest;
import com.swipebite.user.dto.UserResponse;
import com.swipebite.user.entity.AdminAuditLog;
import com.swipebite.user.entity.User;
import com.swipebite.user.repository.AdminAuditLogRepository;
import com.swipebite.user.repository.UserRepository;
import com.swipebite.user.service.UserService;

@RestController
@RequestMapping("/api/admin")
public class AdminUserController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AdminAuditLogRepository auditLogRepository;

    public AdminUserController(
            UserService userService,
            UserRepository userRepository,
            UserMapper userMapper,
            PasswordEncoder passwordEncoder,
            AdminAuditLogRepository auditLogRepository) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserResponse>> listUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        List<UserResponse> users = userService.getAllUsers().stream()
                .filter(u -> role == null || role.isBlank()
                        || role.equalsIgnoreCase(u.getRole()))
                .filter(u -> status == null || status.isBlank()
                        || status.equalsIgnoreCase(u.getStatus() != null ? u.getStatus() : "ACTIVE"))
                .filter(u -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.trim().toLowerCase();
                    return (u.getName() != null && u.getName().toLowerCase().contains(q))
                            || (u.getEmail() != null && u.getEmail().toLowerCase().contains(q))
                            || (u.getMobileNumber() != null && u.getMobileNumber().toLowerCase().contains(q));
                })
                .map(userMapper::toResponse)
                .toList();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<UserResponse> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(userMapper.toResponse(userService.getUserById(id)));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<UserResponse> updateUserStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        String newStatus = body.get("status");
        if (newStatus == null || newStatus.isBlank()) {
            throw new IllegalArgumentException("Status is required");
        }
        String normalized = newStatus.trim().toUpperCase();
        if (!List.of("ACTIVE", "BLOCKED", "INACTIVE").contains(normalized)) {
            throw new IllegalArgumentException("Invalid status. Allowed: ACTIVE, BLOCKED, INACTIVE");
        }

        User currentAdmin = getAuthenticatedAdmin(authentication);
        if (currentAdmin != null && currentAdmin.getId().equals(id) && !"ACTIVE".equals(normalized)) {
            throw new IllegalArgumentException("Super Admin cannot disable their own account");
        }

        User target = userService.getUserById(id);
        if ("ADMIN".equalsIgnoreCase(target.getRole()) && !"ACTIVE".equals(normalized)) {
            throw new IllegalArgumentException("Cannot block or deactivate an ADMIN account");
        }

        target.setStatus(normalized);
        User saved = userRepository.save(target);

        recordAudit(currentAdmin != null ? currentAdmin.getId() : null,
                "USER_STATUS_UPDATED", "USER", id,
                "Updated status to " + normalized);

        return ResponseEntity.ok(userMapper.toResponse(saved));
    }

    @GetMapping("/profile")
    public ResponseEntity<UserResponse> getAdminProfile(Authentication authentication) {
        User admin = getAuthenticatedAdmin(authentication);
        if (admin == null) {
            throw new IllegalArgumentException("Authenticated admin not found");
        }
        return ResponseEntity.ok(userMapper.toResponse(admin));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateAdminProfile(
            @RequestBody UserRequest request,
            Authentication authentication) {
        User admin = getAuthenticatedAdmin(authentication);
        if (admin == null) {
            throw new IllegalArgumentException("Authenticated admin not found");
        }
        User updated = new User();
        updated.setName(request.getName());
        updated.setEmail(request.getEmail());
        updated.setMobileNumber(request.getMobileNumber());
        User saved = userService.updateUser(admin.getId(), updated);

        recordAudit(admin.getId(), "ADMIN_PROFILE_UPDATED", "USER", admin.getId(),
                "Updated admin profile");
        return ResponseEntity.ok(userMapper.toResponse(saved));
    }

    @PutMapping("/profile/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        User admin = getAuthenticatedAdmin(authentication);
        if (admin == null) {
            throw new IllegalArgumentException("Authenticated admin not found");
        }

        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");
        String confirmPassword = body.get("confirmPassword");

        if (currentPassword == null || newPassword == null || confirmPassword == null) {
            throw new IllegalArgumentException("All password fields are required");
        }
        if (!passwordEncoder.matches(currentPassword, admin.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new IllegalArgumentException("New password and confirm password do not match");
        }
        if (newPassword.length() < 6) {
            throw new IllegalArgumentException("New password must be at least 6 characters");
        }

        admin.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(admin);

        recordAudit(admin.getId(), "ADMIN_PASSWORD_CHANGED", "USER", admin.getId(),
                "Admin password changed");

        return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<List<AdminAuditLog>> getAuditLogs() {
        return ResponseEntity.ok(auditLogRepository.findTop50ByOrderByCreatedAtDesc());
    }

    private User getAuthenticatedAdmin(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            return null;
        }
        return userRepository.findByEmailAndRole(authentication.getName(), "ADMIN")
                .orElse(userRepository.findByEmail(authentication.getName()).orElse(null));
    }

    private void recordAudit(Long adminId, String action, String entityType, Long entityId, String details) {
        AdminAuditLog log = new AdminAuditLog();
        log.setAdminId(adminId);
        log.setAction(action);
        log.setTargetEntityType(entityType);
        log.setTargetEntityId(entityId);
        log.setDetails(details);
        auditLogRepository.save(log);
    }
}
