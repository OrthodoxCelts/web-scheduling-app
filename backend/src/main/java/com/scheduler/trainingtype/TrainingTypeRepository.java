package com.scheduler.trainingtype;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TrainingTypeRepository extends JpaRepository<TrainingType, Long> {

    List<TrainingType> findAllByOrderByName();

    Optional<TrainingType> findByNameIgnoreCase(String name);
}
