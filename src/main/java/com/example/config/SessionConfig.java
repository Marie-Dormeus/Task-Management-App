package com.example.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.session.web.http.DefaultCookieSerializer;

@Configuration
public class SessionConfig {

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.sameSite:None}")
    private String sameSite;

    @Bean
    public DefaultCookieSerializer cookieSerializer() {
        DefaultCookieSerializer serializer = new DefaultCookieSerializer();
        serializer.setCookieName("SESSION"); // Optional: default is "JSESSIONID". "SESSION" is fine.
        serializer.setUseHttpOnlyCookie(true);
        serializer.setSameSite(sameSite);     // "None" for cross-origin (dev), "Lax"/"Strict" in prod if same site.
        serializer.setUseSecureCookie(cookieSecure); // true in prod with HTTPS
        serializer.setCookiePath("/");
        return serializer;
    }
}
