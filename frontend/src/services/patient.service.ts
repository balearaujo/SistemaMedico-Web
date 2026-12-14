import { http } from "./http";
import type { Patient } from "../types/patient.types";

/** Respuesta de la API; `age` la calcula el backend. */
interface ApiPatient {
  id_patient: number;
  full_name: string;
  birthdate: string;
  contact: string;
  opening_date: string;
  age: number;
}

function toPatient(raw: ApiPatient): Patient {
  const age = Number(raw.age);
  return {
    id_patient: raw.id_patient,
    full_name: raw.full_name,
    birthdate: String(raw.birthdate).slice(0, 10),
    contact: raw.contact,
    opening_date: String(raw.opening_date ?? "").slice(0, 10),
    age: Number.isFinite(age) ? age : undefined,
  };
}

export const patientService = {
  async search(query: string): Promise<Patient[]> {
    const normalized = query.trim();
    const path = normalized === "" ? "/patients/search" : `/patients/search?q=${encodeURIComponent(normalized)}`;
    const response = await http.get<ApiPatient[]>(path);
    return response.map(toPatient);
  },
};
