import { Avatar } from "../../atoms/Avatar";
import { Badge, badgeLabelForStatus, badgeToneForStatus } from "../../atoms/Badge";
import { Button } from "../../atoms/Button";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import { Spinner } from "../../atoms/Spinner";
import type { AppointmentWithPatient } from "../../../types/appointment.types";
import { formatDateShort, relativeDayLabel } from "../../../utils/format";
import styles from "./AppointmentsTable.module.css";

export interface AppointmentsTableProps {
  appointments: AppointmentWithPatient[];
  loading: boolean;
  onConfirm?: (id: number) => void;
  onCancel?: (id: number) => void;
}

export function AppointmentsTable({ appointments, loading, onConfirm, onCancel }: AppointmentsTableProps) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <caption className="visually-hidden">Agenda de citas médicas registradas en el sistema</caption>
        <thead>
          <tr>
            <th scope="col">Paciente</th>
            <th scope="col">Fecha</th>
            <th scope="col">Hora</th>
            <th scope="col">Contacto</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody aria-busy={loading || undefined}>
          {loading && appointments.length === 0 ? (
            <tr>
              <td colSpan={6}>
                <div className={styles.stateMessage} role="status">
                  <Spinner size="sm" />
                  <span>Cargando citas…</span>
                </div>
              </td>
            </tr>
          ) : appointments.length === 0 ? (
            <tr>
              <td colSpan={6}>
                <div className={styles.stateMessage}>
                  <IconWrapper size={20}>{IconPaths.calendar}</IconWrapper>
                  <span>No hay citas que coincidan con la búsqueda o el filtro seleccionado.</span>
                </div>
              </td>
            </tr>
          ) : (
            appointments.map((appointment) => {
              const canConfirm = onConfirm !== undefined && appointment.status_app === "pendiente";
              const canCancel =
                onCancel !== undefined &&
                (appointment.status_app === "pendiente" || appointment.status_app === "confirmada");
              const relativeDay = relativeDayLabel(appointment.date_app);

              return (
                <tr key={appointment.id_med_app}>
                  <td>
                    <span className={styles.patientCell}>
                      <Avatar name={appointment.patient.full_name} size="sm" />
                      <span className={styles.patientName}>{appointment.patient.full_name}</span>
                    </span>
                  </td>
                  <td>
                    <span className={styles.dateCell}>
                      <span className={styles.dateText}>{formatDateShort(appointment.date_app)}</span>
                      {relativeDay !== null ? <Badge tone="neutral">{relativeDay}</Badge> : null}
                    </span>
                  </td>
                  <td>
                    <span className={styles.timeCell}>
                      <IconWrapper size={15} className={styles.metaIcon}>
                        {IconPaths.clock}
                      </IconWrapper>
                      {appointment.hour_app}
                    </span>
                  </td>
                  <td className={styles.contactCell}>{appointment.confirm_contact}</td>
                  <td>
                    <Badge tone={badgeToneForStatus(appointment.status_app)}>
                      {badgeLabelForStatus(appointment.status_app)}
                    </Badge>
                  </td>
                  <td>
                    <span className={styles.actionsCell}>
                      {canConfirm ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Confirmar cita de ${appointment.patient.full_name}`}
                          title="Confirmar cita"
                          icon={<IconWrapper size={15}>{IconPaths.check}</IconWrapper>}
                          onClick={() => onConfirm?.(appointment.id_med_app)}
                        />
                      ) : null}
                      {canCancel ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Cancelar cita de ${appointment.patient.full_name}`}
                          title="Cancelar cita"
                          icon={<IconWrapper size={15}>{IconPaths.x}</IconWrapper>}
                          onClick={() => onCancel?.(appointment.id_med_app)}
                        />
                      ) : null}
                      {!canConfirm && !canCancel ? (
                        <span className={styles.noActions} aria-hidden="true">
                          —
                        </span>
                      ) : null}
                    </span>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
