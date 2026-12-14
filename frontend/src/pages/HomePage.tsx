import { Link, useNavigate } from "react-router-dom";
import { Avatar } from "../components/atoms/Avatar";
import { Badge, badgeLabelForStatus, badgeToneForStatus } from "../components/atoms/Badge";
import { Button } from "../components/atoms/Button";
import { IconWrapper } from "../components/atoms/IconWrapper";
import { IconPaths } from "../components/atoms/IconWrapper/icons";
import { Spinner } from "../components/atoms/Spinner";
import { AlertBanner } from "../components/molecules/AlertBanner";
import { AppointmentCard } from "../components/molecules/AppointmentCard";
import { StatCard } from "../components/molecules/StatCard";
import { useAppointments } from "../hooks/useAppointments";
import { useAuth } from "../hooks/useAuth";
import { usePatients } from "../hooks/usePatients";
import { ROLE_LABELS } from "../types/auth.types";
import { formatDateShort, todayISO } from "../utils/format";
import styles from "./HomePage.module.css";

const SERVICES = [
  {
    title: "Agenda de citas",
    description: "Consulta la agenda por fecha, confirma o cancela citas y registra nuevas.",
    icon: IconPaths.calendar,
    to: "/pacientes",
    doctorOnly: false,
  },
  {
    title: "Recetas médicas",
    description: "Emisión de recetas con separación automática de controlados e impresión en A4.",
    icon: IconPaths.pill,
    to: "/recetas",
    doctorOnly: true,
  },
  {
    title: "Expediente de pacientes",
    description: "Precarga del expediente subsecuente con diagnóstico y medicamentos previos.",
    icon: IconPaths.clipboard,
    to: "/recetas",
    doctorOnly: true,
  },
  {
    title: "Exportación clínica",
    description: "Exportación del expediente de la consulta a Excel (.xlsx), solo para el doctor.",
    icon: IconPaths.fileText,
    to: "/recetas",
    doctorOnly: true,
  },
] as const;

