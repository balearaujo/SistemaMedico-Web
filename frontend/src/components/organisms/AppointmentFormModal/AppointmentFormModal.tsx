import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Button } from "../../atoms/Button";
import { AlertBanner } from "../../molecules/AlertBanner";
import { FormField } from "../../molecules/FormField";
import { Modal } from "../../molecules/Modal";
import type { CreateAppointmentDto } from "../../../types/appointment.types";
import type { Patient } from "../../../types/patient.types";
import type { Result } from "../../../types/common.types";
import { todayISO } from "../../../utils/format";
import styles from "./AppointmentFormModal.module.css";

export interface AppointmentFormModalProps {
  open: boolean;
  onClose: () => void;
  patients: Patient[];
  patientsLoading?: boolean;
  submitting: boolean;
  onSubmit: (dto: CreateAppointmentDto) => Promise<Result<unknown>>;
}

type PatientMode = "registrado" | "nuevo";

interface AppointmentFormState {
  mode: PatientMode;
  id_patient: string;
  new_full_name: string;
  new_birthdate: string;
  date_app: string;
  hour_app: string;
  confirm_contact: string;
}

type FormErrors = Partial<Record<keyof AppointmentFormState, string>>;

const OPENING_HOUR = "08:00";
const CLOSING_HOUR = "19:00";

const createInitialState = (): AppointmentFormState => ({
  mode: "registrado",
  id_patient: "",
  new_full_name: "",
  new_birthdate: "",
  date_app: todayISO(),
  hour_app: "09:00",
  confirm_contact: "",
});

