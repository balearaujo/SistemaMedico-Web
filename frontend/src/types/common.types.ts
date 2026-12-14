/** Resultado de una operación que puede fallar sin lanzar el error a la interfaz. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };
