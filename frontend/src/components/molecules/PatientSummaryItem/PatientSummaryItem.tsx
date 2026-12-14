import { Avatar } from "../../atoms/Avatar";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import type { Patient } from "../../../types/patient.types";
import { calcAge, formatMonthYear } from "../../../utils/format";
import styles from "./PatientSummaryItem.module.css";

export interface PatientSummaryItemProps {
  patient: Patient;
  /** Al definirse, convierte la fila en un botón seleccionable. */
  onSelect?: (patient: Patient) => void;
}

export function PatientSummaryItem({ patient, onSelect }: PatientSummaryItemProps) {
  // Prefiere la edad calculada por la API.
  const age = patient.age ?? calcAge(patient.birthdate);

  const content = (
    <>
      <Avatar name={patient.full_name} />
      <span className={styles.info}>
        <span className={styles.name}>{patient.full_name}</span>
        <span className={styles.meta}>
          {age} años · {patient.contact} · Alta {formatMonthYear(patient.opening_date)}
        </span>
      </span>
      <IconWrapper size={18} className={styles.chevron}>
        {IconPaths.chevronRight}
      </IconWrapper>
    </>
  );

  if (onSelect === undefined) {
    return (
      <li className={styles.item}>
        <div className={styles.row}>{content}</div>
      </li>
    );
  }

  return (
    <li className={styles.item}>
      <button type="button" className={styles.button} onClick={() => onSelect(patient)}>
        {content}
      </button>
    </li>
  );
}
