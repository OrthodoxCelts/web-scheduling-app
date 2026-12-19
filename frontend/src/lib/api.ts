export type WorkoutType =
  | "STRENGTH" | "CARDIO" | "HIIT" | "MOBILITY" | "YOGA"
  | "PILATES" | "CROSSFIT" | "ASSESSMENT" | "OTHER";

export type WorkoutStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED" | "NO_SHOW";

export const WORKOUT_TYPES: WorkoutType[] = [
  "STRENGTH", "CARDIO", "HIIT", "MOBILITY", "YOGA", "PILATES", "CROSSFIT", "ASSESSMENT", "OTHER",
];

export const WORKOUT_STATUSES: WorkoutStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"];

export const label = (s: string) =>
  s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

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

export interface Workout {
  id: number;
  clientId: number;
  clientName: string;
  clientColor: string;
  title: string;
  type: WorkoutType;
  start: string;
  end: string;
  location: string | null;
  notes: string | null;
  status: WorkoutStatus;
}

export interface WorkoutInput {
  clientId: number;
  title?: string;
  type: WorkoutType;
  start: string; // ISO-8601 with offset
  end: string;
  location?: string;
  notes?: string;
  status?: WorkoutStatus;
  allowOverlap?: boolean;
}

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
  workouts: {
    list: (from: Date, to: Date, clientId?: number) => {
      const p = new URLSearchParams({ from: from.toISOString(), to: to.toISOString() });
      if (clientId) p.set("clientId", String(clientId));
      return request<Workout[]>(`/workouts?${p}`);
    },
    create: (w: WorkoutInput) => request<Workout>("/workouts", { method: "POST", body: json(w) }),
    update: (id: number, w: WorkoutInput) =>
      request<Workout>(`/workouts/${id}`, { method: "PUT", body: json(w) }),
    reschedule: (id: number, start: string, end: string, allowOverlap = false) =>
      request<Workout>(`/workouts/${id}/time`, {
        method: "PATCH",
        body: json({ start, end, allowOverlap }),
      }),
    remove: (id: number) => request<void>(`/workouts/${id}`, { method: "DELETE" }),
  },
};
