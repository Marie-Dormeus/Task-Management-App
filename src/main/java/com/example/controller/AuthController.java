package com.example.controller;

import com.example.dto.SignupRequest;
import com.example.entity.User;
import com.example.repository.UserRepository;
import com.example.service.CustomUserDetailsService;

import jakarta.servlet.http.*;
import jakarta.validation.Valid;

import org.springframework.http.*;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.web.csrf.CsrfToken;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;

    public AuthController(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          AuthenticationManager authenticationManager,
                          CustomUserDetailsService userDetailsService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.userDetailsService = userDetailsService;
    }

    // Expose CSRF token for SPA: frontend should GET this (credentials included) and then
    // include the returned token value as header "X-XSRF-TOKEN" in subsequent state-changing requests.
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        // token will be non-null because CookieCsrfTokenRepository is configured
        return Map.of("token", token.getToken());
    }

    @PostMapping("/signup")
    public ResponseEntity<?> signup(@Valid @RequestBody SignupRequest req, HttpServletRequest request) {
        if (userRepository.existsByEmail(req.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email already in use"));
        }
        User user = new User();
        user.setFullName(req.getFullName());
        user.setEmail(req.getEmail());
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        userRepository.save(user);

        // Authenticate and create session
        return loginInternal(req.getEmail(), req.getPassword(), request);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody Map<String, String> payload, HttpServletRequest request) {
        String email = payload.get("email");
        String password = payload.get("password");
        return loginInternal(email, password, request);
    }

    private ResponseEntity<?> loginInternal(String email, String password, HttpServletRequest request) {
        try {
            UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(email, password);
            Authentication auth = authenticationManager.authenticate(authToken);
            SecurityContextHolder.getContext().setAuthentication(auth);

            // create HTTP session (will be persisted by Spring Session JDBC)
            HttpSession session = request.getSession(true);

            // rotate session id to prevent session fixation
            try {
                request.changeSessionId();
            } catch (NoSuchMethodError | IllegalStateException ignored) {
                // best-effort: older Servlet API implementations may not support changeSessionId()
            }

            session.setAttribute("SPRING_SECURITY_CONTEXT", SecurityContextHolder.getContext());

            // return basic user info (frontend does not read cookies)
            User user = userDetailsService.loadUserEntityByEmail(email);
            return ResponseEntity.ok(Map.of(
                    "id", user.getId(),
                    "email", user.getEmail(),
                    "fullName", user.getFullName()
            ));
        } catch (AuthenticationException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid credentials"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();

        // clear security context for current thread
        SecurityContextHolder.clearContext();

        // clear cookie by setting max-age=0; Spring Session will remove server-side data
        ResponseCookie cookie = ResponseCookie.from("SESSION", "")
                .httpOnly(true)
                .path("/")
                .maxAge(0)
                .sameSite("None") // for dev; in prod choose appropriate sameSite
                .build();
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie.toString()).body(Map.of("msg", "Logged out"));
    }
}
