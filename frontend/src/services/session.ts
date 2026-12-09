import type { AuthSession, AuthUser } from "../types/auth.types";

const STORAGE_KEY = "medicore.session";

type SessionListener = () => void;
const listeners = new Set<SessionListener>();

function isValidSession(value: unknown): value is AuthSession {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<AuthSession>;
  const user = candidate.user as Partial<AuthUser> | undefined;
  return (
    typeof candidate.token === "string" &&
    candidate.token !== "" &&
    typeof user?.id_user === "number" &&
    typeof user?.username === "string" &&
    (user?.role === "doctor" || user?.role === "secretaria")
  );
}

export function getStoredSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: AuthSession): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  emitSessionChange();
}

export function clearStoredSession(): void {
  window.localStorage.removeItem(STORAGE_KEY);
  emitSessionChange();
}

function emitSessionChange(): void {
  listeners.forEach((listener) => listener());
}

// Permite que React actualice el contexto cuando el cliente HTTP invalida la sesión.
export function subscribeToSession(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
