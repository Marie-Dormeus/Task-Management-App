package com.example.dto;

public class AuthResponse {
    private String accessToken;
    private String tokenType = "Bearer";
    private Long expiresInMs;
    private Long userId;
    private String email;
    private String fullName;

    // constructor
    public AuthResponse(String accessToken, Long expiresInMs, Long userId, String email, String fullName) {
        this.accessToken = accessToken;
        this.expiresInMs = expiresInMs;
        this.userId = userId;
        this.email = email;
        this.fullName = fullName;
    }

    // getters/setters
    public String getAccessToken() { return accessToken; }
    public void setAccessToken(String accessToken) { this.accessToken = accessToken; }
    public String getTokenType() { return tokenType; }
    public void setTokenType(String tokenType) { this.tokenType = tokenType; }
    public Long getExpiresInMs() { return expiresInMs; }
    public void setExpiresInMs(Long expiresInMs) { this.expiresInMs = expiresInMs; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
}
