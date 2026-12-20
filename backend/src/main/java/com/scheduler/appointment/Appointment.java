package com.scheduler.appointment;

import com.scheduler.client.Client;
import com.scheduler.doctor.Doctor;
import com.scheduler.trainingtype.TrainingType;
import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "appointment")
public class Appointment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AppointmentKind kind;

    @ManyToMany
    @JoinTable(name = "appointment_client",
            joinColumns = @JoinColumn(name = "appointment_id"),
            inverseJoinColumns = @JoinColumn(name = "client_id"))
    @OrderBy("lastName, firstName")
    private Set<Client> clients = new LinkedHashSet<>();

    /** How many more people attend who aren't in the client list. */
    @Column(name = "unnamed_people", nullable = false)
    private int unnamedPeople;

    /** The doctor or trainer who leads the appointment. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "doctor_id")
    private Doctor doctor;

    @Column(nullable = false)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "training_format")
    private TrainingFormat trainingFormat;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "training_type_id")
    private TrainingType trainingType;

    @Column(name = "start_time", nullable = false)
    private OffsetDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private OffsetDateTime endTime;

    private String location;
    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AppointmentStatus status = AppointmentStatus.SCHEDULED;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = updatedAt = OffsetDateTime.now();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public AppointmentKind getKind() { return kind; }
    public void setKind(AppointmentKind kind) { this.kind = kind; }
    public Set<Client> getClients() { return clients; }
    public int getUnnamedPeople() { return unnamedPeople; }
    public void setUnnamedPeople(int unnamedPeople) { this.unnamedPeople = unnamedPeople; }
    /** Everyone attending, named or not. */
    public int getHeadcount() { return clients.size() + unnamedPeople; }
    public Doctor getDoctor() { return doctor; }
    public void setDoctor(Doctor doctor) { this.doctor = doctor; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public TrainingFormat getTrainingFormat() { return trainingFormat; }
    public void setTrainingFormat(TrainingFormat trainingFormat) { this.trainingFormat = trainingFormat; }
    public TrainingType getTrainingType() { return trainingType; }
    public void setTrainingType(TrainingType trainingType) { this.trainingType = trainingType; }
    public OffsetDateTime getStartTime() { return startTime; }
    public void setStartTime(OffsetDateTime startTime) { this.startTime = startTime; }
    public OffsetDateTime getEndTime() { return endTime; }
    public void setEndTime(OffsetDateTime endTime) { this.endTime = endTime; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    /** The status as stored. Use {@link #getCurrentStatus()} for what users should see. */
    public AppointmentStatus getStatus() { return status; }
    /** A scheduled appointment whose end time has passed is completed. */
    public AppointmentStatus getCurrentStatus() {
        return status == AppointmentStatus.SCHEDULED && !endTime.isAfter(OffsetDateTime.now())
                ? AppointmentStatus.COMPLETED : status;
    }
    public void setStatus(AppointmentStatus status) { this.status = status; }
}
