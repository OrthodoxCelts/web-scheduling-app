package com.scheduler.appointment;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    /** Loads clients and doctor eagerly so responses can be built outside the transaction. */
    @Override
    @EntityGraph(attributePaths = {"clients", "doctor"})
    Optional<Appointment> findById(Long id);

    @Query("""
            select a from Appointment a join fetch a.clients left join fetch a.doctor
            where a.startTime < :to and a.endTime > :from
              and (:clientId is null or exists (select 1 from a.clients c where c.id = :clientId))
            order by a.startTime
            """)
    List<Appointment> findInRange(@Param("from") OffsetDateTime from,
                                  @Param("to") OffsetDateTime to,
                                  @Param("clientId") Long clientId);

    @Query("""
            select a from Appointment a join fetch a.clients left join fetch a.doctor
            where a.startTime < :end and a.endTime > :start
              and a.status <> com.scheduler.appointment.AppointmentStatus.CANCELLED
              and (:excludeId is null or a.id <> :excludeId)
            order by a.startTime
            """)
    List<Appointment> findOverlapping(@Param("start") OffsetDateTime start,
                                      @Param("end") OffsetDateTime end,
                                      @Param("excludeId") Long excludeId);

    boolean existsByDoctorId(Long doctorId);

    @Modifying
    @Query("delete from Appointment a where a.clients is empty")
    void deleteWithoutClients();
}
