import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Badge } from "../components/atoms/Badge";
import { Button } from "../components/atoms/Button";
import { IconWrapper } from "../components/atoms/IconWrapper";
import { IconPaths } from "../components/atoms/IconWrapper/icons";
import { Label } from "../components/atoms/Label";
import { AlertBanner } from "../components/molecules/AlertBanner";
import { SearchBar } from "../components/molecules/SearchBar";
import { StatCard } from "../components/molecules/StatCard";
import { AppointmentFormModal } from "../components/organisms/AppointmentFormModal";
import { AppointmentsTable } from "../components/organisms/AppointmentsTable";
import { PatientListSection } from "../components/organisms/PatientListSection";
import { useAppointments } from "../hooks/useAppointments";
import type { AppointmentStatusFilter } from "../hooks/useAppointments";
import { useAuth } from "../hooks/useAuth";
import { usePatients } from "../hooks/usePatients";
import type { AppointmentWithPatient, CreateAppointmentDto } from "../types/appointment.types";
import type { Patient } from "../types/patient.types";
import type { Result } from "../types/common.types";
import { formatDateShort, relativeDayLabel, todayISO } from "../utils/format";
import styles from "./PatientsAppointmentsPage.module.css";

interface FeedbackState {
  tone: "success" | "error";
  message: string;
}

