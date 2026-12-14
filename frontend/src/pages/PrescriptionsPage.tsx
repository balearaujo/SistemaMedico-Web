import { useCallback, useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { Avatar } from "../components/atoms/Avatar";
import { Badge } from "../components/atoms/Badge";
import { Button } from "../components/atoms/Button";
import { IconWrapper } from "../components/atoms/IconWrapper";
import { IconPaths } from "../components/atoms/IconWrapper/icons";
import { Spinner } from "../components/atoms/Spinner";
import { AlertBanner } from "../components/molecules/AlertBanner";
import { FormField } from "../components/molecules/FormField";
import { Modal } from "../components/molecules/Modal";
import { SearchBar } from "../components/molecules/SearchBar";
import { PrescriptionDocument } from "../components/organisms/PrescriptionDocument";
import { useAuth } from "../hooks/useAuth";
import { useMedicines } from "../hooks/useMedicines";
import { usePatients } from "../hooks/usePatients";
import { prescriptionService } from "../services/prescription.service";
import type { Patient } from "../types/patient.types";
import type {
  ConsultationHistoryEntry,
  CreatePrescriptionDto,
  PatientRecordSummary,
  PrintablePrescription,
  RouteAdministration,
} from "../types/prescription.types";
import { formatDateShort } from "../utils/format";
import styles from "./PrescriptionsPage.module.css";

interface FeedbackState {
  tone: "success" | "error";
  message: string;
}

interface VitalsState {
  blood_pressure: string;
  pulse: string;
  body_temperature: string;
  body_weight: string;
  body_height: string;
}

interface MedicationDraft {
  id_medication: string;
  dose: string;
  route: RouteAdministration;
  frequency: string;
  duration: string;
}

const ROUTE_OPTIONS: RouteAdministration[] = [
  "Oral",
  "Intramuscular",
  "Intravenosa",
  "Tópica",
  "Sublingual",
  "Oftálmica",
  "Nasal",
  "Rectal",
  "Inhalatoria",
];

const emptyDraft = (): MedicationDraft => ({
  id_medication: "",
  dose: "",
  route: "Oral",
  frequency: "",
  duration: "",
});

const emptyVitals = (): VitalsState => ({
  blood_pressure: "",
  pulse: "",
  body_temperature: "",
  body_weight: "",
  body_height: "",
});

export function PrescriptionsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState("");
  const { patients, loading: patientsLoading, error: patientsError } = usePatients(query);
  const [selected, setSelected] = useState<Patient | null>(null);

  const [record, setRecord] = useState<PatientRecordSummary | null>(null);
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);

  const [history, setHistory] = useState<ConsultationHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [diagnosis, setDiagnosis] = useState("");
  const [vitals, setVitals] = useState<VitalsState>(emptyVitals);
  const [items, setItems] = useState<MedicationDraft[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const { medicines, loading: medicinesLoading, error: medicinesError } = useMedicines();

  const [printable, setPrintable] = useState<PrintablePrescription[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [reprintingId, setReprintingId] = useState<number | null>(null);
  const [exportingId, setExportingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const canExportExcel = user?.role === "doctor";

  useEffect(() => {
    if (feedback === null || feedback.tone !== "success") return;
    const timer = window.setTimeout(() => setFeedback(null), 7000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const reloadClinicalData = useCallback(async (patientId: number): Promise<PatientRecordSummary | null> => {
    let summary: PatientRecordSummary | null = null;
    setRecordLoading(true);
    setHistoryLoading(true);
    try {
      summary = await prescriptionService.getLastForPatient(patientId);
      setRecord(summary);
      setRecordError(null);
    } catch (error) {
      setRecordError(error instanceof Error ? error.message : "No fue posible cargar el expediente.");
    } finally {
      setRecordLoading(false);
    }
    try {
      setHistory(await prescriptionService.getHistory(patientId));
      setHistoryError(null);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "No fue posible cargar el historial.");
    } finally {
      setHistoryLoading(false);
    }
    return summary;
  }, []);

  const selectPatient = useCallback(
    async (patient: Patient): Promise<void> => {
      setSelected(patient);
      setPrintable([]);
      setPreviewOpen(false);
      setFeedback(null);
      setItems([]);
      setVitals(emptyVitals());
      const summary = await reloadClinicalData(patient.id_patient);
      setDiagnosis(summary?.diagnosis ?? "");
    },
    [reloadClinicalData],
  );

  // Selecciona el paciente indicado en `?paciente=`.
  const preselectId = searchParams.get("paciente");
  useEffect(() => {
    if (preselectId === null || selected !== null || patients.length === 0) return;
    const patient = patients.find((candidate) => candidate.id_patient === Number(preselectId));
    if (patient !== undefined) {
      void selectPatient(patient);
    }
  }, [preselectId, patients, selected, selectPatient]);

  const handleAddItem = (): void => {
    setItems((prev) => [...prev, emptyDraft()]);
  };

  const removeItem = (index: number): void => {
    setItems((prev) => prev.filter((_, position) => position !== index));
  };

  const updateItem = <K extends keyof MedicationDraft>(index: number, field: K, value: MedicationDraft[K]): void => {
    setItems((prev) =>
      prev.map((item, position) => {
        if (position !== index) return item;
        const next: MedicationDraft = { ...item };
        next[field] = value;
        return next;
      }),
    );
  };

  const handleVitalChange =
    (field: keyof VitalsState) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      setVitals((prev) => ({ ...prev, [field]: event.target.value }));
    };

  const handlePrint = (): void => {
    window.print();
  };

  const handleReprint = async (prescriptionId: number): Promise<void> => {
    setReprintingId(prescriptionId);
    try {
      const prescription = await prescriptionService.getById(prescriptionId, {
        reprint: true,
        idUser: user?.id_user,
      });
      setPrintable([prescription]);
      setPreviewOpen(true);
    } catch (error) {
      setFeedback({
        tone: "error",
        message: error instanceof Error ? error.message : "No fue posible recuperar la receta.",
      });
    } finally {
      setReprintingId(null);
    }
  };

  const handleExportExcel = async (consultationId: number): Promise<void> => {
    if (!canExportExcel) return;
    setExportingId(consultationId);
    try {
      const filename = await prescriptionService.exportConsultationExcel(consultationId);
      setFeedback({ tone: "success", message: `Expediente exportado a Excel: ${filename}.` });
    } catch (error) {
      setFeedback({
        tone: "error",
        message: error instanceof Error ? error.message : "No fue posible exportar el expediente.",
      });
    } finally {
      setExportingId(null);
    }
  };

  const handleSubmitPrescription = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (selected === null || submitting) return;
    setFeedback(null);

    const trimmedDiagnosis = diagnosis.trim();
    if (trimmedDiagnosis === "") {
      setFeedback({ tone: "error", message: "Ingresa el diagnóstico de la consulta." });
      return;
    }
    const chosenItems = items.filter((item) => item.id_medication !== "");
    if (chosenItems.length === 0) {
      setFeedback({ tone: "error", message: "Agrega al menos un medicamento a la receta." });
      return;
    }
    const incomplete = chosenItems.some(
      (item) => item.dose.trim() === "" || item.frequency.trim() === "" || item.duration.trim() === "",
    );
    if (incomplete) {
      setFeedback({ tone: "error", message: "Completa dosis, frecuencia y duración de cada medicamento." });
      return;
    }

    const dto: CreatePrescriptionDto = {
      id_patient: selected.id_patient,
      diagnosis: trimmedDiagnosis,
      blood_pressure: vitals.blood_pressure.trim() === "" ? undefined : vitals.blood_pressure.trim(),
      pulse: vitals.pulse.trim() === "" ? undefined : Number(vitals.pulse),
      body_temperature: vitals.body_temperature.trim() === "" ? undefined : Number(vitals.body_temperature),
      body_weight: vitals.body_weight.trim() === "" ? undefined : Number(vitals.body_weight),
      body_height: vitals.body_height.trim() === "" ? undefined : Number(vitals.body_height),
      items: chosenItems.map((item) => ({
        id_medication: Number(item.id_medication),
        dose: item.dose.trim(),
        route_administration: item.route,
        dosing_frequency: item.frequency.trim(),
        duration: item.duration.trim(),
      })),
    };

    setSubmitting(true);
    try {
      const result = await prescriptionService.create(dto);
      const medicineById = new Map(medicines.map((medicine) => [medicine.id_medication, medicine]));
      const generated: PrintablePrescription[] = result.prescriptions.map((prescription) => ({
        id_prescription: prescription.id_prescription,
        is_controlled: prescription.is_controlled,
        issue_date: prescription.issue_date,
        diagnosis: trimmedDiagnosis,
        patient: { full_name: selected.full_name, age: selected.age },
        snapshot: prescription.snapshot,
        items: prescription.details.map((detail) => ({
          medicine:
            medicineById.get(detail.id_medication) ?? {
              id_medication: detail.id_medication,
              brand_name: `Medicamento #${detail.id_medication}`,
              generic_name: "",
              presentation: "",
              is_controlled: false,
            },
          dose: detail.dose,
          route_administration: detail.route_administration,
          dosing_frequency: detail.dosing_frequency,
          duration: detail.duration,
        })),
        consultationId: result.consultationId,
      }));
      setPrintable(generated);
      setPreviewOpen(true);
      setFeedback({
        tone: "success",
        message: `Receta emitida: se generaron ${result.total} receta(s) para ${selected.full_name}.`,
      });
      await reloadClinicalData(selected.id_patient);
    } catch (error) {
      setFeedback({
        tone: "error",
        message: error instanceof Error ? error.message : "No fue posible emitir la receta.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Módulo clínico · Solo doctor</p>
          <h1 className={styles.title}>Recetas y expediente</h1>
          <p className={styles.subtitle}>
            Consulta el expediente del paciente, reimprime recetas anteriores, exporta el expediente a Excel y emite
            recetas nuevas con impresión en A4.
          </p>
        </div>
      </header>

      {feedback !== null ? (
        <AlertBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </AlertBanner>
      ) : null}

      <div className={styles.content}>
        <div className={styles.mainColumn}>
          {selected === null ? (
            <div className={styles.emptyState}>
              <IconWrapper size={30}>{IconPaths.clipboard}</IconWrapper>
              <h2 className={styles.emptyTitle}>Selecciona un paciente</h2>
              <p className={styles.emptyText}>
                Busca al paciente en el panel derecho para ver su expediente, su historial de recetas y emitir una
                receta nueva.
              </p>
            </div>
          ) : (
            <>
              <section aria-labelledby="expediente-title" className={styles.panel}>
                <header className={styles.panelHeader}>
                  <div className={styles.patientIdentity}>
                    <Avatar name={selected.full_name} size="lg" />
                    <div>
                      <h2 id="expediente-title" className={styles.panelTitle}>
                        {selected.full_name}
                      </h2>
                      <p className={styles.panelMeta}>
                        {selected.age !== undefined ? `${selected.age} años · ` : ""}
                        {selected.contact}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelected(null);
                      setRecord(null);
                      setHistory([]);
                      setPrintable([]);
                      setPreviewOpen(false);
                    }}
                  >
                    Cambiar paciente
                  </Button>
                </header>

                {recordLoading ? (
                  <p className={styles.loadingRow} role="status">
                    <Spinner size="sm" /> Cargando expediente…
                  </p>
                ) : recordError !== null ? (
                  <AlertBanner tone="error" title="No fue posible cargar el expediente">
                    {recordError}
                  </AlertBanner>
                ) : record !== null && record.is_subsequent ? (
                  <div className={styles.recordBox}>
                    <div className={styles.recordHead}>
                      <Badge tone="info">Paciente subsecuente</Badge>
                      <span className={styles.recordDate}>
                        Última consulta:{" "}
                        {record.last_consultation_date !== undefined
                          ? formatDateShort(record.last_consultation_date)
                          : "—"}
                      </span>
                    </div>
                    {record.diagnosis !== null ? (
                      <p className={styles.recordDiagnosis}>
                        <strong>Diagnóstico previo:</strong> {record.diagnosis}
                      </p>
                    ) : null}
                    {record.medications.length > 0 ? (
                      <table className={styles.medsTable}>
                        <caption className="visually-hidden">Medicamentos de la última consulta</caption>
                        <thead>
                          <tr>
                            <th scope="col">Medicamento</th>
                            <th scope="col">Dosis</th>
                            <th scope="col">Vía</th>
                            <th scope="col">Frecuencia</th>
                            <th scope="col">Duración</th>
                          </tr>
                        </thead>
                        <tbody>
                          {record.medications.map((medication) => (
                            <tr key={`${medication.id_medication}-${medication.dose}`}>
                              <td>
                                {medication.brand_name}{" "}
                                <span className={styles.muted}>({medication.generic_name})</span>{" "}
                                {medication.is_controlled ? <Badge tone="danger">Controlado</Badge> : null}
                              </td>
                              <td>{medication.dose}</td>
                              <td>{medication.route_administration}</td>
                              <td>{medication.dosing_frequency}</td>
                              <td>{medication.duration}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : null}
                  </div>
                ) : (
                  <AlertBanner tone="info" title="Paciente de primera vez">
                    No hay consultas previas registradas; el expediente iniciará con esta consulta.
                  </AlertBanner>
                )}
              </section>

              <section aria-labelledby="historial-title" className={styles.panel}>
                <header className={styles.panelHeader}>
                  <h2 id="historial-title" className={styles.panelTitle}>
                    Historial de consultas
                  </h2>
                  <Badge tone="neutral">{history.length} consultas</Badge>
                </header>

                {historyLoading ? (
                  <p className={styles.loadingRow} role="status">
                    <Spinner size="sm" /> Cargando historial…
                  </p>
                ) : historyError !== null ? (
                  <AlertBanner tone="error" title="No fue posible cargar el historial">
                    {historyError}
                  </AlertBanner>
                ) : history.length === 0 ? (
                  <p className={styles.emptyText}>Sin consultas registradas todavía.</p>
                ) : (
                  <ul className={styles.historyList}>
                    {history.map((consultation) => (
                      <li key={consultation.id_consultation} className={styles.historyItem}>
                        <div className={styles.historyInfo}>
                          <span className={styles.historyDate}>
                            {formatDateShort(consultation.consultation_date)}
                          </span>
                          <span className={styles.historyDiagnosis}>{consultation.diagnosis}</span>
                          <span className={styles.historyPrescriptions}>
                            {consultation.prescriptions.map((prescription) => (
                              <Badge
                                key={prescription.id_prescription}
                                tone={prescription.is_controlled ? "danger" : "success"}
                              >
                                {prescription.is_controlled
                                  ? `Controlada #${prescription.id_prescription}`
                                  : `General #${prescription.id_prescription}`}
                              </Badge>
                            ))}
                          </span>
                        </div>
                        <div className={styles.historyActions}>
                          {consultation.prescriptions.map((prescription) => (
                            <Button
                              key={prescription.id_prescription}
                              size="sm"
                              variant="secondary"
                              loading={reprintingId === prescription.id_prescription}
                              icon={<IconWrapper size={15}>{IconPaths.printer}</IconWrapper>}
                              onClick={() => void handleReprint(prescription.id_prescription)}
                            >
                              Receta #{prescription.id_prescription}
                            </Button>
                          ))}
                          {canExportExcel ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              loading={exportingId === consultation.id_consultation}
                              icon={<IconWrapper size={15}>{IconPaths.download}</IconWrapper>}
                              onClick={() => void handleExportExcel(consultation.id_consultation)}
                            >
                              Excel
                            </Button>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section aria-labelledby="receta-title" className={styles.panel}>
                <header className={styles.panelHeader}>
                  <h2 id="receta-title" className={styles.panelTitle}>
                    Emitir nueva receta
                  </h2>
                </header>
                <form className={styles.rxForm} onSubmit={handleSubmitPrescription} noValidate>
                  <FormField
                    id="rx-diagnostico"
                    label="Diagnóstico"
                    required
                    hint="Precargado del expediente subsecuente; puedes ajustarlo."
                  >
                    <textarea
                      className={`input-base ${styles.textarea}`}
                      rows={2}
                      value={diagnosis}
                      onChange={(event) => setDiagnosis(event.target.value)}
                    />
                  </FormField>

                  <div className={styles.vitalsGrid}>
                    <FormField id="rx-presion" label="Presión arterial">
                      <input
                        className="input-base"
                        type="text"
                        placeholder="120/80"
                        maxLength={20}
                        value={vitals.blood_pressure}
                        onChange={handleVitalChange("blood_pressure")}
                      />
                    </FormField>
                    <FormField id="rx-pulso" label="Pulso (lpm)">
                      <input
                        className="input-base"
                        type="number"
                        min={0}
                        max={300}
                        placeholder="72"
                        value={vitals.pulse}
                        onChange={handleVitalChange("pulse")}
                      />
                    </FormField>
                    <FormField id="rx-temperatura" label="Temperatura (°C)">
                      <input
                        className="input-base"
                        type="number"
                        step="0.1"
                        min={30}
                        max={45}
                        placeholder="36.5"
                        value={vitals.body_temperature}
                        onChange={handleVitalChange("body_temperature")}
                      />
                    </FormField>
                    <FormField id="rx-peso" label="Peso (kg)">
                      <input
                        className="input-base"
                        type="number"
                        step="0.1"
                        min={0}
                        max={500}
                        placeholder="78.5"
                        value={vitals.body_weight}
                        onChange={handleVitalChange("body_weight")}
                      />
                    </FormField>
                    <FormField id="rx-talla" label="Talla (m)">
                      <input
                        className="input-base"
                        type="number"
                        step="0.01"
                        min={0}
                        max={2.5}
                        placeholder="1.75"
                        value={vitals.body_height}
                        onChange={handleVitalChange("body_height")}
                      />
                    </FormField>
                  </div>

                  <div className={styles.itemsHeader}>
                    <h3 className={styles.itemsTitle}>Medicamentos de la receta</h3>
                    <Button
                      size="sm"
                      variant="secondary"
                      type="button"
                      icon={<IconWrapper size={15}>{IconPaths.plus}</IconWrapper>}
                      onClick={handleAddItem}
                    >
                      Agregar medicamento
                    </Button>
                  </div>

                  {medicinesLoading ? (
                    <p className={styles.loadingRow} role="status">
                      <Spinner size="sm" /> Cargando catálogo de medicamentos…
                    </p>
                  ) : medicinesError !== null ? (
                    <AlertBanner tone="error" title="No fue posible cargar el catálogo">
                      {medicinesError}
                    </AlertBanner>
                  ) : items.length === 0 ? (
                    <p className={styles.emptyText}>Agrega los medicamentos que llevará la receta.</p>
                  ) : (
                    <ul className={styles.itemList}>
                      {items.map((item, index) => (
                        <li key={index} className={styles.itemCard}>
                          <div className={styles.itemRow}>
                            <span className={styles.itemIndex}>{index + 1}</span>
                            <select
                              className={`input-base ${styles.itemMedicine}`}
                              value={item.id_medication}
                              onChange={(event) => updateItem(index, "id_medication", event.target.value)}
                              aria-label={`Medicamento ${index + 1}`}
                            >
                              <option value="">Selecciona un medicamento…</option>
                              {medicines.map((medicine) => (
                                <option key={medicine.id_medication} value={medicine.id_medication}>
                                  {medicine.brand_name} — {medicine.generic_name} · {medicine.presentation}
                                  {medicine.is_controlled ? " (Controlado)" : ""}
                                </option>
                              ))}
                            </select>
                            <Button
                              size="sm"
                              variant="ghost"
                              type="button"
                              aria-label={`Quitar medicamento ${index + 1}`}
                              icon={<IconWrapper size={15}>{IconPaths.trash}</IconWrapper>}
                              onClick={() => removeItem(index)}
                            />
                          </div>
                          <div className={styles.itemRow}>
                            <input
                              className={`input-base ${styles.itemField}`}
                              type="text"
                              placeholder="Dosis (p. ej. 1 tableta de 500 mg)"
                              value={item.dose}
                              onChange={(event) => updateItem(index, "dose", event.target.value)}
                              aria-label={`Dosis del medicamento ${index + 1}`}
                            />
                            <select
                              className={`input-base ${styles.itemField}`}
                              value={item.route}
                              onChange={(event) =>
                                updateItem(index, "route", event.target.value as RouteAdministration)
                              }
                              aria-label={`Vía de administración del medicamento ${index + 1}`}
                            >
                              {ROUTE_OPTIONS.map((route) => (
                                <option key={route} value={route}>
                                  {route}
                                </option>
                              ))}
                            </select>
                            <input
                              className={`input-base ${styles.itemField}`}
                              type="text"
                              placeholder="Frecuencia (p. ej. Cada 8 horas)"
                              value={item.frequency}
                              onChange={(event) => updateItem(index, "frequency", event.target.value)}
                              aria-label={`Frecuencia del medicamento ${index + 1}`}
                            />
                            <input
                              className={`input-base ${styles.itemField}`}
                              type="text"
                              placeholder="Duración (p. ej. 7 días)"
                              value={item.duration}
                              onChange={(event) => updateItem(index, "duration", event.target.value)}
                              aria-label={`Duración del medicamento ${index + 1}`}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className={styles.note}>
                    Los medicamentos controlados se emiten automáticamente en recetas separadas (una por
                    medicamento, RF-13).
                  </p>
                  <div className={styles.formFooter}>
                    <Button type="submit" loading={submitting} icon={<IconWrapper size={16}>{IconPaths.pill}</IconWrapper>}>
                      Emitir receta
                    </Button>
                  </div>
                </form>
              </section>
            </>
          )}
        </div>

        <aside className={styles.patientsColumn} aria-label="Búsqueda de pacientes">
          <div className={styles.searchBox}>
            <SearchBar
              value={query}
              onValueChange={setQuery}
              loading={patientsLoading}
              placeholder="Buscar paciente por nombre…"
              label="Buscar paciente"
            />
          </div>
          {patientsError !== null ? <AlertBanner tone="error">{patientsError}</AlertBanner> : null}
          <ul className={styles.patientList}>
            {patientsLoading && patients.length === 0 ? (
              <li className={styles.loadingRow} role="status">
                <Spinner size="sm" /> Cargando pacientes…
              </li>
            ) : patients.length === 0 ? (
              <li className={styles.emptyText}>No encontramos pacientes con ese criterio.</li>
            ) : (
              patients.map((patient) => (
                <li key={patient.id_patient}>
                  <button
                    type="button"
                    className={`${styles.patientOption} ${
                      selected?.id_patient === patient.id_patient ? styles.patientActive : ""
                    }`}
                    onClick={() => void selectPatient(patient)}
                  >
                    <Avatar name={patient.full_name} size="sm" />
                    <span className={styles.patientOptionInfo}>
                      <span className={styles.patientOptionName}>{patient.full_name}</span>
                      <span className={styles.patientOptionMeta}>
                        {patient.age !== undefined ? `${patient.age} años · ` : ""}
                        {patient.contact}
                      </span>
                    </span>
                    <IconWrapper size={16} className={styles.chevron}>
                      {IconPaths.chevronRight}
                    </IconWrapper>
                  </button>
                </li>
              ))
            )}
          </ul>
        </aside>
      </div>

      <Modal
        open={previewOpen && printable.length > 0}
        onClose={() => setPreviewOpen(false)}
        title={printable.length > 1 ? "Recetas generadas" : "Vista previa de la receta"}
        description="Vista previa del documento que se enviará a la impresora (hoja tamaño A4)."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreviewOpen(false)}>
              Cerrar
            </Button>
            <Button icon={<IconWrapper size={16}>{IconPaths.printer}</IconWrapper>} onClick={handlePrint}>
              Imprimir
            </Button>
          </>
        }
      >
        <div className={styles.previewStack}>
          {printable.map((prescription) => (
            <PrescriptionDocument key={prescription.id_prescription} prescription={prescription} />
          ))}
        </div>
      </Modal>

      {/* El portal separa el documento de impresión del resto de la aplicación. */}
      {printable.length > 0
        ? createPortal(
            <div className="print-portal" aria-hidden="true">
              {printable.map((prescription) => (
                <PrescriptionDocument key={prescription.id_prescription} prescription={prescription} />
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
