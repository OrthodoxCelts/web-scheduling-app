import { MESSAGES } from "@/lib/i18n";

export type AppointmentKind = "THERAPY" | "TRAINING" | "DOCTOR_VISIT";
export type TrainingFormat = "INDIVIDUAL" | "GROUP";

export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export const APPOINTMENT_KINDS: AppointmentKind[] = ["THERAPY", "TRAINING", "DOCTOR_VISIT"];

/** For the filter and the icon. The appointment itself takes a person's color, see appointmentColor. */
export const KIND_COLOR: Record<AppointmentKind, string> = {
  THERAPY: "#00796b", TRAINING: "#c2410c", DOCTOR_VISIT: "#6a1b9a",
};

export const APPOINTMENT_STATUSES: AppointmentStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"];

/** Most people in one appointment. Mirrors the limits enforced by AppointmentService. */
export const maxPeople = (kind: AppointmentKind, format: TrainingFormat) => {
  if (kind === "DOCTOR_VISIT") return 1;
  if (kind === "TRAINING" && format === "GROUP") return Infinity;
  if (kind === "TRAINING") return 2;
  return 4;
};

/** Therapy is usually for up to this many people; more is allowed but worth a second look. */
export const USUAL_THERAPY_PEOPLE = 2;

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

export interface TrainingType {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
}

export type TrainingTypeInput = Pick<TrainingType, "name" | "active"> & { description?: string | null };

export interface Appointment {
  id: number;
  kind: AppointmentKind;
  clients: Pick<Client, "id" | "fullName" | "color">[];
  /** People who attend but aren't in the client list. */
  unnamedPeople: number;
  doctor: Pick<Doctor, "id" | "fullName" | "role" | "color" | "external"> | null;
  trainingFormat: TrainingFormat | null;
  trainingType: Pick<TrainingType, "id" | "name"> | null;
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
  trainingTypeId?: number;
  title?: string;
  start: string; // ISO-8601 with offset
  end: string;
  location?: string;
  notes?: string;
  status?: AppointmentStatus;
  allowOverlap?: boolean;
}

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

export type UserRole = "ADMIN" | "STAFF";

/** Someone from the staff who can log in. */
export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  /** Hasn't chosen a password yet. */
  pending: boolean;
}

export type UserInput = Pick<User, "name" | "email" | "role" | "active">;

/** token: goes into the one-time link for choosing a password, see passwordLink. */
export interface UserLink {
  user: User;
  token: string;
}

/** After #, so that the token isn't sent to any server or written to its logs when the link is opened. */
export const passwordLink = (token: string) => `${window.location.origin}/set-password#${token}`;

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

let onLoggedOut = () => {};

/** Called when the server says that nobody is logged in, for example because the session expired. */
export const setOnLoggedOut = (callback: () => void) => {
  onLoggedOut = callback;
};

const readCsrfToken = () => document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1];

