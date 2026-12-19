package com.scheduler.workout;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface WorkoutRepository extends JpaRepository<Workout, Long> {

    /** Loads the client eagerly so responses can be built outside the transaction. */
    @Override
    @EntityGraph(attributePaths = "client")
    Optional<Workout> findById(Long id);

    @Query("""
            select w from Workout w join fetch w.client c
            where w.startTime < :to and w.endTime > :from
              and (:clientId is null or c.id = :clientId)
            order by w.startTime
            """)
    List<Workout> findInRange(@Param("from") OffsetDateTime from,
                              @Param("to") OffsetDateTime to,
                              @Param("clientId") Long clientId);

    @Query("""
            select w from Workout w join fetch w.client
            where w.startTime < :end and w.endTime > :start
              and w.status <> com.scheduler.workout.WorkoutStatus.CANCELLED
              and (:excludeId is null or w.id <> :excludeId)
            order by w.startTime
            """)
    List<Workout> findOverlapping(@Param("start") OffsetDateTime start,
                                  @Param("end") OffsetDateTime end,
                                  @Param("excludeId") Long excludeId);
}
