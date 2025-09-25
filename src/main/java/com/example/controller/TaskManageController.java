package com.example.controller;

import com.example.dto.UpdateTaskRequest;
import com.example.dto.TaskManageResponse;
import com.example.entity.Task;
import com.example.entity.User;
import com.example.repository.TaskRepository;
import com.example.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/tasks/manage")
public class TaskManageController {

    private final TaskRepository tasks;
    private final UserRepository users;

    public TaskManageController(TaskRepository tasks, UserRepository users) {
        this.tasks = tasks;
        this.users = users;
    }

    // Return tasks for the logged-in user (full info including status)
    @GetMapping("/my")
    public ResponseEntity<?> myTasks(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body("Unauthorized");
        }
        String email = authentication.getName();
        User owner = users.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body("Unauthorized");

        List<TaskManageResponse> out = tasks.findByOwner(owner).stream()
                .map(t -> new TaskManageResponse(
                        t.getId(),
                        t.getTitle(),
                        t.getDueDate() != null ? t.getDueDate().toString() : null,
                        t.getPriority(),
                        t.getType(),
                        t.getTeam(),
                        t.getStatus()
                ))
                .collect(Collectors.toList());
        return ResponseEntity.ok(out);
    }

    // Update task (only allowed for owner)
    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateTask(@PathVariable Long id, @RequestBody UpdateTaskRequest req, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        String email = authentication.getName();
        User owner = users.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        Optional<Task> ot = tasks.findById(id);
        if (ot.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "Task not found"));

        Task t = ot.get();
        if (!t.getOwner().getId().equals(owner.getId())) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }

        if (req.getTitle() != null) t.setTitle(req.getTitle());
        if (req.getDueDate() != null && !req.getDueDate().isBlank()) {
            t.setDueDate(LocalDate.parse(req.getDueDate()));
        } else if (req.getDueDate() != null && req.getDueDate().isBlank()) {
            t.setDueDate(null);
        }
        if (req.getPriority() != null) t.setPriority(req.getPriority());
        if (req.getType() != null) t.setType(req.getType());
        if (req.getTeam() != null) t.setTeam(req.getTeam());

        Task saved = tasks.save(t);
        TaskManageResponse resp = new TaskManageResponse(
                saved.getId(),
                saved.getTitle(),
                saved.getDueDate() != null ? saved.getDueDate().toString() : null,
                saved.getPriority(),
                saved.getType(),
                saved.getTeam(),
                saved.getStatus()
        );
        return ResponseEntity.ok(resp);
    }

    // Delete task (owner only)
    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteTask(@PathVariable Long id, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        String email = authentication.getName();
        User owner = users.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        Optional<Task> ot = tasks.findById(id);
        if (ot.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "Task not found"));

        Task t = ot.get();
        if (!t.getOwner().getId().equals(owner.getId())) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }

        tasks.delete(t);
        return ResponseEntity.ok(Map.of("msg", "Deleted"));
    }

    // Mark status endpoint: accepts {"status":"TODO"|"IN_PROGRESS"|"DONE"}
    @PostMapping("/{id}/status")
    @Transactional
    public ResponseEntity<?> changeStatus(@PathVariable Long id, @RequestBody java.util.Map<String,String> body, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        String requested = body.get("status");
        if (requested == null) return ResponseEntity.badRequest().body(Map.of("error", "status required"));

        final var allowed = List.of("TODO", "IN_PROGRESS", "DONE");
        if (!allowed.contains(requested)) {
            return ResponseEntity.badRequest().body(Map.of("error", "invalid status"));
        }

        String email = authentication.getName();
        User owner = users.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

        Optional<Task> ot = tasks.findById(id);
        if (ot.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "Task not found"));
        Task t = ot.get();
        if (!t.getOwner().getId().equals(owner.getId())) {
            return ResponseEntity.status(403).body(Map.of("error", "Forbidden"));
        }

        t.setStatus(requested);
        Task saved = tasks.save(t);

        TaskManageResponse resp = new TaskManageResponse(
                saved.getId(),
                saved.getTitle(),
                saved.getDueDate() != null ? saved.getDueDate().toString() : null,
                saved.getPriority(),
                saved.getType(),
                saved.getTeam(),
                saved.getStatus()
        );
        return ResponseEntity.ok(resp);
    }
}