export function AppointmentFormModal({
  open,
  onClose,
  patients,
  patientsLoading = false,
  submitting,
  onSubmit,
}: AppointmentFormModalProps) {
  const [form, setForm] = useState<AppointmentFormState>(createInitialState);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // El estado pertenece a este componente, así que se reinicia al abrir el modal.
  useEffect(() => {
    if (open) {
      setForm(createInitialState());
      setErrors({});
      setServerError(null);
    }
  }, [open]);

  const updateField = <K extends keyof AppointmentFormState>(field: K, value: AppointmentFormState[K]): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handlePatientChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const idPatient = event.target.value;
    const patient = patients.find((candidate) => String(candidate.id_patient) === idPatient);
    setForm((prev) => {
      const next = { ...prev, id_patient: idPatient };
      if (patient !== undefined && prev.confirm_contact.trim() === "") {
        next.confirm_contact = patient.contact;
      }
      return next;
    });
    setErrors((prev) => ({ ...prev, id_patient: undefined }));
  };

  const validate = (state: AppointmentFormState): FormErrors => {
    const nextErrors: FormErrors = {};
    if (state.mode === "registrado") {
      if (state.id_patient === "") nextErrors.id_patient = "Selecciona un paciente del registro.";
    } else {
      if (state.new_full_name.trim().length < 5) nextErrors.new_full_name = "Ingresa el nombre completo del paciente.";
      if (state.new_birthdate === "") nextErrors.new_birthdate = "Indica la fecha de nacimiento.";
      else if (state.new_birthdate > todayISO()) nextErrors.new_birthdate = "La fecha de nacimiento no puede ser futura.";
    }
    if (state.date_app === "") nextErrors.date_app = "Indica la fecha de la cita.";
    else if (state.date_app < todayISO()) nextErrors.date_app = "La fecha de la cita no puede estar en el pasado.";
    if (state.hour_app === "") nextErrors.hour_app = "Indica la hora de la cita.";
    else if (state.hour_app < OPENING_HOUR || state.hour_app > CLOSING_HOUR)
      nextErrors.hour_app = `El horario de atención es de ${OPENING_HOUR} a ${CLOSING_HOUR}.`;
    if (state.confirm_contact.trim().length < 7)
      nextErrors.confirm_contact = "Ingresa un teléfono de contacto válido (mínimo 7 caracteres).";
    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some((value) => value !== undefined)) return;

    const dto: CreateAppointmentDto =
      form.mode === "registrado"
        ? {
            id_patient: Number(form.id_patient),
            date_app: form.date_app,
            hour_app: form.hour_app,
            confirm_contact: form.confirm_contact.trim(),
          }
        : {
            patient: { full_name: form.new_full_name.trim(), birthdate: form.new_birthdate },
            date_app: form.date_app,
            hour_app: form.hour_app,
            confirm_contact: form.confirm_contact.trim(),
          };

    const result = await onSubmit(dto);
    if (!result.ok) {
      setServerError(result.error);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar nueva cita"
      description="La cita se crea con estado «pendiente»; si el paciente es nuevo, su expediente se registra al guardar."
    >
      {serverError !== null ? (
        <AlertBanner tone="error" title="No fue posible registrar la cita">
          {serverError}
        </AlertBanner>
      ) : null}

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.modeRow} role="radiogroup" aria-label="Tipo de paciente">
          <label className={`${styles.modeOption} ${form.mode === "registrado" ? styles.modeActive : ""}`}>
            <input
              type="radio"
              name="tipo-paciente"
              value="registrado"
              checked={form.mode === "registrado"}
              onChange={() => updateField("mode", "registrado")}
            />
            Paciente registrado
          </label>
          <label className={`${styles.modeOption} ${form.mode === "nuevo" ? styles.modeActive : ""}`}>
            <input
              type="radio"
              name="tipo-paciente"
              value="nuevo"
              checked={form.mode === "nuevo"}
              onChange={() => updateField("mode", "nuevo")}
            />
            Paciente nuevo
          </label>
        </div>

        {form.mode === "registrado" ? (
          <FormField id="cita-paciente" label="Paciente" required error={errors.id_patient}>
            <select
              className={`input-base ${styles.select}`}
              value={form.id_patient}
              onChange={handlePatientChange}
              disabled={patientsLoading}
            >
              {patientsLoading ? (
                <option value="">Cargando pacientes…</option>
              ) : (
                <>
                  <option value="">Selecciona un paciente…</option>
                  {patients.map((patient) => (
                    <option key={patient.id_patient} value={patient.id_patient}>
                      {patient.full_name}
                    </option>
                  ))}
                </>
              )}
            </select>
          </FormField>
        ) : (
          <div className={styles.row}>
            <FormField
              id="cita-nuevo-nombre"
              label="Nombre completo"
              required
              error={errors.new_full_name}
              hint="Se deduplica por nombre y fecha de nacimiento."
            >
              <input
                className="input-base"
                type="text"
                value={form.new_full_name}
                maxLength={150}
                placeholder="Nombre y apellidos"
                onChange={(event) => updateField("new_full_name", event.target.value)}
              />
            </FormField>
            <FormField id="cita-nuevo-nacimiento" label="Fecha de nacimiento" required error={errors.new_birthdate}>
              <input
                className="input-base"
                type="date"
                value={form.new_birthdate}
                max={todayISO()}
                onChange={(event) => updateField("new_birthdate", event.target.value)}
              />
            </FormField>
          </div>
        )}

        <div className={styles.row}>
          <FormField id="cita-fecha" label="Fecha" required error={errors.date_app}>
            <input
              className="input-base"
              type="date"
              value={form.date_app}
              min={todayISO()}
              onChange={(event) => updateField("date_app", event.target.value)}
            />
          </FormField>
          <FormField id="cita-hora" label="Hora" required error={errors.hour_app}>
            <input
              className="input-base"
              type="time"
              value={form.hour_app}
              onChange={(event) => updateField("hour_app", event.target.value)}
            />
          </FormField>
        </div>

        <FormField
          id="cita-contacto"
          label="Contacto de confirmación"
          required
          error={errors.confirm_contact}
          hint="Teléfono para avisar al paciente sobre su cita."
        >
          <input
            className="input-base"
            type="tel"
            value={form.confirm_contact}
            maxLength={30}
            onChange={(event) => updateField("confirm_contact", event.target.value)}
          />
        </FormField>

        <footer className={styles.footer}>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={submitting}>
            Guardar cita
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
