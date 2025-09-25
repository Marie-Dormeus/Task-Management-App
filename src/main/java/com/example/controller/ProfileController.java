package com.example.controller;

import com.example.dto.ProfileResponse;
import com.example.dto.UpdateProfileRequest;
import com.example.entity.User;
import com.example.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/user")
public class ProfileController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public ProfileController(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /**
     * Return profile details for the session user.
     * Matches the same authentication/session approach as your other controllers.
     */
    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication, HttpServletRequest request) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        String email = authentication.getName();
        Optional<User> ou = userRepository.findByEmail(email);
        if (ou.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        User u = ou.get();

        // session info (best-effort)
        HttpSession session = request.getSession(false);
        String lastLoginIso = null;
        String sessionExpiryIso = null;
        if (session != null) {
            try {
                long creation = session.getCreationTime();
                long lastAccessed = session.getLastAccessedTime();
                int maxInactive = session.getMaxInactiveInterval(); // seconds
                long expiry = lastAccessed + ((long) maxInactive) * 1000L;
                lastLoginIso = Instant.ofEpochMilli(creation).toString();
                sessionExpiryIso = Instant.ofEpochMilli(expiry).toString();
            } catch (Exception ignored) { }
        }

        ProfileResponse resp = new ProfileResponse(
                u.getId(),
                u.getEmail(),
                u.getFullName(),
                lastLoginIso,
                sessionExpiryIso
        );

        return ResponseEntity.ok(resp);
    }

    /**
     * Update the user's profile: full name and/or password.
     * If a password change is requested, require currentPassword and verify it.
     */
    @PatchMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody UpdateProfileRequest req,
                                           Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }

        String email = authentication.getName();
        Optional<User> ou = userRepository.findByEmail(email);
        if (ou.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        User user = ou.get();

        boolean changed = false;

        // update name if provided
        if (req.getName() != null && !req.getName().isBlank()) {
            user.setFullName(req.getName().trim());
            changed = true;
        }

        // handle password change
        if (req.getNewPassword() != null && !req.getNewPassword().isBlank()) {
            // require current password
            if (req.getCurrentPassword() == null || req.getCurrentPassword().isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Current password required to change password"));
            }
            // verify current password
            if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
                return ResponseEntity.status(403).body(Map.of("message", "Current password is incorrect"));
            }
            // set new password
            user.setPassword(passwordEncoder.encode(req.getNewPassword()));
            changed = true;
        }

        if (changed) {
            userRepository.save(user);
        }

        // respond with updated profile info (no sensitive fields)
        ProfileResponse resp = new ProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                null,
                null
        );
        return ResponseEntity.ok(resp);
    }
}
