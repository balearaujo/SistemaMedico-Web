import { clearStoredSession, getStoredSession } from "./session";

const API_BASE = "/api/v1";

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function authHeaders(): Record<string, string> {
  const session = getStoredSession();
  return session !== null ? { Authorization: `Bearer ${session.token}` } : {};
}

// El middleware del backend también responde 500 cuando el token falta o expiró.
function isSessionRejected(status: number, message: string): boolean {
  if (status === 401) return true;
  return status === 500 && /token/i.test(message);
}

async function toApiError(response: Response): Promise<ApiError> {
  const message = await response
    .json()
    .then((body: { message?: unknown }) =>
      typeof body?.message === "string" && body.message !== "" ? body.message : null,
    )
    .catch(() => null);
  const fallback = `La API respondió con un error (${response.status}).`;

  if (message !== null && isSessionRejected(response.status, message) && getStoredSession() !== null) {
    clearStoredSession();
  }
  return new ApiError(message ?? fallback, response.status);
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
        ...(options?.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new ApiError(
      "No fue posible conectar con la API. Verifica que el backend esté en ejecución (puerto 3000).",
      0,
    );
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  return (await response.json()) as T;
}

/** Descarga un archivo con la sesión activa y obtiene su nombre del encabezado. */
async function download(path: string): Promise<{ blob: Blob; filename: string | null }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { headers: authHeaders() });
  } catch {
    throw new ApiError(
      "No fue posible conectar con la API. Verifica que el backend esté en ejecución (puerto 3000).",
      0,
    );
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  const disposition = response.headers.get("Content-Disposition");
  const match = /filename="?([^";]+)"?/i.exec(disposition ?? "");
  return { blob: await response.blob(), filename: match?.[1] ?? null };
}

/** Envía peticiones a `/api/v1`; Vite las redirige al backend y adjunta la sesión. */
export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  download,
};
