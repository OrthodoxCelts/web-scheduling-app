package com.scheduler.appointment;

public enum AppointmentStatus {
    SCHEDULED,
    /** Shown as "Done". Scheduled appointments count as completed once they end, see {@link Appointment#getCurrentStatus()}. */
    COMPLETED,
    CANCELLED,
    NO_SHOW
}
