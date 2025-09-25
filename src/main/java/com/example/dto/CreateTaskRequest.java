package com.example.dto;

public class CreateTaskRequest {
    private String title;
    private String dueDate; // yyyy-MM-dd, optional
    private String priority;
    private String type;
    private String team;

    // getters / setters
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
}
