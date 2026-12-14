import { Link } from "react-router-dom";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import { useAuth } from "../../../hooks/useAuth";
import { CLINIC } from "../../../config/clinic";
import styles from "./Footer.module.css";

export interface FooterProps {
  brandName?: string;
}

export function Footer({ brandName = "MediCore" }: FooterProps) {
  const { user } = useAuth();

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div>
          <span className={styles.brandTitle}>
            <span className={styles.brandIcon}>
              <IconWrapper size={18}>{IconPaths.heartPulse}</IconWrapper>
            </span>
            {brandName}
          </span>
          <p className={styles.brandText}>
            Sistema web para la gestión de pacientes, citas y recetas médicas del consultorio.
          </p>
        </div>

        <nav aria-label="Módulos del sistema">
          <h3 className={styles.columnTitle}>Panel</h3>
          <ul className={styles.list}>
            <li>
              <Link className={styles.listLink} to="/">
                Resumen del día
              </Link>
            </li>
            <li>
              <Link className={styles.listLink} to="/pacientes">
                Pacientes y citas
              </Link>
            </li>
            {user?.role === "doctor" ? (
              <li>
                <Link className={styles.listLink} to="/recetas">
                  Recetas y expediente
                </Link>
              </li>
            ) : null}
          </ul>
        </nav>

        <div>
          <h3 className={styles.columnTitle}>Consultorio</h3>
          <ul className={styles.list}>
            <li className={styles.contactRow}>
              <IconWrapper size={15}>{IconPaths.mapPin}</IconWrapper>
              <span>
                {CLINIC.office} · {CLINIC.address}
              </span>
            </li>
            <li className={styles.contactRow}>
              <IconWrapper size={15}>{IconPaths.phone}</IconWrapper>
              <span>
                Tel. {CLINIC.officePhone} · WhatsApp {CLINIC.whatsapp}
              </span>
            </li>
            <li className={styles.contactRow}>
              <IconWrapper size={15}>{IconPaths.mail}</IconWrapper>
              <span>{CLINIC.email}</span>
            </li>
          </ul>
        </div>
      </div>
      <div className={styles.legal}>
        <p>© {new Date().getFullYear()} {brandName} · Panel de gestión clínica conectado a la API del consultorio.</p>
      </div>
    </footer>
  );
}
