package com.example.repository;

import com.example.entity.TeamInvite;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TeamInviteRepository extends JpaRepository<TeamInvite, Long> {
    List<TeamInvite> findByInvitedEmail(String invitedEmail);
    boolean existsByTeamIdAndInvitedEmail(Long teamId, String invitedEmail);
}
