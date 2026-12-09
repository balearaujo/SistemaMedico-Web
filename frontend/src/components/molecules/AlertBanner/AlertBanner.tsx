import type { ReactNode } from "react";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import styles from "./AlertBanner.module.css";

export type AlertTone = "info" | "success" | "warning" | "error";

export interface AlertBannerProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
}

const TONE_ICONS: Record<AlertTone, ReactNode> = {
  info: <IconWrapper size={18}>{IconPaths.info}</IconWrapper>,
  success: <IconWrapper size={18}>{IconPaths.checkCircle}</IconWrapper>,
  warning: <IconWrapper size={18}>{IconPaths.alertTriangle}</IconWrapper>,
  error: <IconWrapper size={18}>{IconPaths.xCircle}</IconWrapper>,
};

// Los errores se anuncian inmediatamente; los demás avisos usan una región de estado.
export function AlertBanner({ tone = "info", title, children, onDismiss }: AlertBannerProps) {
  return (
    <div className={`${styles.banner} ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
      <span className={styles.iconBox}>{TONE_ICONS[tone]}</span>
      <div className={styles.content}>
        {title !== undefined ? <strong className={styles.title}>{title}</strong> : null}
        <div className={styles.message}>{children}</div>
      </div>
      {onDismiss !== undefined ? (
        <button type="button" className={styles.dismiss} aria-label="Descartar aviso" onClick={onDismiss}>
          <IconWrapper size={14}>{IconPaths.x}</IconWrapper>
        </button>
      ) : null}
    </div>
  );
}
