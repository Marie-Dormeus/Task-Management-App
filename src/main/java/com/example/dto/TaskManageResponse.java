package com.example.dto;

public class TaskManageResponse {
    private Long id;
    private String title;
    private String dueDate;
    private String priority;
    private String type;
    private String team;
    private String status;

    public TaskManageResponse() {}

    public TaskManageResponse(Long id, String title, String dueDate, String priority, String type, String team, String status) {
        this.id = id;
        this.title = title;
        this.dueDate = dueDate;
        this.priority = priority;
        this.type = type;
        this.team = team;
        this.status = status;
    }

    // getters / setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDueDate() { return dueDate; }
    public void setDueDate(String dueDate) { this.dueDate = dueDate; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getTeam() { return team; }
    public void setTeam(String team) { this.team = team; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
