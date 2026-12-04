package com.swipebite.notification.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.swipebite.notification.entity.UserNotification;

public interface NotificationRepository
        extends JpaRepository<UserNotification, Long> {

    List<UserNotification> findByUserId(Long userId);

    List<UserNotification> findByUserIdAndIsRead(
            Long userId, boolean isRead);

    Optional<UserNotification> findByIdAndUserId(
            Long id, Long userId);

    void deleteByIdAndUserId(Long id, Long userId);
}