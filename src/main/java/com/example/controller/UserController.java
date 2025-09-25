package com.example.controller;

import com.example.entity.User;
import com.example.repository.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/user")
public class UserController {

    private final UserRepository users;

    public UserController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/me")
    public Object me(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return Map.of("error", "Unauthorized");
        }
        String email = authentication.getName();
        User u = users.findByEmail(email).orElse(null);
        if (u == null) return Map.of("error", "Unauthorized");
        return Map.of("id", u.getId(), "email", u.getEmail(), "fullName", u.getFullName());
    }

    @GetMapping("/dashboard")
    public Object dashboard() {
        return Map.of("welcome", "Protected dashboard", "timestamp", System.currentTimeMillis());
    }
}
