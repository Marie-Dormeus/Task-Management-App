package com.example.controller;

import com.example.dto.*;
import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;


import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/teams")
public class TeamController {

    private final TeamRepository teamRepo;
    private final TeamMemberRepository memberRepo;
    private final TeamInviteRepository inviteRepo;
    private final UserRepository userRepo;
    private final TaskRepository taskRepo;

    public TeamController(TeamRepository teamRepo,
                          TeamMemberRepository memberRepo,
                          TeamInviteRepository inviteRepo,
                          UserRepository userRepo,
                          TaskRepository taskRepo) {
        this.teamRepo = teamRepo;
        this.memberRepo = memberRepo;
        this.inviteRepo = inviteRepo;
        this.userRepo = userRepo;
        this.taskRepo = taskRepo;
    }

    // Create a team; session user becomes owner and admin member
    @PostMapping
    public ResponseEntity<?> createTeam(@RequestBody CreateTeamRequest req, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body("Unauthorized");

        String email = authentication.getName();
        User owner = userRepo.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body("Unauthorized");

        // basic validation
        if (req.getName() == null || req.getName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Team name required"));
        }

        // check uniqueness of team name
        if (teamRepo.findByName(req.getName()).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Team name already exists"));
        }

        Team t = new Team();
        t.setName(req.getName());
        t.setDescription(req.getDescription());
        t.setVisibility(req.getVisibility() == null ? "private" : req.getVisibility());
        t.setOwner(owner);
        Team saved = teamRepo.save(t);

        // create admin membership
        TeamMember admin = new TeamMember();
        admin.setTeam(saved);
        admin.setUser(owner);
        admin.setRole("ADMIN");
        memberRepo.save(admin);

        // build response
        TeamMemberDto md = new TeamMemberDto(admin.getId(), owner.getId(), owner.getFullName(), owner.getEmail(), admin.getRole());
        TeamResponse resp = new TeamResponse(saved.getId(), saved.getName(), saved.getDescription(), saved.getVisibility(), List.of(md));
        return ResponseEntity.status(201).body(resp);
    }

    // Return teams created by the session user along with their members (used by Team Members tab)
    @GetMapping("/my")
    public ResponseEntity<?> myTeams(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body("Unauthorized");

        String email = authentication.getName();
        User owner = userRepo.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body("Unauthorized");

        List<Team> teams = teamRepo.findByOwner(owner);

        List<TeamResponse> out = teams.stream().map(t -> {
            List<TeamMember> members = memberRepo.findByTeam(t);
            List<TeamMemberDto> mlist = members.stream().map(m -> {
                User u = m.getUser();
                return new TeamMemberDto(m.getId(), u.getId(), u.getFullName(), u.getEmail(), m.getRole());
            }).collect(Collectors.toList());
            return new TeamResponse(t.getId(), t.getName(), t.getDescription(), t.getVisibility(), mlist);
        }).collect(Collectors.toList());

        return ResponseEntity.ok(out);
    }

    // Shared tasks: check user-created teams, find tasks whose Task.team matches team name
    @GetMapping("/shared-tasks")
    public ResponseEntity<?> sharedTasks(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body("Unauthorized");

        String email = authentication.getName();
        User owner = userRepo.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body("Unauthorized");

        List<Team> teams = teamRepo.findByOwner(owner);
        if (teams.isEmpty()) return ResponseEntity.ok(List.of());

        List<String> teamNames = teams.stream().map(Team::getName).collect(Collectors.toList());
        List<Task> tasks = taskRepo.findByTeamIn(teamNames);

        // If TaskResponse DTO exists (we created it earlier), reuse it:
        List<com.example.dto.TaskResponse> resp = tasks.stream().map(t -> new com.example.dto.TaskResponse(
                t.getId(),
                t.getTitle(),
                t.getDueDate() != null ? t.getDueDate().toString() : null,
                t.getPriority(),
                t.getType(),
                t.getTeam()
        )).collect(Collectors.toList());

        return ResponseEntity.ok(resp);
    }

    // Invite a user (by email) to a team. Creates a TeamInvite entry.
    @PostMapping("/{teamId}/invite")
    public ResponseEntity<?> inviteToTeam(@PathVariable Long teamId, @RequestBody InviteRequest req, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body("Unauthorized");

        String email = authentication.getName();
        User inviter = userRepo.findByEmail(email).orElse(null);
        if (inviter == null) return ResponseEntity.status(401).body("Unauthorized");

        Optional<Team> ot = teamRepo.findById(teamId);
        if (ot.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "Team not found"));

