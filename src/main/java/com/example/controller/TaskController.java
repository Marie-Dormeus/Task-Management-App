package com.example.controller;

import com.example.dto.CreateTaskRequest;
import com.example.dto.TaskResponse;
import com.example.entity.Task;
import com.example.entity.User;
import com.example.repository.TaskRepository;
import com.example.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskRepository tasks;
    private final UserRepository users;

    public TaskController(TaskRepository tasks, UserRepository users) {
        this.tasks = tasks;
        this.users = users;
    }

    @PostMapping
    public ResponseEntity<?> createTask(@RequestBody CreateTaskRequest req, Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body("Unauthorized");
        }
        String email = authentication.getName();
        User owner = users.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body("Unauthorized");

        Task t = new Task();
        t.setTitle(req.getTitle());
        if (req.getDueDate() != null && !req.getDueDate().isBlank()) {
            t.setDueDate(LocalDate.parse(req.getDueDate()));
        }
        t.setPriority(req.getPriority() == null ? "medium" : req.getPriority());
        t.setType(req.getType() == null ? "personal" : req.getType());
        t.setTeam(req.getTeam());
        t.setOwner(owner);

        Task saved = tasks.save(t);

        TaskResponse resp = new TaskResponse(
                saved.getId(),
                saved.getTitle(),
                saved.getDueDate() != null ? saved.getDueDate().toString() : null,
                saved.getPriority(),
                saved.getType(),
                saved.getTeam()
        );
        return ResponseEntity.status(201).body(resp);
    }

    @GetMapping("/my")
    public ResponseEntity<?> myTasks(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401).body("Unauthorized");
        }
        String email = authentication.getName();
        User owner = users.findByEmail(email).orElse(null);
        if (owner == null) return ResponseEntity.status(401).body("Unauthorized");

        List<TaskResponse> list = tasks.findByOwner(owner)
                .stream()
                .map(t -> new TaskResponse(
                        t.getId(),
                        t.getTitle(),
                        t.getDueDate() != null ? t.getDueDate().toString() : null,
                        t.getPriority(),
                        t.getType(),
                        t.getTeam()
                ))
                .collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }
}
