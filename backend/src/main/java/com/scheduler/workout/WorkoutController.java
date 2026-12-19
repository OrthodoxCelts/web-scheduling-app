package com.scheduler.workout;

import com.scheduler.workout.WorkoutDtos.RescheduleRequest;
import com.scheduler.workout.WorkoutDtos.WorkoutRequest;
import com.scheduler.workout.WorkoutDtos.WorkoutResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/workouts")
public class WorkoutController {

    private final WorkoutService service;

    public WorkoutController(WorkoutService service) {
        this.service = service;
    }

    /** Workouts that intersect [from, to). Used by the calendar for the visible range. */
    @GetMapping
    public List<WorkoutResponse> list(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) OffsetDateTime to,
            @RequestParam(required = false) Long clientId) {
        return service.findInRange(from, to, clientId).stream().map(WorkoutResponse::from).toList();
    }

    @GetMapping("/{id}")
    public WorkoutResponse get(@PathVariable Long id) {
        return WorkoutResponse.from(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorkoutResponse create(@Valid @RequestBody WorkoutRequest req) {
        return WorkoutResponse.from(service.create(req));
    }

    @PutMapping("/{id}")
    public WorkoutResponse update(@PathVariable Long id, @Valid @RequestBody WorkoutRequest req) {
        return WorkoutResponse.from(service.update(id, req));
    }

    @PatchMapping("/{id}/time")
    public WorkoutResponse reschedule(@PathVariable Long id, @Valid @RequestBody RescheduleRequest req) {
        return WorkoutResponse.from(service.reschedule(id, req));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/types")
    public List<WorkoutType> types() {
        return Arrays.asList(WorkoutType.values());
    }
}
