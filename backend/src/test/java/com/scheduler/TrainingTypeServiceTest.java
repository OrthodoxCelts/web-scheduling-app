package com.scheduler;

import com.scheduler.appointment.AppointmentRepository;
import com.scheduler.appointment.TrainingFormat;
import com.scheduler.common.ConflictException;
import com.scheduler.trainingtype.TrainingType;
import com.scheduler.trainingtype.TrainingTypeDtos.TrainingTypeRequest;
import com.scheduler.trainingtype.TrainingTypeRepository;
import com.scheduler.trainingtype.TrainingTypeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TrainingTypeServiceTest {

    private final TrainingTypeRepository repo = mock(TrainingTypeRepository.class);
    private final AppointmentRepository appointments = mock(AppointmentRepository.class);
    private final TrainingTypeService service = new TrainingTypeService(repo, appointments);

    private final TrainingType yoga = new TrainingType();

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(yoga, "id", 5L);
        yoga.setName("Yoga");
        when(repo.findById(5L)).thenReturn(Optional.of(yoga));
        when(repo.findByNameIgnoreCase("yoga")).thenReturn(Optional.of(yoga));
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private static TrainingTypeRequest named(String name) {
        return new TrainingTypeRequest(name, " ", null);
    }

    @Test
    void createsActiveTypeWithTrimmedName() {
        TrainingType t = service.create(named("  Boxing "));
        assertThat(t.getName()).isEqualTo("Boxing");
        assertThat(t.getDescription()).isNull();
        assertThat(t.isActive()).isTrue();
    }

    @Test
    void namesAreUniqueIgnoringCase() {
        assertThatThrownBy(() -> service.create(named("yoga"))).isInstanceOf(ConflictException.class);
        // Changing only the case of its own name is fine.
        assertThat(service.update(5L, named("yoga")).getName()).isEqualTo("yoga");
    }

    @Test
    void renamingUpdatesGeneratedTitles() {
        service.update(5L, named("Power yoga"));
        verify(appointments).renameTrainings(5L, TrainingFormat.INDIVIDUAL, "Yoga session", "Power yoga session");
        verify(appointments).renameTrainings(5L, TrainingFormat.GROUP, "Yoga group session", "Power yoga group session");
    }

    @Test
    void usedTypesCannotBeDeleted() {
        when(appointments.existsByTrainingTypeId(5L)).thenReturn(true);
        assertThatThrownBy(() -> service.delete(5L))
                .isInstanceOf(ConflictException.class).hasMessageContaining("inactive");
        verify(repo, never()).delete(any());
    }
}
