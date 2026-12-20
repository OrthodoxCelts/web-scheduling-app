package com.scheduler.trainingtype;

import com.scheduler.appointment.AppointmentRepository;
import com.scheduler.appointment.TrainingFormat;
import com.scheduler.common.ConflictException;
import com.scheduler.common.NotFoundException;
import com.scheduler.trainingtype.TrainingTypeDtos.TrainingTypeRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import static com.scheduler.common.Texts.text;

@Service
@Transactional
public class TrainingTypeService {

    private final TrainingTypeRepository repository;
    private final AppointmentRepository appointments;

    public TrainingTypeService(TrainingTypeRepository repository, AppointmentRepository appointments) {
        this.repository = repository;
        this.appointments = appointments;
    }

    @Transactional(readOnly = true)
    public List<TrainingType> list() {
        return repository.findAllByOrderByName();
    }

    @Transactional(readOnly = true)
    public TrainingType get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(
                        text("Training type " + id + " not found", "Vrsta treninga " + id + " nije pronađena")));
    }

    public TrainingType create(TrainingTypeRequest req) {
        requireUniqueName(req.name().trim(), null);
        TrainingType t = new TrainingType();
        apply(t, req);
        return repository.save(t);
    }

    /** Renaming also updates the generated titles of existing trainings; custom titles are kept. */
    public TrainingType update(Long id, TrainingTypeRequest req) {
        requireUniqueName(req.name().trim(), id);
        TrainingType t = get(id);
        Map<TrainingFormat, String> oldTitles = new EnumMap<>(TrainingFormat.class);
        for (TrainingFormat f : TrainingFormat.values()) oldTitles.put(f, t.sessionTitle(f));
        apply(t, req);
        oldTitles.forEach((format, oldTitle) -> {
            String newTitle = t.sessionTitle(format);
            if (!newTitle.equals(oldTitle)) appointments.renameTrainings(id, format, oldTitle, newTitle);
        });
        return t;
    }

    public void delete(Long id) {
        TrainingType t = get(id);
        if (appointments.existsByTrainingTypeId(id)) {
            throw new ConflictException(text(
                    t.getName() + " is used by appointments and can't be deleted. Mark it as inactive instead.",
                    "Brisanje nije moguće jer postoje termini: " + t.getName()
                            + ". Umesto toga isključite opciju Aktivno."));
        }
        repository.delete(t);
    }

    private void requireUniqueName(String name, Long ownId) {
        repository.findByNameIgnoreCase(name).filter(other -> !other.getId().equals(ownId)).ifPresent(other -> {
            throw new ConflictException(text("There is already a training type called ",
                    "Već postoji vrsta treninga sa nazivom ") + other.getName());
        });
    }

    private static void apply(TrainingType t, TrainingTypeRequest req) {
        t.setName(req.name().trim());
        t.setDescription(StringUtils.hasText(req.description()) ? req.description().trim() : null);
        if (req.active() != null) t.setActive(req.active());
    }
}
