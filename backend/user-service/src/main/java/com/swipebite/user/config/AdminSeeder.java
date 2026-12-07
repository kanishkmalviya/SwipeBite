package com.swipebite.user.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.swipebite.user.entity.User;
import com.swipebite.user.repository.UserRepository;

@Component
public class AdminSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${ADMIN_SEED_EMAIL:}")
    private String adminEmail;

    @Value("${ADMIN_SEED_PASSWORD:}")
    private String adminPassword;

    @Value("${ADMIN_SEED_NAME:Super Admin}")
    private String adminName;

    @Value("${ADMIN_SEED_MOBILE:9999999999}")
    private String adminMobile;

    public AdminSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (adminEmail == null || adminEmail.isBlank()
                || adminPassword == null || adminPassword.isBlank()) {
            return;
        }
        if (userRepository.existsByRole("ADMIN")) {
            return;
        }

        User admin = new User();
        admin.setName(adminName);
        admin.setEmail(adminEmail.trim());
        admin.setPassword(passwordEncoder.encode(adminPassword));
        admin.setMobileNumber(adminMobile);
        admin.setRole("ADMIN");
        admin.setStatus("ACTIVE");

        userRepository.save(admin);
        log.info("Initial ADMIN account seeded for email: {}", adminEmail.trim());
    }
}
