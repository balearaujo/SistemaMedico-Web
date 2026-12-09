import { Avatar } from "../../atoms/Avatar";
import { Badge, badgeLabelForStatus, badgeToneForStatus } from "../../atoms/Badge";
import { Button } from "../../atoms/Button";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import type { AppointmentWithPatient } from "../../../types/appointment.types";
import { formatDateShort, relativeDayLabel } from "../../../utils/format";
import styles from "./AppointmentCard.module.css";

export interface AppointmentCardProps {
  appointment: AppointmentWithPatient;
  onConfirm?: (appointment: AppointmentWithPatient) => void;
  onCancel?: (appointment: AppointmentWithPatient) => void;
  /** Oculta las acciones de confirmación y cancelación. */
  readOnly?: boolean;
}

export function AppointmentCard({ appointment, onConfirm, onCancel, readOnly = false }: AppointmentCardProps) {
  const { patient, status_app } = appointment;
  const relativeDay = relativeDayLabel(appointment.date_app);
  const canConfirm = !readOnly && onConfirm !== undefined && status_app === "pendiente";
  const canCancel = !readOnly && onCancel !== undefined && (status_app === "pendiente" || status_app === "confirmada");

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        <Avatar name={patient.full_name} />
        <div className={styles.headerInfo}>
          <span className={styles.patientName}>{patient.full_name}</span>
          <span className={styles.patientMeta}>{relativeDay ?? formatDateShort(appointment.date_app)}</span>
        </div>
        <Badge tone={badgeToneForStatus(status_app)}>{badgeLabelForStatus(status_app)}</Badge>
      </header>
      <dl className={styles.meta}>
        <div className={styles.metaRow}>
          <dt className={styles.metaTerm}>
            <IconWrapper size={16} className={styles.metaIcon}>
              {IconPaths.calendar}
            </IconWrapper>
            <span className="visually-hidden">Fecha</span>
          </dt>
          <dd className={styles.metaValue}>{formatDateShort(appointment.date_app)}</dd>
        </div>
        <div className={styles.metaRow}>
          <dt className={styles.metaTerm}>
            <IconWrapper size={16} className={styles.metaIcon}>
              {IconPaths.clock}
            </IconWrapper>
            <span className="visually-hidden">Hora</span>
          </dt>
          <dd className={styles.metaValue}>{appointment.hour_app} h</dd>
        </div>
        <div className={styles.metaRow}>
          <dt className={styles.metaTerm}>
            <IconWrapper size={16} className={styles.metaIcon}>
              {IconPaths.phone}
            </IconWrapper>
            <span className="visually-hidden">Contacto</span>
          </dt>
          <dd className={styles.metaValue}>{appointment.confirm_contact}</dd>
        </div>
      </dl>
      {canConfirm || canCancel ? (
        <footer className={styles.footer}>
          {canConfirm ? (
            <Button
              size="sm"
              variant="secondary"
              icon={<IconWrapper size={15}>{IconPaths.check}</IconWrapper>}
              onClick={() => onConfirm?.(appointment)}
            >
              Confirmar
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              size="sm"
              variant="ghost"
              icon={<IconWrapper size={15}>{IconPaths.x}</IconWrapper>}
              onClick={() => onCancel?.(appointment)}
            >
              Cancelar
            </Button>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}
