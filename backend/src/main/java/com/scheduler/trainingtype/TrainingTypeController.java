package com.scheduler.trainingtype;

import com.scheduler.trainingtype.TrainingTypeDtos.TrainingTypeRequest;
import com.scheduler.trainingtype.TrainingTypeDtos.TrainingTypeResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/training-types")
public class TrainingTypeController {

    private final TrainingTypeService service;

    public TrainingTypeController(TrainingTypeService service) {
        this.service = service;
    }

    @GetMapping
    public List<TrainingTypeResponse> list() {
        return service.list().stream().map(TrainingTypeResponse::from).toList();
    }

    @GetMapping("/{id}")
    public TrainingTypeResponse get(@PathVariable Long id) {
        return TrainingTypeResponse.from(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TrainingTypeResponse create(@Valid @RequestBody TrainingTypeRequest req) {
        return TrainingTypeResponse.from(service.create(req));
    }

    @PutMapping("/{id}")
    public TrainingTypeResponse update(@PathVariable Long id, @Valid @RequestBody TrainingTypeRequest req) {
        return TrainingTypeResponse.from(service.update(id, req));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
