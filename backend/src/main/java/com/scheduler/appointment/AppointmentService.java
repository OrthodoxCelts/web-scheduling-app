package com.scheduler.appointment;

import com.scheduler.appointment.AppointmentDtos.AppointmentRequest;
import com.scheduler.appointment.AppointmentDtos.RescheduleRequest;
import com.scheduler.client.Client;
import com.scheduler.client.ClientService;
import com.scheduler.common.ConflictException;
import com.scheduler.common.NotFoundException;
import com.scheduler.common.Texts;
import com.scheduler.doctor.Doctor;
import com.scheduler.doctor.DoctorService;
import com.scheduler.doctor.StaffRole;
import com.scheduler.trainingtype.TrainingTypeService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static com.scheduler.common.Texts.text;

@Service
@Transactional
public class AppointmentService {

    /** Most people in physical therapy at the same time, across all overlapping sessions. */
    static final int MAX_THERAPY = 4;
    static final int MAX_INDIVIDUAL_TRAINING = 2;

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final DateTimeFormatter TIME_SR = DateTimeFormatter.ofPattern("d.M.yyyy. HH:mm");

    private final AppointmentRepository repository;
    private final ClientService clientService;
    private final DoctorService doctorService;
    private final TrainingTypeService trainingTypeService;

    public AppointmentService(AppointmentRepository repository, ClientService clientService,
                              DoctorService doctorService, TrainingTypeService trainingTypeService) {
        this.repository = repository;
        this.clientService = clientService;
        this.doctorService = doctorService;
        this.trainingTypeService = trainingTypeService;
    }

    @Transactional(readOnly = true)
    public List<Appointment> findInRange(OffsetDateTime from, OffsetDateTime to, Long clientId) {
        if (!to.isAfter(from)) throw new IllegalArgumentException(text("'to' must be after 'from'", "'to' mora biti posle 'from'"));
        return repository.findInRange(from, to, clientId);
    }

