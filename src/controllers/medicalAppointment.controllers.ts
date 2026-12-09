import type { Request, Response } from "express";
import { Op } from "sequelize";
import MedicalAppointment, { AppointmentStatus } from "../models/medicalAppointment.models.ts";
import Patient from "../models/patient.models.ts";
import Consultation from "../models/consultation.models.ts";
import Prescription from "../models/prescription.models.ts";

const VALID_STATUSES: AppointmentStatus[] = ["pendiente", "confirmada", "cancelada"];

export class MedicalAppointmentController {
  constructor() {}

  // US-13 View schedule by date (sorted by time, with patient, contact, and status)
  // US-15 Contact info appears in the list without opening the appointment
  public async getAgendaByDate(req: Request, res: Response) {
    try {
      const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);

      const appointments = await MedicalAppointment.findAll({
        where: { date_app: date },
        include: [
          {
            model: Patient,
            as: "patient",
            attributes: ["id_patient", "full_name", "birthdate", "contact"],
          },
        ],
        order: [["hour_app", "ASC"]],
      });

      return res.status(200).json({
        date,
        total: appointments.length,
        appointments,
      });
    } catch (error) {
      console.error("Error al obtener agenda por fecha:", error);
      return res.status(500).json({ message: "Error interno del servidor al consultar la agenda" });
    }
  }

  // US-16 Current day's appointments sorted by time
  public async getTodayAgenda(req: Request, res: Response) {
    try {
      const today = new Date().toISOString().slice(0, 10);

      const appointments = await MedicalAppointment.findAll({
        where: { date_app: today },
        include: [
          {
            model: Patient,
            as: "patient",
            attributes: ["id_patient", "full_name", "contact"],
          },
        ],
        order: [["hour_app", "ASC"]],
      });

      return res.status(200).json({
        date: today,
        total: appointments.length,
        appointments,
      });
    } catch (error) {
      console.error("Error al obtener citas del día:", error);
      return res.status(500).json({ message: "Error interno del servidor al obtener las citas del día" });
    }
  }

  // US-14 - US-15 Create appointment. requires patient or registration data, date, time, and contact
  public async createAppointment(req: Request, res: Response) {
    try {
      const {
        id_patient,
        patient, 
        date_app,
        hour_app,
        confirm_contact,
        status_app,
      } = req.body;

      if (!date_app || !hour_app) {
        return res.status(400).json({ message: "La fecha y la hora de la cita son obligatorias" });
      }

      let resolvedPatientId: number | null = id_patient ? Number(id_patient) : null;
      let patientRecord = null;

      if (resolvedPatientId) {
        patientRecord = await Patient.findByPk(resolvedPatientId);
        if (!patientRecord) {
          return res.status(404).json({ message: "El paciente seleccionado no existe" });
        }
      } else if (patient && patient.full_name && patient.birthdate) {
        const patientContact = (confirm_contact || patient.contact || "").toString().trim();
        if (!patientContact) {
          return res.status(400).json({ message: "El contacto (teléfono o WhatsApp) es obligatorio" });
        }

        const existingPatient = await Patient.findOne({
          where: {
            full_name: patient.full_name.trim(),
            birthdate: patient.birthdate,
          },
        });

        if (existingPatient) {
          patientRecord = existingPatient;
          resolvedPatientId = existingPatient.id_patient;
        } else {
          patientRecord = await Patient.create({
            full_name: patient.full_name.trim(),
            birthdate: patient.birthdate,
            contact: patientContact,
          });
          resolvedPatientId = patientRecord.id_patient;
        }
      } else {
        return res.status(400).json({
          message: "Debes seleccionar un paciente existente o enviar full_name y birthdate para registrarlo",
        });
      }

      // US-15 contact is required; if confirm_contact is not provided, default to the patient's record contact
      const finalContact = (confirm_contact ?? patientRecord.contact ?? "").toString().trim();
      if (!finalContact) {
        return res.status(400).json({ message: "El contacto para confirmar la cita es obligatorio" });
      }

      // US-14 validate that no active (non-canceled) appointment already exists at the same date and time
      const occupiedSlot = await MedicalAppointment.findOne({
        where: {
          date_app,
          hour_app,
          status_app: { [Op.ne]: "cancelada" },
        },
      });

      if (occupiedSlot) {
        return res.status(409).json({
          message: "La hora seleccionada ya está ocupada en esa fecha",
          conflicting_appointment_id: occupiedSlot.id_med_app,
        });
      }

      const finalStatus: AppointmentStatus =
        status_app && VALID_STATUSES.includes(status_app) ? status_app : "pendiente";

      const newAppointment = await MedicalAppointment.create({
        id_patient: resolvedPatientId,
        date_app,
        hour_app,
        confirm_contact: finalContact,
        status_app: finalStatus,
      });

      const createdWithPatient = await MedicalAppointment.findByPk(newAppointment.id_med_app, {
        include: [
          {
            model: Patient,
            as: "patient",
            attributes: ["id_patient", "full_name", "birthdate", "contact"],
          },
        ],
      });

      return res.status(201).json(createdWithPatient);
    } catch (error) {
      console.error("Error al crear cita:", error);
      return res.status(500).json({ message: "Error interno del servidor al crear la cita" });
    }
  }

  // US-14 - US-15 update date, time, contact, or status of an appointment
  public async updateAppointment(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { date_app, hour_app, confirm_contact, status_app } = req.body;

      const appointment = await MedicalAppointment.findByPk(id);
      if (!appointment) {
        return res.status(404).json({ message: "Cita no encontrada" });
      }

      const nextDate = date_app ?? appointment.date_app;
      const nextHour = hour_app ?? appointment.hour_app;
      const nextStatus: AppointmentStatus = status_app ?? appointment.status_app;

      if (!VALID_STATUSES.includes(nextStatus)) {
        return res.status(400).json({
          message: "Estado inválido. Usa: pendiente, confirmada o cancelada",
        });
      }

      if (confirm_contact !== undefined && !String(confirm_contact).trim()) {
        return res.status(400).json({ message: "El contacto no puede quedar vacío" });
      }

      // check for time conflict if date or time changes and the appointment will not be canceled
      if (nextStatus !== "cancelada") {
        const conflict = await MedicalAppointment.findOne({
          where: {
            id_med_app: { [Op.ne]: id },
            date_app: nextDate,
            hour_app: nextHour,
            status_app: { [Op.ne]: "cancelada" },
          },
        });

        if (conflict) {
          return res.status(409).json({
            message: "La nueva fecha y hora ya están ocupadas por otra cita",
          });
        }
      }

      await appointment.update({
        date_app: nextDate,
        hour_app: nextHour,
        confirm_contact:
          confirm_contact !== undefined ? String(confirm_contact).trim() : appointment.confirm_contact,
        status_app: nextStatus,
      });

      const updated = await MedicalAppointment.findByPk(id, {
        include: [
          {
            model: Patient,
            as: "patient",
            attributes: ["id_patient", "full_name", "birthdate", "contact"],
          },
        ],
      });

      return res.status(200).json(updated);
    } catch (error) {
      console.error("Error al actualizar cita:", error);
      return res.status(500).json({ message: "Error interno del servidor al actualizar la cita" });
    }
  }

  // US-14 specifically update the status (pendiente, confirmada, cancelada)
  public async updateStatus(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const { status_app } = req.body;

      if (!status_app || !VALID_STATUSES.includes(status_app)) {
        return res.status(400).json({
          message: "Estado inválido. Debe ser pendiente, confirmada o cancelada",
        });
      }

      const appointment = await MedicalAppointment.findByPk(id);
      if (!appointment) {
        return res.status(404).json({ message: "Cita no encontrada" });
      }

      // if reactivating a canceled appointment, verify that the time slot is not occupied
      if (appointment.status_app === "cancelada" && status_app !== "cancelada") {
        const conflict = await MedicalAppointment.findOne({
          where: {
            id_med_app: { [Op.ne]: id },
            date_app: appointment.date_app,
            hour_app: appointment.hour_app,
            status_app: { [Op.ne]: "cancelada" },
          },
        });

        if (conflict) {
          return res.status(409).json({
            message: "No se puede reactivar la cita porque ese horario ya está ocupado",
          });
        }
      }

      await appointment.update({ status_app });
      return res.status(200).json(appointment);
    } catch (error) {
      console.error("Error al cambiar estado de la cita:", error);
      return res.status(500).json({ message: "Error interno del servidor al cambiar el estado" });
    }
  }

  // US-14 cancel appointment
  public async cancelAppointment(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const appointment = await MedicalAppointment.findByPk(id);

      if (!appointment) {
        return res.status(404).json({ message: "Cita no encontrada" });
      }

      await appointment.update({ status_app: "cancelada" });
      return res.status(200).json({
        message: "Cita cancelada correctamente",
        appointment,
      });
    } catch (error) {
      console.error("Error al cancelar cita:", error);
      return res.status(500).json({ message: "Error interno del servidor al cancelar la cita" });
    }
  }

  // US-17 open an appointment 
  public async openAppointment(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);

      const appointment = await MedicalAppointment.findByPk(id, {
        include: [
          {
            model: Patient,
            as: "patient",
          },
        ],
      });

      if (!appointment) {
        return res.status(404).json({ message: "Cita no encontrada" });
      }

      const previousConsultation = await Consultation.findOne({
        where: { id_patient: appointment.id_patient },
        order: [["consultation_date", "DESC"], ["id_consultation", "DESC"]],
        include: [
          {
            model: Prescription,
            as: "prescriptions",
          },
        ],
      });

      const isSubsequent = Boolean(previousConsultation);

      return res.status(200).json({
        appointment,
        patient: (appointment as any).patient,
        visit_type: isSubsequent ? "subsecuente" : "primera_consulta",
        is_first_consultation: !isSubsequent,
        previous_consultation: previousConsultation || null,
      });
    } catch (error) {
      console.error("Error al abrir cita:", error);
      return res.status(500).json({ message: "Error interno del servidor al abrir la cita" });
    }
  }
}