package com.example.repository;

import com.example.entity.Team;
import com.example.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TeamRepository extends JpaRepository<Team, Long> {
    List<Team> findByOwner(User owner);
    Optional<Team> findByName(String name);
}
