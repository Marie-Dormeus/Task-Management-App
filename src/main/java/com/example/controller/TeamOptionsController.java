// package: com.example.controller
package com.example.controller;

import com.example.dto.TeamOptionDto;
import com.example.entity.Team;
import com.example.entity.TeamMember;
import com.example.entity.User;
import com.example.repository.TeamMemberRepository;
import com.example.repository.TeamRepository;
import com.example.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/teams")
public class TeamOptionsController {

    private final TeamRepository teamRepo;
    private final TeamMemberRepository memberRepo;
    private final UserRepository userRepo;

    public TeamOptionsController(TeamRepository teamRepo,
                                 TeamMemberRepository memberRepo,
                                 UserRepository userRepo) {
        this.teamRepo = teamRepo;
        this.memberRepo = memberRepo;
        this.userRepo = userRepo;
    }

    /**
     * Return the teams the session user either owns or is a member of.
     * Returns a simple array of { id, name } objects for populating <select>.
     */
    @GetMapping("/options")
    public ResponseEntity<?> myTeamOptions(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body("Unauthorized");
        }

        String email = authentication.getName();
        Optional<User> ou = userRepo.findByEmail(email);
        if (ou.isEmpty()) return ResponseEntity.status(401).body("Unauthorized");
        User user = ou.get();

        // Use a LinkedHashSet to keep stable ordering and avoid duplicates
        Set<Team> teams = new LinkedHashSet<>();

        // Teams where the user is the owner
        List<Team> owned = teamRepo.findByOwner(user);
        if (owned != null) teams.addAll(owned);

        // Teams where the user is a member
        List<TeamMember> memberships = memberRepo.findByUser(user);
        if (memberships != null) {
            memberships.forEach(m -> {
                if (m.getTeam() != null) teams.add(m.getTeam());
            });
        }

        List<TeamOptionDto> out = teams.stream()
                .map(t -> new TeamOptionDto(t.getId(), t.getName()))
                .collect(Collectors.toList());

        return ResponseEntity.ok(out);
    }
}
