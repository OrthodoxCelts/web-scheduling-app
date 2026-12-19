package com.scheduler.workout;

import com.scheduler.client.ClientService;
import com.scheduler.common.ConflictException;
import com.scheduler.common.NotFoundException;
import com.scheduler.workout.WorkoutDtos.RescheduleRequest;
import com.scheduler.workout.WorkoutDtos.WorkoutRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class WorkoutService {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final WorkoutRepository repository;
    private final ClientService clientService;

    public WorkoutService(WorkoutRepository repository, ClientService clientService) {
        this.repository = repository;
        this.clientService = clientService;
    }

    @Transactional(readOnly = true)
    public List<Workout> findInRange(OffsetDateTime from, OffsetDateTime to, Long clientId) {
        if (!to.isAfter(from)) throw new IllegalArgumentException("'to' must be after 'from'");
        return repository.findInRange(from, to, clientId);
    }

    @Transactional(readOnly = true)
    public Workout get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Workout " + id + " not found"));
    }

    public Workout create(WorkoutRequest req) {
        Workout w = new Workout();
        apply(w, req);
        checkOverlap(w, req.allowOverlap());
        return repository.save(w);
    }

    public Workout update(Long id, WorkoutRequest req) {
        Workout w = get(id);
        apply(w, req);
        checkOverlap(w, req.allowOverlap());
        return w;
    }

    public Workout reschedule(Long id, RescheduleRequest req) {
        validateTimes(req.start(), req.end());
        Workout w = get(id);
        w.setStartTime(req.start());
        w.setEndTime(req.end());
        checkOverlap(w, req.allowOverlap());
        return w;
    }

    public void delete(Long id) {
        repository.delete(get(id));
    }

    private void apply(Workout w, WorkoutRequest req) {
        validateTimes(req.start(), req.end());
        w.setClient(clientService.get(req.clientId()));
        w.setType(req.type());
        w.setTitle(StringUtils.hasText(req.title()) ? req.title().trim() : defaultTitle(req.type()));
        w.setStartTime(req.start());
        w.setEndTime(req.end());
        w.setLocation(StringUtils.hasText(req.location()) ? req.location().trim() : null);
        w.setNotes(StringUtils.hasText(req.notes()) ? req.notes().trim() : null);
        if (req.status() != null) w.setStatus(req.status());
    }

    private void checkOverlap(Workout w, boolean allowOverlap) {
        if (allowOverlap || w.getStatus() == WorkoutStatus.CANCELLED) return;
        List<Workout> clashes = repository.findOverlapping(w.getStartTime(), w.getEndTime(), w.getId());
        if (!clashes.isEmpty()) {
            String detail = clashes.stream()
                    .map(c -> c.getClient().getFullName() + " (" + TIME.format(c.getStartTime()) + ")")
                    .collect(Collectors.joining(", "));
            throw new ConflictException("Time slot overlaps with: " + detail);
        }
    }

    private static void validateTimes(OffsetDateTime start, OffsetDateTime end) {
        if (!end.isAfter(start)) throw new IllegalArgumentException("End time must be after start time");
    }

    private static String defaultTitle(WorkoutType type) {
        String s = type.name().replace('_', ' ').toLowerCase();
        return Character.toUpperCase(s.charAt(0)) + s.substring(1) + " session";
    }
}
