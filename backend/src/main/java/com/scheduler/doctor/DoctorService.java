package com.scheduler.doctor;

import com.scheduler.appointment.AppointmentRepository;
import com.scheduler.common.ConflictException;
import com.scheduler.common.NotFoundException;
import com.scheduler.doctor.DoctorDtos.DoctorRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

import static com.scheduler.common.Texts.text;

@Service
@Transactional
public class DoctorService {

    private final DoctorRepository repository;
    private final AppointmentRepository appointments;

    public DoctorService(DoctorRepository repository, AppointmentRepository appointments) {
        this.repository = repository;
        this.appointments = appointments;
    }

    @Transactional(readOnly = true)
    public List<Doctor> list(boolean activeOnly) {
        return repository.list(activeOnly);
    }

    @Transactional(readOnly = true)
    public Doctor get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(
                        text("Doctor or trainer " + id + " not found", "Lekar ili trener " + id + " nije pronađen")));
    }

    public Doctor create(DoctorRequest req) {
        Doctor d = new Doctor();
        apply(d, req);
        return repository.save(d);
    }

    public Doctor update(Long id, DoctorRequest req) {
        Doctor d = get(id);
        apply(d, req);
        return d;
    }

    public void delete(Long id) {
        Doctor d = get(id);
        if (appointments.existsByDoctorId(id)) {
            throw new ConflictException(text(
                    d.getFullName() + " has appointments and can't be deleted. Mark them as inactive instead.",
                    "Brisanje nije moguće jer postoje termini: " + d.getFullName()
                            + ". Umesto toga isključite opciju Aktivno."));
        }
        repository.delete(d);
    }

    private static void apply(Doctor d, DoctorRequest req) {
        d.setFirstName(req.firstName().trim());
        d.setLastName(req.lastName().trim());
        if (req.role() != null) d.setRole(req.role());
        if (StringUtils.hasText(req.color())) d.setColor(req.color());
        d.setSpecialty(blankToNull(req.specialty()));
        d.setEmail(blankToNull(req.email()));
        d.setPhone(blankToNull(req.phone()));
        d.setExternal(req.external());
        if (req.active() != null) d.setActive(req.active());
    }

    private static String blankToNull(String s) {
        return StringUtils.hasText(s) ? s.trim() : null;
    }
}
