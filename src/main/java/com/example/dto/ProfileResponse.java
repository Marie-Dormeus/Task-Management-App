package com.example.dto;

public class ProfileResponse {
    private Long id;
    private String email;
    private String name;
    private String lastLogin;
    private String sessionExpiry;

    public ProfileResponse() {}

    public ProfileResponse(Long id, String email, String name, String lastLogin, String sessionExpiry) {
        this.id = id;
        this.email = email;
        this.name = name;
        this.lastLogin = lastLogin;
        this.sessionExpiry = sessionExpiry;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getLastLogin() { return lastLogin; }
    public void setLastLogin(String lastLogin) { this.lastLogin = lastLogin; }

    public String getSessionExpiry() { return sessionExpiry; }
    public void setSessionExpiry(String sessionExpiry) { this.sessionExpiry = sessionExpiry; }
}
