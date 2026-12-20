package com.scheduler.client;

import com.scheduler.appointment.AppointmentRepository;
import com.scheduler.client.ClientDtos.ClientRequest;
import com.scheduler.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;

import static com.scheduler.common.Texts.text;

@Service
@Transactional
public class ClientService {

    private final ClientRepository repository;
    private final AppointmentRepository appointments;

    public ClientService(ClientRepository repository, AppointmentRepository appointments) {
        this.repository = repository;
        this.appointments = appointments;
    }

    @Transactional(readOnly = true)
    public List<Client> search(String q, boolean activeOnly) {
        return repository.search(StringUtils.hasText(q) ? q.trim() : null, activeOnly);
    }

    @Transactional(readOnly = true)
    public Client get(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException(text("Client " + id + " not found", "Klijent " + id + " nije pronađen")));
    }

    public Client create(ClientRequest req) {
        Client c = new Client();
        apply(c, req);
        return repository.save(c);
    }

    public Client update(Long id, ClientRequest req) {
        Client c = get(id);
        apply(c, req);
        return c;
    }

    /** Removes the client from shared appointments and deletes appointments that were theirs alone. */
    public void delete(Long id) {
        Client c = get(id);
        appointments.deleteAll(appointments.findAttendedOnlyBy(id));
        repository.delete(c); // the database cascades the delete to appointment_client
    }

    private static void apply(Client c, ClientRequest req) {
        c.setFirstName(req.firstName().trim());
        c.setLastName(req.lastName().trim());
        c.setEmail(blankToNull(req.email()));
        c.setPhone(blankToNull(req.phone()));
        c.setNotes(blankToNull(req.notes()));
        if (StringUtils.hasText(req.color())) c.setColor(req.color());
        if (req.active() != null) c.setActive(req.active());
    }

    private static String blankToNull(String s) {
        return StringUtils.hasText(s) ? s.trim() : null;
    }
}
