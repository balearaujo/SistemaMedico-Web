import type { ReactNode } from "react";
import type { AppointmentStatus } from "../../../types/appointment.types";
import styles from "./Badge.module.css";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
}

const STATUS_TONES: Record<AppointmentStatus, BadgeTone> = {
  pendiente: "warning",
  confirmada: "success",
  cancelada: "danger",
};

export function badgeToneForStatus(status: AppointmentStatus): BadgeTone {
  return STATUS_TONES[status];
}

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
};

export function badgeLabelForStatus(status: AppointmentStatus): string {
  return STATUS_LABELS[status];
}

export function Badge({ tone = "neutral", icon, children }: BadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {icon != null ? (
        <span className={styles.icon}>{icon}</span>
      ) : (
        <span className={styles.dot} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}