        Team team = ot.get();

        // only team owner or admin can invite - check membership
        boolean canInvite = false;
        Optional<TeamMember> tm = memberRepo.findByTeamAndUser(team, inviter);
        if (team.getOwner().getId().equals(inviter.getId())) canInvite = true;
        if (tm.isPresent() && "ADMIN".equalsIgnoreCase(tm.get().getRole())) canInvite = true;
        if (!canInvite) return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));

        String invitedEmail = (req.getInvitedEmail() != null ? req.getInvitedEmail().trim() : "");
        if (invitedEmail.isBlank()) return ResponseEntity.badRequest().body(Map.of("error", "invitedEmail is required"));

        if (inviteRepo.existsByTeamIdAndInvitedEmail(teamId, invitedEmail)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invite already sent"));
        }

        // if target user is already member
        Optional<User> maybeUser = userRepo.findByEmail(invitedEmail);
        if (maybeUser.isPresent()) {
            if (memberRepo.existsByTeamAndUser(team, maybeUser.get())) {
                return ResponseEntity.badRequest().body(Map.of("error", "User already a team member"));
            }
        }

        TeamInvite invite = new TeamInvite();
        invite.setTeam(team);
        invite.setInvitedBy(inviter);
        invite.setInvitedEmail(invitedEmail);
        TeamInvite saved = inviteRepo.save(invite);

        InviteResponse r = new InviteResponse();
        r.setId(saved.getId());
        r.setTeamId(team.getId());
        r.setTeamName(team.getName());
        r.setInvitedEmail(saved.getInvitedEmail());
        r.setInvitedByName(inviter.getFullName());
        return ResponseEntity.status(201).body(r);
    }

    // Get pending invites for the logged-in user
    @GetMapping("/invites/me")
    public ResponseEntity<?> myInvites(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body("Unauthorized");

        String email = authentication.getName();
        List<TeamInvite> invites = inviteRepo.findByInvitedEmail(email);
        List<InviteResponse> out = invites.stream().map(i -> {
            InviteResponse r = new InviteResponse();
            r.setId(i.getId());
            r.setTeamId(i.getTeam().getId());
            r.setTeamName(i.getTeam().getName());
            r.setInvitedEmail(i.getInvitedEmail());
            r.setInvitedByName(i.getInvitedBy().getFullName());
            return r;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(out);
    }

    // Accept an invite (inviteId). Invite must be addressed to session user's email.
    @PostMapping("/invites/{inviteId}/accept")
    public ResponseEntity<?> acceptInvite(@PathVariable Long inviteId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body("Unauthorized");

        String email = authentication.getName();
        User user = userRepo.findByEmail(email).orElse(null);
        if (user == null) return ResponseEntity.status(401).body("Unauthorized");

        Optional<TeamInvite> oi = inviteRepo.findById(inviteId);
        if (oi.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "Invite not found"));

        TeamInvite invite = oi.get();
        if (!invite.getInvitedEmail().equalsIgnoreCase(email)) {
            return ResponseEntity.status(403).body(Map.of("error", "Invite not for this user"));
        }

        Team team = invite.getTeam();

        // create membership if not exists
        if (!memberRepo.existsByTeamAndUser(team, user)) {
            TeamMember member = new TeamMember();
            member.setTeam(team);
            member.setUser(user);
            member.setRole("MEMBER");
            memberRepo.save(member);
        }

        // remove invite
        inviteRepo.delete(invite);

        return ResponseEntity.ok(Map.of("msg", "Invite accepted"));
    }

    // Import at top of file if not already:
// import org.springframework.transaction.annotation.Transactional;

    @DeleteMapping("/invites/{inviteId}")
    @Transactional
    public ResponseEntity<?> declineInvite(@PathVariable Long inviteId, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated())
            return ResponseEntity.status(401).body("Unauthorized");

        String email = authentication.getName();
        // We don't necessarily need a User object to validate email, but you can look up if you prefer
        Optional<TeamInvite> oi = inviteRepo.findById(inviteId);
        if (oi.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "Invite not found"));

        TeamInvite invite = oi.get();
        // Ensure the invite belongs to the logged-in user's email
        if (!invite.getInvitedEmail().equalsIgnoreCase(email)) {
            return ResponseEntity.status(403).body(Map.of("error", "Invite not for this user"));
        }

        // Delete the invite (transactional ensures integrity)
        inviteRepo.delete(invite);

        return ResponseEntity.ok(Map.of("msg", "Invite declined"));
    }

}