export function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const today = todayISO();
  const board = useAppointments(today);
  const { patients, loading: patientsLoading } = usePatients("");
  const isDoctor = user?.role === "doctor";

  const agenda = board.all;
  const nextAppointment = agenda.find((appointment) => appointment.status_app !== "cancelada");
  const pendingCount = agenda.filter((appointment) => appointment.status_app === "pendiente").length;
  const confirmedCount = agenda.filter((appointment) => appointment.status_app === "confirmada").length;
  const statsLoading = board.loading || patientsLoading;

  return (
    <div className={styles.page}>
      {board.error !== null ? (
        <AlertBanner tone="error" title="No fue posible cargar la agenda">
          {board.error}{" "}
          <Button variant="secondary" size="sm" onClick={() => void board.refetch()}>
            Reintentar
          </Button>
        </AlertBanner>
      ) : null}

      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroText}>
          <Badge tone="success" icon={<IconWrapper size={12}>{IconPaths.checkCircle}</IconWrapper>}>
            Sesión iniciada · {user !== null ? ROLE_LABELS[user.role] : "—"}
          </Badge>
          <h1 id="hero-title" className={styles.heroTitle}>
            Resumen del día
          </h1>
          <p className={styles.heroLead}>
            Operación del consultorio para {formatDateShort(today)}: agenda de citas, pendientes por confirmar y
            acceso directo a los módulos clínicos.
          </p>
          <p className={styles.doctorLine}>
            Usuario: {user?.username ?? "—"} · {user !== null ? ROLE_LABELS[user.role] : ""}
          </p>
          <div className={styles.ctaRow}>
            <Button
              size="lg"
              icon={<IconWrapper size={18}>{IconPaths.calendar}</IconWrapper>}
              onClick={() => navigate("/pacientes?nueva=1")}
            >
              Agendar cita
            </Button>
            {isDoctor ? (
              <Button
                size="lg"
                variant="secondary"
                icon={<IconWrapper size={18}>{IconPaths.pill}</IconWrapper>}
                onClick={() => navigate("/recetas")}
              >
                Emitir receta
              </Button>
            ) : (
              <Button size="lg" variant="secondary" onClick={() => navigate("/pacientes")}>
                Ir a la agenda
              </Button>
            )}
          </div>
        </div>

        <aside className={styles.heroCard} aria-label="Resumen de la agenda de hoy">
          <div className={styles.heroCardHeader}>
            <h2 className={styles.heroCardTitle}>Agenda de hoy</h2>
            <Badge tone="neutral">{formatDateShort(today)}</Badge>
          </div>
          {board.loading ? (
            <div className={styles.heroLoading} role="status">
              <Spinner />
            </div>
          ) : nextAppointment !== undefined ? (
            <>
              <div className={styles.nextAppointment}>
                <Avatar name={nextAppointment.patient.full_name} size="lg" />
                <div className={styles.nextInfo}>
                  <span className={styles.nextName}>{nextAppointment.patient.full_name}</span>
                  <span className={styles.nextTime}>
                    <IconWrapper size={14}>{IconPaths.clock}</IconWrapper>
                    {nextAppointment.hour_app} h
                  </span>
                </div>
                <Badge tone={badgeToneForStatus(nextAppointment.status_app)}>
                  {badgeLabelForStatus(nextAppointment.status_app)}
                </Badge>
              </div>
              {agenda.length > 1 ? (
                <ul className={styles.todayList}>
                  {agenda.slice(1).map((appointment) => (
                    <li key={appointment.id_med_app} className={styles.todayItem}>
                      <span className={styles.todayHour}>{appointment.hour_app}</span>
                      <span className={styles.todayName}>{appointment.patient.full_name}</span>
                      <Badge tone={badgeToneForStatus(appointment.status_app)}>
                        {badgeLabelForStatus(appointment.status_app)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <p className={styles.emptyDay}>No hay citas programadas por ahora. ¡Buen momento para agendar!</p>
          )}
          <Button variant="secondary" size="sm" fullWidth onClick={() => navigate("/pacientes")}>
            Ver agenda completa
          </Button>
        </aside>
      </section>

      <section className={styles.stats} aria-label="Estado general del día">
        <StatCard
          label="Citas de hoy"
          value={agenda.length}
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
          label="Confirmadas de hoy"
          value={confirmedCount}
          icon={<IconWrapper>{IconPaths.checkCircle}</IconWrapper>}
          tone="success"
          loading={statsLoading}
        />
        <StatCard
          label="Pacientes registrados"
          value={patients.length}
          icon={<IconWrapper>{IconPaths.users}</IconWrapper>}
          tone="info"
          loading={statsLoading}
        />
      </section>

      <section className={styles.services} aria-labelledby="servicios-title">
        <div className={styles.sectionHeading}>
          <h2 id="servicios-title" className={styles.sectionTitle}>
            Módulos del sistema
          </h2>
          <p className={styles.sectionLead}>Operación diaria de la consulta, según el rol con el que iniciaste sesión.</p>
        </div>
        <div className={styles.servicesGrid}>
          {SERVICES.map((service) => {
            const available = !service.doctorOnly || isDoctor;
            return (
              <article key={service.title} className={styles.serviceCard}>
                <span className={styles.serviceIcon}>
                  <IconWrapper size={20}>{service.icon}</IconWrapper>
                </span>
                <h3 className={styles.serviceTitle}>{service.title}</h3>
                <p className={styles.serviceText}>{service.description}</p>
                <div className={styles.serviceFooter}>
                  {available ? (
                    <Link className={styles.link} to={service.to}>
                      Abrir módulo →
                    </Link>
                  ) : (
                    <Badge tone="neutral">Solo rol doctor</Badge>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.upcoming} aria-labelledby="agenda-dia-title">
        <div className={styles.sectionHeader}>
          <h2 id="agenda-dia-title" className={styles.sectionTitle}>
            Citas del día
          </h2>
          <Link className={styles.link} to="/pacientes">
            Ver agenda completa →
          </Link>
        </div>
        {board.loading ? (
          <div className={styles.upcomingLoading} role="status">
            <Spinner />
          </div>
        ) : agenda.length === 0 ? (
          <p className={styles.empty}>No hay citas registradas para hoy. Agenda la primera desde el panel.</p>
        ) : (
          <ul className={styles.upcomingList}>
            {agenda.map((appointment) => (
              <li key={appointment.id_med_app}>
                <AppointmentCard appointment={appointment} readOnly />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
