/**
 * Typed API client for the Amble backend.
 * All requests are same-origin relative (Vite proxies /api in dev; Express
 * serves the build in production), so cookies flow automatically.
 */

export type TimeOfDay = "MORNING" | "AFTERNOON" | "EVENING" | "FLEX";
export type Category =
  | "activity"
  | "food"
  | "stay"
  | "flight"
  | "transport"
  | "note";

export interface ItineraryItem {
  id: string;
  timeOfDay: TimeOfDay;
  order: number;
  title: string;
  description: string;
  category: Category;
  location: string | null;
  estimatedCost: number | null;
  lat: number | null;
  lng: number | null;
}

export interface ItineraryDay {
  id: string;
  dayNumber: number;
  date: string | null;
  title: string | null;
  theme: string | null;
  totalCost: number;
  items: ItineraryItem[];
}

export interface Trip {
  id: string;
  userId: string | null;
  title: string;
  summary: string | null;
  destinations: string[];
  interests: string[];
  startDate: string | null;
  endDate: string | null;
  travelers: number | null;
  budget: string | null;
  pace: string | null;
  status: string;
  currency: string;
  isSample: boolean;
  coverImage: string | null;
  createdAt: string;
  updatedAt: string;
  dayCount: number | null;
  totalCostPerPerson: number | null;
  days: ItineraryDay[];
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  authProvider: string;
}

export interface PlanInputs {
  destinations: string[];
  tripLengthDays: number | null;
  startDate: string | null;
  travelers: number | null;
  budget: string | null;
  interests: string[];
  pace: string | null;
  occasion: string | null;
}

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// SSE streaming for /api/plan and /api/refine
// ---------------------------------------------------------------------------

export interface StreamHandlers {
  onStage?: (message: string) => void;
  onMock?: (isMock: boolean) => void;
  signal?: AbortSignal;
}

async function postStream(
  path: string,
  body: unknown,
  handlers: StreamHandlers
): Promise<Trip> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(body),
    signal: handlers.signal,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    throw new ApiError(message, res.status);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    // Non-streaming path (e.g. SSE blocked by an intermediary).
    const data = (await res.json()) as { trip: Trip; provider: string; mock: boolean };
    handlers.onMock?.(data.mock);
    return data.trip;
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processEvent = (payload: string): Trip | null => {
    if (payload === "[DONE]") return null;
    const evt = JSON.parse(payload) as {
      type?: string;
      message?: string;
      error?: string;
      trip?: Trip;
      mock?: boolean;
    };
    if (evt.type === "stage") {
      handlers.onStage?.(evt.message ?? "");
    } else if (evt.type === "complete") {
      handlers.onMock?.(Boolean(evt.mock));
      return evt.trip ?? null;
    } else if (evt.type === "error") {
      throw new ApiError(evt.error ?? "Planning failed", 502);
    }
    return null;
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline: number;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line.startsWith("data:")) continue;
      const trip = processEvent(line.slice(5).trim());
      if (trip) return trip;
    }
  }
  // Drain remainder (final chunk may not end with newline)
  if (buffer.trim()) {
    const line = buffer.trim();
    if (line.startsWith("data:")) {
      const trip = processEvent(line.slice(5).trim());
      if (trip) return trip;
    }
  }
  throw new ApiError("The plan stream ended before a result arrived.", 500);
}

// ---------------------------------------------------------------------------
// API operations
// ---------------------------------------------------------------------------

export const api = {
  // auth
  me: () => apiFetch<{ user: User | null }>("/api/auth/me"),
  providers: () =>
    apiFetch<{ google: { configured: boolean }; email: { configured: boolean } }>(
      "/api/auth/providers"
    ),
  register: (body: { email: string; password: string; name?: string }) =>
    apiFetch<{ user: User }>("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    apiFetch<{ user: User }>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  updateProfile: (body: { name?: string }) =>
    apiFetch<{ user: User }>("/api/auth/profile", { method: "PUT", body: JSON.stringify(body) }),

  // trips
  samples: () => apiFetch<{ trips: Trip[] }>("/api/trips/samples"),
  myTrips: () =>
    apiFetch<{ trips: (Trip & { messageCount?: number })[] }>("/api/trips"),
  createTrip: (body: Partial<Trip> & { destinations?: string[] }) =>
    apiFetch<{ trip: Trip }>("/api/trips", { method: "POST", body: JSON.stringify(body) }),
  getTrip: (id: string, token?: string) =>
    apiFetch<{ trip: Trip }>(`/api/trips/${id}${token ? `?token=${token}` : ""}`),
  claimTrip: (id: string) =>
    apiFetch<{ trip: Trip }>(`/api/trips/${id}/claim`, { method: "POST" }),
  shareTrip: (id: string) =>
    apiFetch<{ shareToken: string | null; public: boolean }>(`/api/trips/${id}/share`, {
      method: "POST",
    }),
  deleteTrip: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/trips/${id}`, { method: "DELETE" }),
  updateTrip: (id: string, body: Record<string, unknown>) =>
    apiFetch<{ trip: Trip }>(`/api/trips/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  // ai
  plan: (
    body: { inputs: PlanInputs; conversation?: { role: string; content: string }[] },
    handlers: StreamHandlers
  ) => postStream("/api/plan", body, handlers),
  refine: (
    body: {
      tripId: string;
      instruction: string;
      conversation?: { role: string; content: string }[];
    },
    handlers: StreamHandlers
  ) => postStream("/api/refine", body, handlers),

  // expert
  expertTeam: () => apiFetch<{ experts: Expert[] }>("/api/expert/team"),
  expertRequest: (body: {
    name: string;
    email: string;
    message: string;
    tripId?: string;
  }) => apiFetch<{ ok: boolean; requestId: string; message: string }>("/api/expert/request", {
    method: "POST",
    body: JSON.stringify(body),
  }),
};

export interface Expert {
  id: string;
  name: string;
  specialty: string;
  bio: string;
  location: string;
}
