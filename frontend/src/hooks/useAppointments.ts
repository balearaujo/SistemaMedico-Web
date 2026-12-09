import { useCallback, useEffect, useMemo, useState } from "react";
import { appointmentService } from "../services/appointment.service";
import type {
  Appointment,
  AppointmentStatus,
  AppointmentWithPatient,
  CreateAppointmentDto,
} from "../types/appointment.types";
import type { Result } from "../types/common.types";
import { useDebounce } from "./useDebounce";

export type AppointmentStatusFilter = AppointmentStatus | "todas";

export interface AppointmentFilter {
  status?: AppointmentStatusFilter;
  query?: string;
}

interface UseAppointmentsResult {
  appointments: AppointmentWithPatient[];
  all: AppointmentWithPatient[];
  loading: boolean;
  error: string | null;
  submitting: boolean;
  refetch: () => Promise<void>;
  create: (dto: CreateAppointmentDto) => Promise<Result<AppointmentWithPatient>>;
  updateStatus: (id: number, status: AppointmentStatus) => Promise<Result<AppointmentWithPatient>>;
}

function toErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useAppointments(date: string, filter: AppointmentFilter = {}): UseAppointmentsResult {
  const { status = "todas", query = "" } = filter;
  const debouncedQuery = useDebounce(query, 300);
  const [all, setAll] = useState<AppointmentWithPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(
    async (silent: boolean): Promise<void> => {
      if (!silent) {
        setLoading(true);
        setError(null);
      }
      try {
        const appointments = await appointmentService.getByDate(date);
        setAll(appointments);
        setError(null);
      } catch (caughtError) {
        setError(toErrorMessage(caughtError, "No fue posible cargar la agenda."));
      } finally {
        setLoading(false);
      }
    },
    [date],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const appointments = useMemo(() => {
    const byStatus = status === "todas" ? all : all.filter((appointment) => appointment.status_app === status);
    const normalizedQuery = debouncedQuery.trim().toLowerCase();
    if (normalizedQuery === "") return byStatus;
    return byStatus.filter(
      (appointment) =>
        appointment.patient.full_name.toLowerCase().includes(normalizedQuery) ||
        appointment.confirm_contact.toLowerCase().includes(normalizedQuery),
    );
  }, [all, status, debouncedQuery]);

  const create = useCallback(
    async (dto: CreateAppointmentDto): Promise<Result<AppointmentWithPatient>> => {
      setSubmitting(true);
      try {
        const created = await appointmentService.create(dto);
        await load(true);
        return { ok: true, data: created };
      } catch (caughtError) {
        return { ok: false, error: toErrorMessage(caughtError, "No fue posible registrar la cita.") };
      } finally {
        setSubmitting(false);
      }
    },
    [load],
  );

  const updateStatus = useCallback(
    async (id: number, nextStatus: AppointmentStatus): Promise<Result<AppointmentWithPatient>> => {
      setSubmitting(true);
      try {
        const updated: Appointment = await appointmentService.updateStatus(id, nextStatus);
        // El PATCH no devuelve al paciente; se une con la agenda ya cargada.
        const patient =
          all.find((appointment) => appointment.id_med_app === id)?.patient ?? {
            id_patient: updated.id_patient,
            full_name: "Paciente",
            contact: updated.confirm_contact,
          };
        await load(true);
        return { ok: true, data: { ...updated, patient } };
      } catch (caughtError) {
        return { ok: false, error: toErrorMessage(caughtError, "No fue posible actualizar la cita.") };
      } finally {
        setSubmitting(false);
      }
    },
    [all, load],
  );

  const refetch = useCallback(async (): Promise<void> => {
    await load(false);
  }, [load]);

  return { appointments, all, loading, error, submitting, refetch, create, updateStatus };
}
