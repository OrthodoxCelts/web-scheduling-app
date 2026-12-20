package com.scheduler;

import com.scheduler.appointment.*;
import com.scheduler.appointment.AppointmentDtos.AppointmentRequest;
import com.scheduler.appointment.AppointmentDtos.RescheduleRequest;
import com.scheduler.client.Client;
import com.scheduler.client.ClientService;
import com.scheduler.common.ConflictException;
import com.scheduler.doctor.Doctor;
import com.scheduler.doctor.DoctorService;
import com.scheduler.doctor.StaffRole;
import com.scheduler.trainingtype.TrainingType;
import com.scheduler.trainingtype.TrainingTypeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.LongStream;

import static com.scheduler.appointment.AppointmentKind.*;
import static com.scheduler.appointment.TrainingFormat.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

class AppointmentServiceTest {

    private final AppointmentRepository repo = mock(AppointmentRepository.class);
    private final ClientService clients = mock(ClientService.class);
    private final DoctorService doctors = mock(DoctorService.class);
    private final TrainingTypeService trainingTypes = mock(TrainingTypeService.class);
    private final AppointmentService service = new AppointmentService(repo, clients, doctors, trainingTypes);

    private static final Long HIIT = 3L;

    private final OffsetDateTime start = OffsetDateTime.parse("2026-12-14T09:00:00Z");

