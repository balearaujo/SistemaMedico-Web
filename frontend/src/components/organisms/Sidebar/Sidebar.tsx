import { NavLink } from "react-router-dom";
import { Avatar } from "../../atoms/Avatar";
import { Badge } from "../../atoms/Badge";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import { useAuth } from "../../../hooks/useAuth";
import { ROLE_LABELS } from "../../../types/auth.types";
import styles from "./Sidebar.module.css";

const BASE_LINKS = [
  { to: "/", label: "Resumen del día", icon: IconPaths.home, end: true },
  { to: "/pacientes", label: "Pacientes y citas", icon: IconPaths.users, end: false },
] as const;

const DOCTOR_LINKS = [{ to: "/recetas", label: "Recetas y expediente", icon: IconPaths.pill, end: false }] as const;

export function Sidebar() {
  const { user } = useAuth();
  const links = user?.role === "doctor" ? [...BASE_LINKS, ...DOCTOR_LINKS] : [...BASE_LINKS];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    [styles.navItem, isActive ? styles.active : null].filter((entry): entry is string => entry !== null).join(" ");

  return (
    <aside className={styles.sidebar} aria-label="Panel del sistema">
      <div className={styles.brandBlock}>
        <span className={styles.brandIcon}>
          <IconWrapper size={18}>{IconPaths.stethoscope}</IconWrapper>
        </span>
        <span className={styles.brandTagline}>Gestión clínica diaria</span>
      </div>

      <nav aria-label="Navegación del panel">
        <p className={styles.sectionTitle}>Navegación</p>
        <ul className={styles.navList}>
          {links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.end} className={linkClass}>
                <IconWrapper size={18}>{link.icon}</IconWrapper>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.userCard}>
        <div className={styles.userRow}>
          <Avatar name={user?.username ?? "?"} />
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.username ?? "Sin sesión"}</span>
            <span className={styles.userRole}>{user !== null ? ROLE_LABELS[user.role] : ""}</span>
          </div>
        </div>
        <Badge tone="success" icon={<IconWrapper size={12}>{IconPaths.check}</IconWrapper>}>
          Sesión activa
        </Badge>
      </div>
    </aside>
  );
}
