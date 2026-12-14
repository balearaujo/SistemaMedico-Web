import type { ReactNode } from "react";
import { Spinner } from "../../atoms/Spinner";
import styles from "./StatCard.module.css";

export type StatCardTone = "primary" | "success" | "warning" | "danger" | "info";

export interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  tone?: StatCardTone;
  hint?: string;
  loading?: boolean;
}

export function StatCard({ label, value, icon, tone = "primary", hint, loading = false }: StatCardProps) {
  return (
    <article className={styles.card}>
      <span className={`${styles.iconBox} ${styles[tone]}`}>{icon}</span>
      <div className={styles.infoBox}>
        {loading ? (
          <span className={styles.loading} role="status">
            <Spinner size="sm" />
          </span>
        ) : (
          <span className={styles.value}>{value}</span>
        )}
        <span className={styles.labelText}>{label}</span>
        {hint !== undefined ? <span className={styles.hint}>{hint}</span> : null}
      </div>
    </article>
  );
}
