package com.scheduler;

import com.scheduler.client.Client;
import com.scheduler.client.ClientService;
import com.scheduler.common.ConflictException;
import com.scheduler.workout.*;
import com.scheduler.workout.WorkoutDtos.WorkoutRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.OffsetDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WorkoutServiceTest {

    private final WorkoutRepository repo = mock(WorkoutRepository.class);
    private final ClientService clients = mock(ClientService.class);
    private final WorkoutService service = new WorkoutService(repo, clients);

    private final OffsetDateTime start = OffsetDateTime.parse("2026-12-14T09:00:00Z");
    private final Client client = new Client();

    @BeforeEach
    void setUp() {
        client.setFirstName("Ana");
        client.setLastName("Kovac");
        when(clients.get(1L)).thenReturn(client);
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private WorkoutRequest request(boolean allowOverlap) {
        return new WorkoutRequest(1L, null, WorkoutType.HIIT, start, start.plusHours(1),
                null, null, null, allowOverlap);
    }

    @Test
    void createsWorkoutWithDefaultTitle() {
        when(repo.findOverlapping(any(), any(), any())).thenReturn(List.of());
        Workout w = service.create(request(false));
        assertThat(w.getTitle()).isEqualTo("Hiit session");
        assertThat(w.getStatus()).isEqualTo(WorkoutStatus.SCHEDULED);
    }

    @Test
    void rejectsDoubleBooking() {
        Workout other = new Workout();
        other.setClient(client);
        other.setStartTime(start);
        when(repo.findOverlapping(any(), any(), any())).thenReturn(List.of(other));
        assertThatThrownBy(() -> service.create(request(false)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("Ana Kovac");
    }

    @Test
    void allowsDoubleBookingWhenRequested() {
        service.create(request(true));
        verify(repo, never()).findOverlapping(any(), any(), any());
        verify(repo).save(any());
    }

    @Test
    void rejectsEndBeforeStart() {
        var bad = new WorkoutRequest(1L, null, WorkoutType.HIIT, start, start.minusMinutes(5),
                null, null, null, false);
        assertThatThrownBy(() -> service.create(bad)).isInstanceOf(IllegalArgumentException.class);
    }
}
