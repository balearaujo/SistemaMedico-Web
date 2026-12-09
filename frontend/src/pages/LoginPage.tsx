import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../components/atoms/Button";
import { IconWrapper } from "../components/atoms/IconWrapper";
import { IconPaths } from "../components/atoms/IconWrapper/icons";
import { Input } from "../components/atoms/Input";
import { AlertBanner } from "../components/molecules/AlertBanner";
import { FormField } from "../components/molecules/FormField";
import { useAuth } from "../hooks/useAuth";
import styles from "./LoginPage.module.css";

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user !== null) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (username.trim() === "" || password === "") {
      setError("Ingresa tu usuario y contraseña para continuar.");
      return;
    }

    setSubmitting(true);
    try {
      await login(username, password);
      const from = (location.state as LocationState | null)?.from ?? "/";
      navigate(from, { replace: true });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "No fue posible iniciar sesión.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="login-title">
        <header className={styles.brand}>
          <span className={styles.brandIcon}>
            <IconWrapper size={26}>{IconPaths.heartPulse}</IconWrapper>
          </span>
          <span>
            <h1 id="login-title" className={styles.brandName}>
              MediCore
            </h1>
            <p className={styles.brandTag}>Sistema médico · Panel clínico</p>
          </span>
        </header>

        <p className={styles.lead}>
          Acceso restringido al personal autorizado del consultorio (doctor y secretaria).
        </p>

        {error !== null ? (
          <AlertBanner tone="error" title="No fue posible iniciar sesión">
            {error}
          </AlertBanner>
        ) : null}

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <FormField id="login-usuario" label="Usuario" required>
            <Input
              type="text"
              value={username}
              autoComplete="username"
              autoFocus
              placeholder="p. ej. dr.martinez"
              onChange={(event) => setUsername(event.target.value)}
            />
          </FormField>
          <FormField id="login-password" label="Contraseña" required>
            <Input
              type="password"
              value={password}
              autoComplete="current-password"
              placeholder="••••••••"
              onChange={(event) => setPassword(event.target.value)}
            />
          </FormField>
          <Button
            type="submit"
            fullWidth
            loading={submitting}
            icon={<IconWrapper size={16}>{IconPaths.lock}</IconWrapper>}
          >
            Iniciar sesión
          </Button>
        </form>

        <p className={styles.note}>
          Por seguridad, la cuenta se bloquea 15 minutos después de 3 intentos fallidos.
        </p>
      </section>
    </main>
  );
}