    @Transactional(readOnly = true)
    public Appointment get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(text("Appointment " + id + " not found", "Termin " + id + " nije pronađen")));
    }

    public Appointment create(AppointmentRequest req) {
        validate(req);
        Appointment a = new Appointment();
        apply(a, req);
        checkSchedule(a, req.allowOverlap());
        return repository.save(a);
    }

    public Appointment update(Long id, AppointmentRequest req) {
        validate(req);
        Appointment a = get(id);
        OffsetDateTime oldEnd = a.getEndTime();
        apply(a, req);
        reopenIfMovedToFuture(a, oldEnd);
        checkSchedule(a, req.allowOverlap());
        return a;
    }

    public Appointment reschedule(Long id, RescheduleRequest req) {
        validateTimes(req.start(), req.end());
        Appointment a = get(id);
        OffsetDateTime oldEnd = a.getEndTime();
        a.setStartTime(req.start());
        a.setEndTime(req.end());
        reopenIfMovedToFuture(a, oldEnd);
        checkSchedule(a, req.allowOverlap());
        return a;
    }

    /** A completed appointment moved to a future time still has to take place. */
    private static void reopenIfMovedToFuture(Appointment a, OffsetDateTime oldEnd) {
        boolean moved = !a.getEndTime().isEqual(oldEnd);
        if (moved && a.getStatus() == AppointmentStatus.COMPLETED && a.getEndTime().isAfter(OffsetDateTime.now())) {
            a.setStatus(AppointmentStatus.SCHEDULED);
        }
    }

    public void delete(Long id) {
        repository.delete(get(id));
    }

    private static void validate(AppointmentRequest req) {
        validateTimes(req.start(), req.end());
        long people = req.clientIds().stream().distinct().count() + req.unnamedPeople();
        require(people > 0, text("Choose clients or enter how many people are coming",
                "Izaberite klijente ili unesite koliko osoba dolazi"));
        require(!req.clientIds().isEmpty() || req.doctorId() != null,
                text("Choose the doctor or trainer who leads an appointment without named clients",
                        "Izaberite lekara ili trenera koji vodi termin bez imenovanih klijenata"));
        switch (req.kind()) {
            case THERAPY -> require(people <= MAX_THERAPY,
                    text(
                    "Physical therapy can have at most " + MAX_THERAPY + " people at the same time",
                    "Na fizikalnoj terapiji mogu biti najviše " + MAX_THERAPY + " osobe u isto vreme"));
            case TRAINING -> {
                require(req.trainingFormat() != null, text("Choose individual or group training",
                        "Izaberite individualni ili grupni trening"));
                require(req.trainingTypeId() != null, text("Choose a training type", "Izaberite vrstu treninga"));
                if (req.trainingFormat() == TrainingFormat.INDIVIDUAL) {
                    require(people <= MAX_INDIVIDUAL_TRAINING, text(
                            "Individual training can have at most " + MAX_INDIVIDUAL_TRAINING
                                    + " people. Use group training for more",
                            "Na individualnom treningu mogu biti najviše " + MAX_INDIVIDUAL_TRAINING
                                    + " osobe. Za više osoba izaberite grupni trening"));
                }
            }
            case DOCTOR_VISIT -> {
                require(people == 1, text("A doctor's appointment is for one person",
                        "Pregled kod lekara je za jednu osobu"));
                require(req.doctorId() != null, text("Choose the doctor who performs the appointment",
                        "Izaberite lekara koji obavlja pregled"));
            }
        }
    }

    private static void validateTimes(OffsetDateTime start, OffsetDateTime end) {
        require(end.isAfter(start), text("End time must be after start time", "Kraj mora biti posle početka"));
    }

    private static void require(boolean ok, String message) {
        if (!ok) throw new IllegalArgumentException(message);
    }

    private void apply(Appointment a, AppointmentRequest req) {
        // A generated title follows the kind and type when those change; a custom one is kept.
        String oldDefaultTitle = a.getKind() == null ? null : defaultTitle(a);
        boolean training = req.kind() == AppointmentKind.TRAINING;

        Set<Client> clients = req.clientIds().stream().map(clientService::get).collect(Collectors.toSet());
        a.getClients().retainAll(clients);
        a.getClients().addAll(clients);
        a.setUnnamedPeople(req.unnamedPeople());
        Doctor leader = req.doctorId() == null ? null : doctorService.get(req.doctorId());
        require(req.kind() != AppointmentKind.DOCTOR_VISIT || leader.getRole() == StaffRole.DOCTOR,
                text("A doctor's appointment must be led by a doctor, not a trainer",
                        "Pregled mora da vodi lekar, a ne trener"));
        a.setDoctor(leader);
        a.setKind(req.kind());
        a.setTrainingFormat(training ? req.trainingFormat() : null);
        a.setTrainingType(training ? trainingTypeService.get(req.trainingTypeId()) : null);
        String title = StringUtils.hasText(req.title()) ? req.title().trim() : null;
        a.setTitle(title == null || title.equals(oldDefaultTitle) ? defaultTitle(a) : title);
        a.setStartTime(req.start());
        a.setEndTime(req.end());
        a.setLocation(StringUtils.hasText(req.location()) ? req.location().trim() : null);
        a.setNotes(StringUtils.hasText(req.notes()) ? req.notes().trim() : null);
        if (req.status() != null) a.setStatus(req.status());
    }

    private void checkSchedule(Appointment a, boolean allowOverlap) {
        if (a.getStatus() == AppointmentStatus.CANCELLED) return;
        List<Appointment> overlapping =
                repository.findOverlapping(a.getStartTime(), a.getEndTime(), a.getId());
        checkTherapyCapacity(a, overlapping);
        if (allowOverlap) return;

        String clashes = overlapping.stream()
                .map(other -> describeClash(a, other))
                .filter(Objects::nonNull)
                .collect(Collectors.joining("; "));
        if (!clashes.isEmpty()) throw new ConflictException(text("Double booking: ", "Dvostruko zakazivanje: ") + clashes);
    }

    /** Hard limit: can't be overridden with allowOverlap. */
    private static void checkTherapyCapacity(Appointment a, List<Appointment> overlapping) {
        if (a.getKind() != AppointmentKind.THERAPY) return;
        List<Appointment> therapies = overlapping.stream()
                .filter(o -> o.getKind() == AppointmentKind.THERAPY).toList();
        // Attendance only rises when a session starts, so the peak is at one of the start times.
        int peak = Stream.concat(Stream.of(a), therapies.stream())
                .map(Appointment::getStartTime)
                .filter(t -> !t.isBefore(a.getStartTime()))
                .mapToInt(t -> therapies.stream()
                        .filter(o -> !o.getStartTime().isAfter(t) && o.getEndTime().isAfter(t))
                        .mapToInt(Appointment::getHeadcount).sum())
                .max().orElse(0);
        require(peak + a.getHeadcount() <= MAX_THERAPY, text(
                "Physical therapy can have at most " + MAX_THERAPY + " people at the same time, and "
                        + peak + " already booked then",
                "Na fizikalnoj terapiji mogu biti najviše " + MAX_THERAPY
                        + " osobe u isto vreme, a tada je već zakazano: " + peak));
    }

    /**
     * Two appointments clash when they share a client or are led by the same doctor or trainer.
     * Appointments with no leader set count as led by the same person. Therapy sessions may share a leader,
     * because several people can be treated at once.
     */
    private static String describeClash(Appointment a, Appointment other) {
        String at = " (" + (Texts.serbian() ? TIME_SR : TIME).format(other.getStartTime()
                .withOffsetSameInstant(a.getStartTime().getOffset())) + ")";
        Set<Long> ids = a.getClients().stream().map(Client::getId).collect(Collectors.toSet());
        String shared = names(other.getClients().stream().filter(c -> ids.contains(c.getId())));
        if (!shared.isEmpty()) return shared
                + text(" already booked for ", " – već zakazano: ") + displayTitle(other) + at;

        boolean bothTherapy = a.getKind() == AppointmentKind.THERAPY
                && other.getKind() == AppointmentKind.THERAPY;
        if (bothTherapy || !Objects.equals(doctorId(a), doctorId(other))) return null;
        String with = displayTitle(other) + text(" with ", ", ") + attendees(other) + at;
        return a.getDoctor() == null
                ? text("overlaps ", "preklapa se sa terminom: ") + with
                : a.getDoctor().getFullName() + text(" has ", " već ima termin: ") + with;
    }

    private static Long doctorId(Appointment a) {
        return a.getDoctor() == null ? null : a.getDoctor().getId();
    }

    private static String names(Stream<Client> clients) {
        return clients.map(Client::getFullName).collect(Collectors.joining(", "));
    }

    private static String attendees(Appointment a) {
        String unnamed = a.getUnnamedPeople() == 0 ? "" : a.getUnnamedPeople() + text(" unnamed", " bez imena");
        return Stream.of(names(a.getClients().stream()), unnamed)
                .filter(s -> !s.isEmpty()).collect(Collectors.joining(" + "));
    }

    /** Generated titles are stored in English and translated when shown; custom ones are shown as typed. */
    private static String displayTitle(Appointment a) {
        if (!Texts.serbian() || !a.getTitle().equals(defaultTitle(a))) return a.getTitle();
        return switch (a.getKind()) {
            case THERAPY -> "Fizikalna terapija";
            case DOCTOR_VISIT -> "Pregled kod lekara";
            case TRAINING -> (a.getTrainingFormat() == TrainingFormat.GROUP ? "Grupni trening: " : "Trening: ")
                    + a.getTrainingType().getName();
        };
    }

    private static String defaultTitle(Appointment a) {
        return switch (a.getKind()) {
            case THERAPY -> "Physical therapy";
            case DOCTOR_VISIT -> "Doctor's appointment";
            case TRAINING -> a.getTrainingType().sessionTitle(a.getTrainingFormat());
        };
    }
}
