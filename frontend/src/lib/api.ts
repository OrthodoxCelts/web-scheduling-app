export type AppointmentKind = "THERAPY" | "TRAINING" | "DOCTOR_VISIT";
export type TrainingFormat = "INDIVIDUAL" | "GROUP";
export type TrainingType =
  | "STRENGTH" | "CARDIO" | "HIIT" | "MOBILITY" | "YOGA"
  | "PILATES" | "CROSSFIT" | "ASSESSMENT" | "OTHER";

export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export const APPOINTMENT_KINDS: AppointmentKind[] = ["THERAPY", "TRAINING", "DOCTOR_VISIT"];

export const KIND_INFO: Record<AppointmentKind, { label: string }> = {
  THERAPY: { label: "Physical therapy" },
  TRAINING: { label: "Training" },
  DOCTOR_VISIT: { label: "Doctor's appointment" },
};

export const TRAINING_TYPES: TrainingType[] = [
  "STRENGTH", "CARDIO", "HIIT", "MOBILITY", "YOGA", "PILATES", "CROSSFIT", "ASSESSMENT", "OTHER",
];

export const APPOINTMENT_STATUSES: AppointmentStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"];

/** How many people fit in one appointment. Mirrors the limits enforced by AppointmentService. */
export const partyLimits = (kind: AppointmentKind, format: TrainingFormat): { min: number; max: number } => {
  if (kind === "DOCTOR_VISIT") return { min: 1, max: 1 };
  if (kind === "TRAINING" && format === "GROUP") return { min: 3, max: Infinity };
  return { min: 1, max: 4 };
};

/** Therapy is usually for up to this many people; more is allowed but worth a second look. */
export const USUAL_THERAPY_PEOPLE = 2;

export const label = (s: string) =>
  s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

/** Title the server generates when none is given. */
export const defaultTitle = (kind: AppointmentKind, format: TrainingFormat | null, type: TrainingType | null) =>
  kind === "TRAINING"
    ? `${label(type ?? "OTHER")}${format === "GROUP" ? " group" : ""} session`
    : KIND_INFO[kind].label;

export interface Client {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  color: string;
  active: boolean;
  createdAt: string;
}

export type ClientInput = Pick<Client, "firstName" | "lastName" | "color" | "active"> & {
  email?: string | null;
  phone?: string | null;
  notes?: string | null;
};

export type StaffRole = "DOCTOR" | "TRAINER";

export const ROLE_LABEL: Record<StaffRole, string> = { DOCTOR: "Doctor", TRAINER: "Trainer" };

/** Someone who leads appointments: a doctor or a trainer. */
export interface Doctor {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  role: StaffRole;
  color: string;
  specialty: string | null;
  email: string | null;
  phone: string | null;
  external: boolean;
  active: boolean;
}

export type DoctorInput = Pick<Doctor, "firstName" | "lastName" | "role" | "color" | "external" | "active"> & {
  specialty?: string | null;
  email?: string | null;
  phone?: string | null;
};

export interface Appointment {
  id: number;
  kind: AppointmentKind;
  clients: Pick<Client, "id" | "fullName" | "color">[];
  /** People who attend but aren't in the client list. */
  unnamedPeople: number;
  doctor: Pick<Doctor, "id" | "fullName" | "role" | "color" | "external"> | null;
  trainingFormat: TrainingFormat | null;
  trainingType: TrainingType | null;
  title: string;
  start: string;
  end: string;
  location: string | null;
  notes: string | null;
  status: AppointmentStatus;
}

export interface AppointmentInput {
  kind: AppointmentKind;
  clientIds: number[];
  unnamedPeople?: number;
  doctorId?: number;
  trainingFormat?: TrainingFormat;
  trainingType?: TrainingType;
  title?: string;
  start: string; // ISO-8601 with offset
  end: string;
  location?: string;
  notes?: string;
  status?: AppointmentStatus;
  allowOverlap?: boolean;
}

/** "Ana Kovac, Ivan Horvat +2", or "3 people (no names)" when no client is named. */
export const clientNames = (a: Appointment, max = 2) => {
  if (a.clients.length === 0) return `${a.unnamedPeople} ${a.unnamedPeople === 1 ? "person" : "people"} (no names)`;
  const names = a.clients.slice(0, max).map((c) => c.fullName).join(", ");
  const more = Math.max(0, a.clients.length - max) + a.unnamedPeople;
  return more > 0 ? `${names} +${more}` : names;
};

/** Whose color an appointment takes on the calendar. */
export type ColorBy = "leader" | "client";

/** Uses the other person's color when the chosen one isn't set on the appointment. */
export const appointmentColor = (a: Appointment, by: ColorBy) => {
  const leader = a.doctor?.color;
  const client = a.clients[0]?.color;
  return (by === "leader" ? leader ?? client : client ?? leader) ?? "#607d8b";
};

/** Black or white, whichever reads well on the given #rrggbb background. */
export const textOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? "#000000" : "#ffffff";
};

/** Error carrying the HTTP status and Spring's ProblemDetail fields. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
  get isConflict() {
    return this.status === 409;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let errors: Record<string, string> = {};
    try {
      const body = await res.json();
      message = body.detail ?? body.title ?? message;
      errors = body.errors ?? {};
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, message, errors);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  clients: {
    list: (q?: string, activeOnly = false) => {
      const p = new URLSearchParams();
      if (q) p.set("q", q);
      if (activeOnly) p.set("activeOnly", "true");
      return request<Client[]>(`/clients?${p}`);
    },
    create: (c: ClientInput) => request<Client>("/clients", { method: "POST", body: json(c) }),
    update: (id: number, c: ClientInput) =>
      request<Client>(`/clients/${id}`, { method: "PUT", body: json(c) }),
    remove: (id: number) => request<void>(`/clients/${id}`, { method: "DELETE" }),
  },
  doctors: {
    list: () => request<Doctor[]>("/doctors"),
    create: (d: DoctorInput) => request<Doctor>("/doctors", { method: "POST", body: json(d) }),
    update: (id: number, d: DoctorInput) =>
      request<Doctor>(`/doctors/${id}`, { method: "PUT", body: json(d) }),
    remove: (id: number) => request<void>(`/doctors/${id}`, { method: "DELETE" }),
  },
  appointments: {
    list: (from: Date, to: Date, clientId?: number) => {
      const p = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
      if (clientId) p.set("clientId", String(clientId));
      return request<Appointment[]>(`/appointments?${p}`);
    },
    create: (a: AppointmentInput) => request<Appointment>("/appointments", { method: "POST", body: json(a) }),
    update: (id: number, a: AppointmentInput) =>
      request<Appointment>(`/appointments/${id}`, { method: "PUT", body: json(a) }),
    reschedule: (id: number, start: string, end: string, allowOverlap = false) =>
      request<Appointment>(`/appointments/${id}/time`, {
        method: "PATCH",
        body: json({ start, end, allowOverlap }),
      }),
    remove: (id: number) => request<void>(`/appointments/${id}`, { method: "DELETE" }),
  },
};
