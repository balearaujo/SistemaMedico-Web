import { formatDateTimeLong } from "../../../utils/format";
import type { PrintablePrescription } from "../../../types/prescription.types";
import styles from "./PrescriptionDocument.module.css";

export interface PrescriptionDocumentProps {
  prescription: PrintablePrescription;
}

// Usa la instantánea guardada en la receta para imprimir los datos de quien la emitió.
export function PrescriptionDocument({ prescription }: PrescriptionDocumentProps) {
  const { snapshot, patient, items, is_controlled, id_prescription, issue_date, diagnosis } = prescription;
  const titles = snapshot.titles;

  return (
    <article className={`${styles.sheet} ${is_controlled ? styles.controlled : ""}`}>
      <header className={styles.letterhead}>
        <h2 className={styles.doctorName}>{snapshot.full_name}</h2>
        {titles.map((title) => (
          <p key={`${title.license}-${title.title}`} className={styles.titleLine}>
            {title.title} · {title.university} · Céd. Prof. {title.license}
          </p>
        ))}
        <p className={styles.contactLine}>
          {snapshot.office} — {snapshot.address}
        </p>
        <p className={styles.contactLine}>
          Tel. {snapshot.office_phone} · WhatsApp {snapshot.whatsapp} · {snapshot.email}
        </p>
      </header>

      <div className={styles.band}>
        <span className={styles.bandTitle}>{is_controlled ? "Receta controlada" : "Receta médica"}</span>
        <span className={styles.folio}>Folio RX-{String(id_prescription).padStart(6, "0")}</span>
      </div>

      <dl className={styles.meta}>
        <div className={styles.metaRow}>
          <dt className={styles.metaTerm}>Paciente</dt>
          <dd className={styles.metaValue}>
            {patient.full_name}
            {patient.age !== undefined ? ` · ${patient.age} años` : ""}
          </dd>
        </div>
        <div className={styles.metaRow}>
          <dt className={styles.metaTerm}>Fecha de emisión</dt>
          <dd className={styles.metaValue}>{formatDateTimeLong(issue_date)}</dd>
        </div>
        {diagnosis !== null && diagnosis !== "" ? (
          <div className={styles.metaRow}>
            <dt className={styles.metaTerm}>Diagnóstico</dt>
            <dd className={styles.metaValue}>{diagnosis}</dd>
          </div>
        ) : null}
      </dl>

      <p className={styles.rx} aria-hidden="true">
        ℞
      </p>

      <ol className={styles.meds}>
        {items.map((item, index) => (
          <li key={`${item.medicine.id_medication}-${index}`} className={styles.med}>
            <span className={styles.medIndex}>{index + 1}.</span>
            <div className={styles.medBody}>
              <p className={styles.medName}>
                {item.medicine.brand_name}
                {item.medicine.generic_name !== "" ? (
                  <span className={styles.medGeneric}> ({item.medicine.generic_name})</span>
                ) : null}
              </p>
              <p className={styles.medPresentation}>{item.medicine.presentation}</p>
              <p className={styles.medDose}>
                {item.dose} · Vía {item.route_administration}
              </p>
              <p className={styles.medFreq}>
                {item.dosing_frequency} · Duración: {item.duration}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {is_controlled ? (
        <p className={styles.controlledLegend}>
          Receta para medicamentos controlados. Se surte únicamente conforme a la normatividad sanitaria vigente.
        </p>
      ) : null}

      <footer className={styles.signature}>
        <span className={styles.signatureLine} aria-hidden="true" />
        <p className={styles.signatureName}>{snapshot.full_name}</p>
        {titles.length > 0 ? <p className={styles.signatureTitle}>Céd. Prof. {titles[0].license}</p> : null}
      </footer>
    </article>
  );
}
