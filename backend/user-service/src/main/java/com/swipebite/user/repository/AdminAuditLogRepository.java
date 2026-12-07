package com.swipebite.user.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swipebite.user.entity.AdminAuditLog;

public interface AdminAuditLogRepository extends JpaRepository<AdminAuditLog, Long> {
    List<AdminAuditLog> findTop50ByOrderByCreatedAtDesc();
}