/** The server only accepts changes that repeat its cookie in a header, which other sites can't do. */
async function send(path: string, init: RequestInit): Promise<Response> {
  if (!init.method) return fetch(path, init);
  if (!readCsrfToken()) await fetch("/api/auth/csrf", { cache: "no-store" });
  const attempt = async () => {
    const token = readCsrfToken() ?? "";
    const res = await fetch(path, { ...init, headers: { ...init.headers, "X-XSRF-TOKEN": token } });
    return { res, token };
  };
  const { res, token } = await attempt();
  // Another response may replace the cookie just before this is sent. The server then refuses it unprocessed.
  return res.status === 403 && readCsrfToken() !== token ? (await attempt()).res : res;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // The server writes its error messages in this language.
  const language = document.documentElement.lang;
  const res = await send(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", "Accept-Language": language },
    cache: "no-store",
  });
  if (!res.ok) {
    if (res.status === 401) onLoggedOut();
    let message = MESSAGES[language === "en" ? "en" : "sr"].errors.request(res.status);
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

/** Alphabetical by the name as displayed (first name, then last name). */
const byName = <T extends { fullName: string }>(people: T[]) =>
  [...people].sort((a, b) => a.fullName.localeCompare(b.fullName));

const withSortedClients = (a: Appointment): Appointment => ({ ...a, clients: byName(a.clients) });

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  auth: {
    me: () => request<User>("/auth/me"),
    login: (email: string, password: string) =>
      request<User>("/auth/login", { method: "POST", body: json({ email, password }) }),
    logout: () => request<void>("/auth/logout", { method: "POST" }),
    linkOwner: (token: string) =>
      request<Pick<User, "name" | "email">>("/auth/link", { method: "POST", body: json({ token }) }),
    setPassword: (token: string, password: string) =>
      request<void>("/auth/password", { method: "POST", body: json({ token, password }) }),
  },
  users: {
    list: () => request<User[]>("/users").then((list) => list.sort((a, b) => a.name.localeCompare(b.name))),
    create: (u: UserInput) => request<UserLink>("/users", { method: "POST", body: json(u) }),
    update: (id: number, u: UserInput) => request<User>(`/users/${id}`, { method: "PUT", body: json(u) }),
    createLink: (id: number) => request<UserLink>(`/users/${id}/link`, { method: "POST" }),
    remove: (id: number) => request<void>(`/users/${id}`, { method: "DELETE" }),
  },
  clients: {
    list: (q?: string, activeOnly = false) => {
      const p = new URLSearchParams();
      if (q) p.set("q", q);
      if (activeOnly) p.set("activeOnly", "true");
      return request<Client[]>(`/clients?${p}`).then(byName);
    },
    create: (c: ClientInput) => request<Client>("/clients", { method: "POST", body: json(c) }),
    update: (id: number, c: ClientInput) =>
      request<Client>(`/clients/${id}`, { method: "PUT", body: json(c) }),
    remove: (id: number) => request<void>(`/clients/${id}`, { method: "DELETE" }),
  },
  doctors: {
    list: () => request<Doctor[]>("/doctors").then(byName),
    create: (d: DoctorInput) => request<Doctor>("/doctors", { method: "POST", body: json(d) }),
    update: (id: number, d: DoctorInput) =>
      request<Doctor>(`/doctors/${id}`, { method: "PUT", body: json(d) }),
    remove: (id: number) => request<void>(`/doctors/${id}`, { method: "DELETE" }),
  },
  trainingTypes: {
    list: () =>
      request<TrainingType[]>("/training-types").then((list) => list.sort((a, b) => a.name.localeCompare(b.name))),
    create: (t: TrainingTypeInput) => request<TrainingType>("/training-types", { method: "POST", body: json(t) }),
    update: (id: number, t: TrainingTypeInput) =>
      request<TrainingType>(`/training-types/${id}`, { method: "PUT", body: json(t) }),
    remove: (id: number) => request<void>(`/training-types/${id}`, { method: "DELETE" }),
  },
  appointments: {
    list: (from: Date, to: Date, clientId?: number) => {
      const p = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
      if (clientId) p.set("clientId", String(clientId));
      return request<Appointment[]>(`/appointments?${p}`).then((list) => list.map(withSortedClients));
    },
    create: (a: AppointmentInput) =>
      request<Appointment>("/appointments", { method: "POST", body: json(a) }).then(withSortedClients),
    update: (id: number, a: AppointmentInput) =>
      request<Appointment>(`/appointments/${id}`, { method: "PUT", body: json(a) }).then(withSortedClients),
    reschedule: (id: number, start: string, end: string, allowOverlap = false) =>
      request<Appointment>(`/appointments/${id}/time`, {
        method: "PATCH",
        body: json({ start, end, allowOverlap }),
      }),
    remove: (id: number) => request<void>(`/appointments/${id}`, { method: "DELETE" }),
  },
};
