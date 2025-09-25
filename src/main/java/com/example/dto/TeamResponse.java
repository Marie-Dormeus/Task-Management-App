package com.example.dto;

import java.util.List;

public class TeamResponse {
    private Long id;
    private String name;
    private String description;
    private String visibility;
    private List<TeamMemberDto> members;

    public TeamResponse() {}

    public TeamResponse(Long id, String name, String description, String visibility, List<TeamMemberDto> members) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.visibility = visibility;
        this.members = members;
    }

    // getters/setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; }
    public List<TeamMemberDto> getMembers() { return members; }
    public void setMembers(List<TeamMemberDto> members) { this.members = members; }
}
