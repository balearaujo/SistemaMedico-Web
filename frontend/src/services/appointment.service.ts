import { http } from "./http";
import type {
  Appointment,
  AppointmentStatus,
  AppointmentWithPatient,
  CreateAppointmentDto,
} from "../types/appointment.types";

interface ApiAppointment {
  id_med_app: number;
  id_patient: number;
  date_app: string;
  hour_app: string;
  confirm_contact: string;
  status_app: AppointmentStatus;
  patient: { id_patient: number; full_name: string; contact: string } | null;
}

interface ApiAgendaResponse {
  date: string;
  total: number;
  appointments: ApiAppointment[];
}

/** Recorta fecha y hora a los formatos usados por la interfaz. */
function toAppointmentWithPatient(row: ApiAppointment): AppointmentWithPatient {
  return {
    id_med_app: row.id_med_app,
    id_patient: row.id_patient,
    date_app: String(row.date_app).slice(0, 10),
    hour_app: String(row.hour_app).slice(0, 5),
    confirm_contact: row.confirm_contact,
    status_app: row.status_app,
    patient: {
      id_patient: row.patient?.id_patient ?? row.id_patient,
      full_name: row.patient?.full_name ?? "Paciente",
      contact: row.patient?.contact ?? row.confirm_contact,
    },
  };
}

export const appointmentService = {
  async getByDate(date: string): Promise<AppointmentWithPatient[]> {
    const response = await http.get<ApiAgendaResponse>(`/appointments?date=${encodeURIComponent(date)}`);
    return response.appointments
      .map(toAppointmentWithPatient)
      .sort((a, b) => a.hour_app.localeCompare(b.hour_app));
  },

  // El backend deduplica pacientes nuevos por nombre y nacimiento, y rechaza horarios ocupados.
  async create(dto: CreateAppointmentDto): Promise<AppointmentWithPatient> {
    const body =
      dto.id_patient !== undefined
        ? {
            id_patient: dto.id_patient,
            date_app: dto.date_app,
            hour_app: dto.hour_app,
            confirm_contact: dto.confirm_contact,
          }
        : {
            patient: dto.patient,
            date_app: dto.date_app,
            hour_app: dto.hour_app,
            confirm_contact: dto.confirm_contact,
          };
    const created = await http.post<ApiAppointment>("/appointments", body);
    return toAppointmentWithPatient(created);
  },

  // El backend no incluye al paciente en la respuesta; el hook lo recupera de la agenda.
  async updateStatus(id: number, status: AppointmentStatus): Promise<Appointment> {
    const updated = await http.patch<ApiAppointment>(`/appointments/${id}`, { status_app: status });
    return {
      id_med_app: updated.id_med_app,
      id_patient: updated.id_patient,
      date_app: String(updated.date_app).slice(0, 10),
      hour_app: String(updated.hour_app).slice(0, 5),
      confirm_contact: updated.confirm_contact,
      status_app: updated.status_app,
    };
  },
};
