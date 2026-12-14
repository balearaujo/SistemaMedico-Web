import { useId } from "react";
import { Badge } from "../../atoms/Badge";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import { Spinner } from "../../atoms/Spinner";
import type { Patient } from "../../../types/patient.types";
import { PatientSummaryItem } from "../../molecules/PatientSummaryItem";
import styles from "./PatientListSection.module.css";

export interface PatientListSectionProps {
  title?: string;
  patients: Patient[];
  loading: boolean;
  onSelect?: (patient: Patient) => void;
}

export function PatientListSection({
  title = "Pacientes registrados",
  patients,
  loading,
  onSelect,
}: PatientListSectionProps) {
  const titleId = useId();

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <Badge tone="neutral">{loading ? "…" : `${patients.length} pacientes`}</Badge>
      </header>

      {loading && patients.length === 0 ? (
        <p className={styles.loadingRow} role="status">
          <Spinner size="sm" /> Cargando pacientes…
        </p>
      ) : patients.length === 0 ? (
        <div className={styles.emptyRow}>
          <IconWrapper size={24}>{IconPaths.users}</IconWrapper>
          <span>No encontramos pacientes con ese criterio de búsqueda.</span>
        </div>
      ) : (
        <ul className={styles.list}>
          {patients.map((patient) => (
            <PatientSummaryItem key={patient.id_patient} patient={patient} onSelect={onSelect} />
          ))}
        </ul>
      )}
    </section>
  );
}