    @BeforeEach
    void setUp() {
        when(clients.get(anyLong())).thenAnswer(inv -> client(inv.getArgument(0)));
        when(doctors.get(anyLong())).thenAnswer(inv -> doctor(inv.getArgument(0)));
        TrainingType hiit = new TrainingType();
        hiit.setName("HIIT");
        when(trainingTypes.get(HIIT)).thenReturn(hiit);
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private static Client client(long id) {
        Client c = new Client();
        ReflectionTestUtils.setField(c, "id", id);
        c.setFirstName("Client");
        c.setLastName("No" + id);
        return c;
    }

    private static Doctor doctor(long id) {
        Doctor d = new Doctor();
        ReflectionTestUtils.setField(d, "id", id);
        d.setFirstName("Doctor");
        d.setLastName("No" + id);
        return d;
    }

    /** Request for clients first..last, 09:00-10:00. */
    private AppointmentRequest request(AppointmentKind kind, TrainingFormat format, Long doctorId,
                                       long first, long last, boolean allowOverlap) {
        return new AppointmentRequest(kind, LongStream.rangeClosed(first, last).boxed().toList(), 0, doctorId,
                format, kind == TRAINING ? HIIT : null, null, start, start.plusHours(1),
                null, null, null, allowOverlap);
    }

    private AppointmentRequest therapy(long first, long last) {
        return request(THERAPY, null, null, first, last, false);
    }

    private Appointment existing(AppointmentKind kind, Long doctorId, int fromMin, int toMin, long... ids) {
        Appointment a = new Appointment();
        a.setKind(kind);
        a.setTitle("Existing");
        a.setStartTime(start.plusMinutes(fromMin));
        a.setEndTime(start.plusMinutes(toMin));
        if (doctorId != null) a.setDoctor(doctor(doctorId));
        for (long id : ids) a.getClients().add(client(id));
        return a;
    }

    private void booked(Appointment... appointments) {
        when(repo.findOverlapping(any(), any(), any())).thenReturn(List.of(appointments));
    }

    private void assertRejected(AppointmentRequest req, String message) {
        assertThatThrownBy(() -> service.create(req))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining(message);
    }

    @Test
    void createsEachKindWithDefaultTitle() {
        assertThat(service.create(therapy(1, 2)).getTitle()).isEqualTo("Physical therapy");
        assertThat(service.create(request(TRAINING, INDIVIDUAL, null, 1, 1, false)).getTitle()).isEqualTo("HIIT session");
        assertThat(service.create(request(TRAINING, GROUP, null, 1, 3, false)).getTitle()).isEqualTo("HIIT group session");
        Appointment visit = service.create(request(DOCTOR_VISIT, null, 7L, 1, 1, false));
        assertThat(visit.getTitle()).isEqualTo("Doctor's appointment");
        assertThat(visit.getDoctor().getId()).isEqualTo(7L);
        assertThat(visit.getStatus()).isEqualTo(AppointmentStatus.SCHEDULED);
    }

    @Test
    void enforcesHeadcountPerKind() {
        assertThatCode(() -> service.create(therapy(1, 4))).doesNotThrowAnyException();
        assertRejected(therapy(1, 5), "at most 4");
        assertThatCode(() -> service.create(request(TRAINING, INDIVIDUAL, null, 1, 2, false))).doesNotThrowAnyException();
        assertRejected(request(TRAINING, INDIVIDUAL, null, 1, 3, false), "at most 2");
        assertThatCode(() -> service.create(request(TRAINING, GROUP, null, 1, 1, false))).doesNotThrowAnyException();
        assertThatCode(() -> service.create(request(TRAINING, GROUP, null, 1, 20, false))).doesNotThrowAnyException();
        assertRejected(request(DOCTOR_VISIT, null, 7L, 1, 2, false), "one person");
    }

    @Test
    void requiresFieldsForKind() {
        assertRejected(request(DOCTOR_VISIT, null, null, 1, 1, false), "Choose the doctor");
        assertRejected(request(TRAINING, null, null, 1, 1, false), "individual or group");
    }

    @Test
    void therapySessionsShareTheSlotUpToFourPeople() {
        booked(existing(THERAPY, 7L, 0, 60, 11, 12));
        assertThatCode(() -> service.create(request(THERAPY, null, 7L, 1, 2, false))).doesNotThrowAnyException();
        assertRejected(therapy(1, 3), "2 already booked");
        // "Schedule anyway" doesn't lift the limit.
        assertRejected(request(THERAPY, null, null, 1, 3, true), "at most 4");
    }

    @Test
    void therapyCapacityCountsPeoplePresentAtTheSameMoment() {
        // Back to back, so never more than 2 of them at once.
        booked(existing(THERAPY, null, -30, 30, 11, 12), existing(THERAPY, null, 30, 90, 13, 14));
        assertThatCode(() -> service.create(therapy(1, 2))).doesNotThrowAnyException();
        // Overlapping from 09:20 to 09:30.
        booked(existing(THERAPY, null, -30, 30, 11, 12), existing(THERAPY, null, 20, 90, 13, 14));
        assertRejected(therapy(1, 1), "4 already booked");
    }

    @Test
    void reschedulingChecksTherapyCapacity() {
        when(repo.findById(5L)).thenReturn(Optional.of(existing(THERAPY, null, 300, 360, 1, 2)));
        booked(existing(THERAPY, null, 0, 60, 11, 12, 13));
        assertThatThrownBy(() -> service.reschedule(5L, new RescheduleRequest(start, start.plusHours(1), true)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void differentDoctorsCanWorkInParallel() {
        booked(existing(DOCTOR_VISIT, 8L, 0, 60, 11));
        assertThatCode(() -> service.create(request(DOCTOR_VISIT, null, 7L, 1, 1, false))).doesNotThrowAnyException();
    }

    @Test
    void rejectsDoubleBookedDoctorUnlessAllowed() {
        booked(existing(TRAINING, 7L, 0, 60, 11));
        assertThatThrownBy(() -> service.create(request(DOCTOR_VISIT, null, 7L, 1, 1, false)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("Doctor No7");
        assertThatCode(() -> service.create(request(DOCTOR_VISIT, null, 7L, 1, 1, true))).doesNotThrowAnyException();
    }

    @Test
    void rejectsDoubleBookedClient() {
        booked(existing(THERAPY, 8L, 0, 60, 1));
        assertThatThrownBy(() -> service.create(request(DOCTOR_VISIT, null, 7L, 1, 1, false)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("Client No1");
    }

    @Test
    void explainsDoubleBookingInSerbian() {
        Appointment therapy = existing(THERAPY, 8L, 0, 60, 1);
        therapy.setTitle("Physical therapy"); // generated titles are stored in English
        booked(therapy);
        LocaleContextHolder.setLocale(Locale.forLanguageTag("sr-Latn"));
        try {
            assertThatThrownBy(() -> service.create(request(DOCTOR_VISIT, null, 7L, 1, 1, false)))
                    .hasMessageContaining("Client No1 – već zakazano: Fizikalna terapija");
            booked();
            assertThat(service.create(therapy(1, 1)).getTitle()).isEqualTo("Physical therapy");
        } finally {
            LocaleContextHolder.resetLocaleContext();
        }
    }

    @Test
    void overlappingAppointmentsWithoutDoctorClash() {
        booked(existing(TRAINING, null, 0, 60, 11));
        assertThatThrownBy(() -> service.create(request(TRAINING, INDIVIDUAL, null, 1, 1, false)))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void individualTrainingCanBecomeGroupWithOneClient() {
        Appointment a = service.create(request(TRAINING, INDIVIDUAL, 7L, 1, 1, false));
        when(repo.findById(5L)).thenReturn(Optional.of(a));
        service.update(5L, request(TRAINING, GROUP, 7L, 1, 1, false));
        assertThat(a.getTrainingFormat()).isEqualTo(GROUP);
        assertThat(a.getClients()).hasSize(1);
    }

    @Test
    void generatedTitleFollowsKindOnUpdate() {
        Appointment a = service.create(request(TRAINING, INDIVIDUAL, null, 1, 1, false));
        when(repo.findById(5L)).thenReturn(Optional.of(a));
        var req = new AppointmentRequest(THERAPY, List.of(1L), 0, null, null, null, "HIIT session",
                start, start.plusHours(1), null, null, null, false);
        assertThat(service.update(5L, req).getTitle()).isEqualTo("Physical therapy");
        assertThat(a.getTrainingFormat()).isNull();
    }

    /** Request without named clients, 09:00-10:00. */
    private AppointmentRequest unnamed(AppointmentKind kind, TrainingFormat format, Long doctorId, int people) {
        return new AppointmentRequest(kind, List.of(), people, doctorId, format,
                kind == TRAINING ? HIIT : null, null, start, start.plusHours(1),
                null, null, null, false);
    }

    @Test
    void leadersRunIndividualTrainingsInParallel() {
        booked(existing(TRAINING, 7L, 0, 60, 11, 12), existing(TRAINING, 8L, 0, 60, 13),
                existing(TRAINING, 9L, 0, 60, 14, 15));
        assertThatCode(() -> service.create(request(TRAINING, INDIVIDUAL, 10L, 1, 2, false))).doesNotThrowAnyException();
        assertThatThrownBy(() -> service.create(request(TRAINING, INDIVIDUAL, 9L, 1, 2, false)))
                .isInstanceOf(ConflictException.class).hasMessageContaining("Doctor No9");
    }

    @Test
    void bookingWithoutNamedClientsNeedsHeadcountAndLeader() {
        Appointment a = service.create(unnamed(TRAINING, INDIVIDUAL, 7L, 2));
        assertThat(a.getClients()).isEmpty();
        assertThat(a.getHeadcount()).isEqualTo(2);
        assertRejected(unnamed(TRAINING, INDIVIDUAL, 7L, 0), "how many people");
        assertRejected(unnamed(TRAINING, INDIVIDUAL, 7L, 3), "at most 2");
        assertThatCode(() -> service.create(unnamed(TRAINING, GROUP, 7L, 1))).doesNotThrowAnyException();
        assertRejected(unnamed(TRAINING, GROUP, 7L, 0), "how many people");
        assertRejected(unnamed(TRAINING, INDIVIDUAL, null, 2), "Choose the doctor or trainer");
    }

    @Test
    void unnamedPeopleCountTowardsTherapyCapacity() {
        Appointment other = existing(THERAPY, 8L, 0, 60, 11);
        other.setUnnamedPeople(2);
        booked(other);
        assertThatCode(() -> service.create(unnamed(THERAPY, null, 7L, 1))).doesNotThrowAnyException();
        assertRejected(unnamed(THERAPY, null, 7L, 2), "3 already booked");
    }

    @Test
    void trainersCannotPerformDoctorVisits() {
        Doctor trainer = doctor(7);
        trainer.setRole(StaffRole.TRAINER);
        when(doctors.get(7L)).thenReturn(trainer);
        assertRejected(request(DOCTOR_VISIT, null, 7L, 1, 1, false), "not a trainer");
        assertThatCode(() -> service.create(request(TRAINING, INDIVIDUAL, 7L, 1, 1, false))).doesNotThrowAnyException();
    }

    /** An appointment with id 5 that ended an hour ago. */
    private Appointment ended(AppointmentStatus status) {
        Appointment a = existing(THERAPY, 7L, 0, 60, 1);
        a.setStartTime(OffsetDateTime.now().minusHours(2));
        a.setEndTime(OffsetDateTime.now().minusHours(1));
        a.setStatus(status);
        when(repo.findById(5L)).thenReturn(Optional.of(a));
        return a;
    }

    private static RescheduleRequest inDays(int days) {
        OffsetDateTime t = OffsetDateTime.now().plusDays(days);
        return new RescheduleRequest(t, t.plusHours(1), false);
    }

    @Test
    void scheduledAppointmentsAreCompletedOnceTheyEnd() {
        Appointment a = ended(AppointmentStatus.SCHEDULED);
        assertThat(a.getCurrentStatus()).isEqualTo(AppointmentStatus.COMPLETED);
        a.setEndTime(OffsetDateTime.now().plusMinutes(10)); // still going on
        assertThat(a.getCurrentStatus()).isEqualTo(AppointmentStatus.SCHEDULED);
        assertThat(ended(AppointmentStatus.CANCELLED).getCurrentStatus()).isEqualTo(AppointmentStatus.CANCELLED);
        assertThat(ended(AppointmentStatus.NO_SHOW).getCurrentStatus()).isEqualTo(AppointmentStatus.NO_SHOW);
    }

    @Test
    void movingCompletedAppointmentToTheFutureReopensIt() {
        for (AppointmentStatus s : List.of(AppointmentStatus.SCHEDULED, AppointmentStatus.COMPLETED)) {
            ended(s);
            assertThat(service.reschedule(5L, inDays(1)).getCurrentStatus()).isEqualTo(AppointmentStatus.SCHEDULED);
            ended(s);
            assertThat(service.reschedule(5L, inDays(-3)).getCurrentStatus()).isEqualTo(AppointmentStatus.COMPLETED);
        }
        ended(AppointmentStatus.CANCELLED);
        assertThat(service.reschedule(5L, inDays(1)).getCurrentStatus()).isEqualTo(AppointmentStatus.CANCELLED);
    }

    @Test
    void editingTheTimeReopensButMarkingDoneEarlyIsKept() {
        Appointment a = ended(AppointmentStatus.COMPLETED);
        OffsetDateTime t = OffsetDateTime.now().plusDays(1);
        var req = new AppointmentRequest(THERAPY, List.of(1L), 0, 7L, null, null, null,
                t, t.plusHours(1), null, null, AppointmentStatus.COMPLETED, false);
        assertThat(service.update(5L, req).getCurrentStatus()).isEqualTo(AppointmentStatus.SCHEDULED);
        // Same time, so the user is marking it as done before it ends.
        assertThat(service.update(5L, req).getCurrentStatus()).isEqualTo(AppointmentStatus.COMPLETED);
        assertThat(a.getEndTime()).isEqualTo(t.plusHours(1));
    }

    @Test
    void rejectsEndBeforeStart() {
        var bad = new AppointmentRequest(THERAPY, List.of(1L), 0, null, null, null, null,
                start, start.minusMinutes(5), null, null, null, false);
        assertRejected(bad, "after start");
    }
}
