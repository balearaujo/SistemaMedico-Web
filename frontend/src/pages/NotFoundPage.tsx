import { useNavigate } from "react-router-dom";
import { Badge } from "../components/atoms/Badge";
import { Button } from "../components/atoms/Button";
import styles from "./NotFoundPage.module.css";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <section className={styles.section}>
      <Badge tone="warning">Error 404</Badge>
      <h1 className={styles.title}>No encontramos esta página</h1>
      <p className={styles.subtitle}>
        La dirección que buscas no existe o fue movida. Verifica el enlace o vuelve al portal principal.
      </p>
      <Button onClick={() => navigate("/")}>Volver al inicio</Button>
    </section>
  );
}
