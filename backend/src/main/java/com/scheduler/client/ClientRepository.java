package com.scheduler.client;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ClientRepository extends JpaRepository<Client, Long> {

    @Query("""
            select c from Client c
            where (:activeOnly = false or c.active = true)
              and (:q is null
                   or lower(c.firstName) like lower(concat('%', cast(:q as string), '%'))
                   or lower(c.lastName)  like lower(concat('%', cast(:q as string), '%'))
                   or lower(c.email)     like lower(concat('%', cast(:q as string), '%'))
                   or c.phone            like concat('%', cast(:q as string), '%'))
            order by c.lastName, c.firstName
            """)
    List<Client> search(@Param("q") String q, @Param("activeOnly") boolean activeOnly);
}