export function PatientsAppointmentsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AppointmentStatusFilter>("todas");
  const [agendaDate, setAgendaDate] = useState(todayISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [patientsReload, setPatientsReload] = useState(0);
  const [searchParams, setSearchParams] = useSearchParams();

  const board = useAppointments(agendaDate, { status: statusFilter, query });
  const patientsAll = usePatients("", patientsReload);
  const patientsFiltered = usePatients(query, patientsReload);
  const isDoctor = user?.role === "doctor";

  // Abre el formulario cuando la página se visita con `?nueva=1`.
  useEffect(() => {
    if (searchParams.get("nueva") === "1") {
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (feedback === null || feedback.tone !== "success") return;
    const timer = window.setTimeout(() => setFeedback(null), 7000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const handleCreate = async (dto: CreateAppointmentDto): Promise<Result<AppointmentWithPatient>> => {
    const result = await board.create(dto);
    if (result.ok) {
      setModalOpen(false);
      // La creación puede agregar un paciente al listado.
      setPatientsReload((token) => token + 1);
      setFeedback({
        tone: "success",
        message: `Cita agendada para ${result.data.patient.full_name} · ${result.data.date_app} a las ${result.data.hour_app}.`,
      });
    }
    return result;
  };

  const handleConfirm = async (id: number): Promise<void> => {
    const result = await board.updateStatus(id, "confirmada");
    setFeedback(
      result.ok
        ? { tone: "success", message: "La cita fue confirmada." }
        : { tone: "error", message: result.error },
    );
  };

  const handleCancel = async (id: number): Promise<void> => {
    const result = await board.updateStatus(id, "cancelada");
    setFeedback(
      result.ok
        ? { tone: "success", message: "La cita fue cancelada." }
        : { tone: "error", message: result.error },
    );
  };

  const handleSelectPatient = (patient: Patient): void => {
    if (isDoctor) {
      navigate(`/recetas?paciente=${patient.id_patient}`);
    }
  };

  const statsLoading = board.loading || patientsAll.loading;
  const totalCount = board.all.length;
  const pendingCount = board.all.filter((appointment) => appointment.status_app === "pendiente").length;
  const confirmedCount = board.all.filter((appointment) => appointment.status_app === "confirmada").length;
  const relativeDay = relativeDayLabel(agendaDate);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Panel de gestión</p>
          <h1 className={styles.title}>Pacientes y citas</h1>
          <p className={styles.subtitle}>
            Agenda del consultorio
            {relativeDay !== null ? ` · ${relativeDay.toLowerCase()}` : ""} · {formatDateShort(agendaDate)}
          </p>
        </div>
        <Button icon={<IconWrapper size={18}>{IconPaths.plus}</IconWrapper>} onClick={() => setModalOpen(true)}>
          Nueva cita
        </Button>
      </header>

      <section className={styles.stats} aria-label="Resumen de la fecha consultada">
        <StatCard
          label="Citas de la fecha"
          value={totalCount}
          icon={<IconWrapper>{IconPaths.calendar}</IconWrapper>}
          tone="primary"
          loading={statsLoading}
        />
        <StatCard
          label="Pendientes por confirmar"
          value={pendingCount}
          icon={<IconWrapper>{IconPaths.alertTriangle}</IconWrapper>}
          tone="warning"
          loading={statsLoading}
        />
        <StatCard
          label="Confirmadas"
          value={confirmedCount}
          icon={<IconWrapper>{IconPaths.checkCircle}</IconWrapper>}
          tone="success"
          loading={statsLoading}
        />
        <StatCard
          label="Pacientes registrados"
          value={patientsAll.patients.length}
          icon={<IconWrapper>{IconPaths.users}</IconWrapper>}
          tone="info"
          loading={statsLoading}
        />
      </section>

      {feedback !== null ? (
        <AlertBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </AlertBanner>
      ) : board.error !== null ? (
        <AlertBanner tone="error" title="No fue posible cargar la agenda">
          {board.error}{" "}
          <Button variant="secondary" size="sm" onClick={() => void board.refetch()}>
            Reintentar
          </Button>
        </AlertBanner>
      ) : patientsFiltered.error !== null ? (
        <AlertBanner tone="error" title="No fue posible cargar los pacientes">
          {patientsFiltered.error}
        </AlertBanner>
      ) : null}

      <div className={styles.toolbar}>
        <div className={styles.search}>
          <SearchBar
            value={query}
            onValueChange={setQuery}
            loading={board.loading || patientsFiltered.loading}
            placeholder="Buscar por nombre del paciente…"
            label="Buscar citas y pacientes"
          />
        </div>
        <div className={styles.filter}>
          <Label htmlFor="filtro-fecha">Fecha de la agenda</Label>
          <input
            id="filtro-fecha"
            className={`input-base ${styles.dateInput}`}
            type="date"
            value={agendaDate}
            onChange={(event) => setAgendaDate(event.target.value || todayISO())}
          />
        </div>
        <div className={styles.filter}>
          <Label htmlFor="filtro-estado">Estado</Label>
          <select
            id="filtro-estado"
            className={`input-base ${styles.select}`}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as AppointmentStatusFilter)}
          >
            <option value="todas">Todos los estados</option>
            <option value="pendiente">Pendientes</option>
            <option value="confirmada">Confirmadas</option>
            <option value="cancelada">Canceladas</option>
          </select>
        </div>
      </div>

      <div className={styles.content}>
        <section aria-labelledby="citas-title">
          <div className={styles.sectionHeader}>
            <h2 id="citas-title" className={styles.sectionTitle}>
              Agenda de citas
            </h2>
            <Badge tone="neutral">{board.loading ? "…" : `${board.appointments.length} citas`}</Badge>
          </div>
          <AppointmentsTable
            appointments={board.appointments}
            loading={board.loading}
            onConfirm={handleConfirm}
            onCancel={handleCancel}
          />
          <p className={styles.note}>
            Puedes confirmar o cancelar citas pendientes directamente desde la tabla; los cambios se guardan en la
            base de datos del consultorio.
          </p>
        </section>

        <section aria-label="Listado de pacientes">
          <PatientListSection
            patients={patientsFiltered.patients}
            loading={patientsFiltered.loading}
            onSelect={isDoctor ? handleSelectPatient : undefined}
          />
          {isDoctor ? (
            <p className={styles.note}>Selecciona un paciente para abrir su expediente y emitir recetas.</p>
          ) : null}
        </section>
      </div>

      <AppointmentFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        patients={patientsAll.patients}
        patientsLoading={patientsAll.loading}
        submitting={board.submitting}
        onSubmit={handleCreate}
      />
    </div>
  );
}
