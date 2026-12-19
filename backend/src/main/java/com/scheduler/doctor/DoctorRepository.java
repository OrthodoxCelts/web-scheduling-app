package com.scheduler.doctor;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    /** In-house doctors first. */
    @Query("""
            select d from Doctor d
            where :activeOnly = false or d.active = true
            order by d.external, d.lastName, d.firstName
            """)
    List<Doctor> list(@Param("activeOnly") boolean activeOnly);
}
