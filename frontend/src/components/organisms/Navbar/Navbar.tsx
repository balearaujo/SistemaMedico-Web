import { NavLink, useNavigate } from "react-router-dom";
import { Avatar } from "../../atoms/Avatar";
import { Badge } from "../../atoms/Badge";
import { Button } from "../../atoms/Button";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import { useAuth } from "../../../hooks/useAuth";
import { ROLE_LABELS } from "../../../types/auth.types";
import styles from "./Navbar.module.css";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = (): void => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.inner}>
        <NavLink to="/" className={styles.brand}>
          <span className={styles.brandIcon}>
            <IconWrapper size={20}>{IconPaths.heartPulse}</IconWrapper>
          </span>
          <span className={styles.brandText}>
            <span className={styles.brandName}>MediCore</span>
            <span className={styles.brandTag}>Panel clínico</span>
          </span>
        </NavLink>

        {user !== null ? (
          <div className={styles.session}>
            <Avatar name={user.username} size="sm" />
            <div className={styles.sessionInfo}>
              <span className={styles.sessionName}>{user.username}</span>
              <Badge tone={user.role === "doctor" ? "success" : "info"}>{ROLE_LABELS[user.role]}</Badge>
            </div>
            <Button
              size="sm"
              variant="secondary"
              icon={<IconWrapper size={15}>{IconPaths.logout}</IconWrapper>}
              onClick={handleLogout}
            >
              Salir
            </Button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
