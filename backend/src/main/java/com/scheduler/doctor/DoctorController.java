package com.scheduler.doctor;

import com.scheduler.doctor.DoctorDtos.DoctorRequest;
import com.scheduler.doctor.DoctorDtos.DoctorResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {

    private final DoctorService service;

    public DoctorController(DoctorService service) {
        this.service = service;
    }

    @GetMapping
    public List<DoctorResponse> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.list(activeOnly).stream().map(DoctorResponse::from).toList();
    }

    @GetMapping("/{id}")
    public DoctorResponse get(@PathVariable Long id) {
        return DoctorResponse.from(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DoctorResponse create(@Valid @RequestBody DoctorRequest req) {
        return DoctorResponse.from(service.create(req));
    }

    @PutMapping("/{id}")
    public DoctorResponse update(@PathVariable Long id, @Valid @RequestBody DoctorRequest req) {
        return DoctorResponse.from(service.update(id, req));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
