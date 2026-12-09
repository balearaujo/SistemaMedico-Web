import type { Patient } from "./patient.types";

export type AppointmentStatus = "pendiente" | "confirmada" | "cancelada";

export type AppointmentPatient = Pick<Patient, "id_patient" | "full_name" | "contact">;

export interface Appointment {
  id_med_app: number;
  id_patient: number;
  date_app: string;
  hour_app: string;
  confirm_contact: string;
  status_app: AppointmentStatus;
}

export type AppointmentWithPatient = Appointment & { patient: AppointmentPatient };

/**
 * Datos para registrar una cita:
 * - paciente existente → `id_patient`;
 * - paciente nuevo → `patient` con nombre y fecha de nacimiento
 *   (el backend lo deduplica por nombre + nacimiento antes de crearlo).
 */
export interface CreateAppointmentDto {
  id_patient?: number;
  patient?: { full_name: string; birthdate: string };
  date_app: string;
  hour_app: string;
  confirm_contact: string;
}
