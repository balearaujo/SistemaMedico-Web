import type { Request, Response } from "express";
import sequelizeConnection from "../conf/sequelize.connection.ts";
import { setupAssociations } from "../models/associations.ts";
import Patient from "../models/patient.models.ts";
import Medicine from "../models/medicine.models.ts";
import Consultation from "../models/consultation.models.ts";
import Prescription from "../models/prescription.models.ts";
import PrescriptionDetail from "../models/prescriptionDetail.models.ts";
import AuditLog from "../models/auditLog.models.ts";
import Doctor  from "../models/doctor.models.ts";
import professional_title from "../models/professionalTittle.model.ts";
import ExcelJS from "exceljs";

setupAssociations();

const sequelize = sequelizeConnection.getSequelize();


export class PrescriptionController {
  constructor() {}

  public async getLastPrescriptionByPatient(req: Request, res: Response) {
    try {
      const patientId = Number(req.params.patientId);
      if (isNaN(patientId) || patientId <= 0) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const lastConsultation: any = await Consultation.findOne({
        where: { id_patient: patientId },
        attributes: ["id_consultation", "id_patient", "consultation_date", "diagnosis"],
        include: [
          {
            model: Prescription,
            as: "prescriptions",
            include: [
              {
                model: PrescriptionDetail,
                as: "details",
                include: [
                  {
                    model: Medicine,
                    as: "medication",
                  },
                ],
              },
            ],
          },
        ],
        order: [
          ["consultation_date", "DESC"],
          ["id_consultation", "DESC"],
        ],
      });

      if (!lastConsultation) {
        return res.status(404).json({
          is_subsequent: false,
          message: "No previous consultations found for this patient (First-time patient)",
        });
      }

      const preloadedMedications: any[] = [];
      for (const presc of lastConsultation.prescriptions || []) {
        for (const detail of presc.details || []) {
          preloadedMedications.push({
            id_medication: detail.id_medication,
            brand_name: detail.medication?.brand_name,
            generic_name: detail.medication?.generic_name,
            presentation: detail.medication?.presentation,
            is_controlled: detail.medication?.is_controlled,
            dose: detail.dose,
            route_administration: detail.route_administration,
            dosing_frequency: detail.dosing_frequency,
            duration: detail.duration,
          });
        }
      }

      const idUser = Number(req.body?.id_user || req.query?.id_user) || 1;
      await AuditLog.create({
        id_user: idUser,
        med_action: "CONSULTA_EXPEDIENTE",
        affected_entity: "patients",
        id_affected_registry: patientId,
        details: "Precarga de expediente subsecuente de consulta #" + String(lastConsultation.id_consultation),
      });

      return res.status(200).json({
        is_subsequent: true,
        id_patient: patientId,
        last_consultation_id: lastConsultation.id_consultation,
        last_consultation_date: lastConsultation.consultation_date,
        preloaded_diagnosis: lastConsultation.diagnosis,
        preloaded_medications: preloadedMedications,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  public async createPrescription(req: Request, res: Response) {
    const transaction = await sequelize.transaction();
    try {

      //despues se usa con la bd cuando tengamos el auth
      const {
        id_patient,
        id_doctor = 1,
        id_user = 1,
        id_med_app = null,
        diagnosis,
        blood_pressure = null,
        pulse = null,
        body_temperature = null,
        body_weight = null,
        body_height = null,
        medical_snapshot,
        items,
      } = req.body;

      if (!id_patient || !diagnosis || !Array.isArray(items) || items.length === 0) {
        await transaction.rollback();
        return res.status(400).json({
          message: "id_patient, diagnosis and at least one medication item are required",
        });
      }

      const doctor: any = await Doctor.findByPk(Number(id_doctor), {
        include: [{ model: professional_title, as: "titles" }],
        transaction,
      });

      if (!doctor) {
        await transaction.rollback();
        return res.status(404).json({ message: "Doctor not found" });
      }

      const resolvedSnapshot = medical_snapshot || {
        full_name: doctor.full_name,
        address: doctor.address,
        office: doctor.office,
        office_phone: doctor.office_phone,
        whatsapp: doctor.whatsapp,
        email: doctor.email,
        titles: (doctor.titles || []).map((t: any) => ({
          title: t.title,
          university: t.university,
          license: t.professional_license,
        })),
      };

      const patientExists = await Patient.findByPk(Number(id_patient), { transaction });
      if (!patientExists) {
        await transaction.rollback();
        return res.status(404).json({ message: "Patient not found" });
      }

      const generalItems: any[] = [];
      const controlledItems: any[] = [];

      for (const item of items) {
        if (
          !item.id_medication ||
          !item.dose ||
          !item.route_administration ||
          !item.dosing_frequency ||
          !item.duration
        ) {
          await transaction.rollback();
          return res.status(400).json({
            message:
              "Each medication item requires id_medication, dose, route_administration, dosing_frequency and duration",
          });
        }

        const med: any = await Medicine.findByPk(Number(item.id_medication), { transaction });
        if (!med) {
          await transaction.rollback();
          return res.status(404).json({
            message: `Medication with ID ${item.id_medication} not found`,
          });
        }

        if (med.is_controlled) {
          controlledItems.push({ ...item, medication: med });
        } else {
          generalItems.push({ ...item, medication: med });
        }
      }

      const newConsultation: any = await Consultation.create(
        {
          id_patient: Number(id_patient),
          id_doctor: Number(id_doctor),
          id_med_app: id_med_app ? Number(id_med_app) : null,
          diagnosis: String(diagnosis).trim(),
          blood_pressure,
          pulse,
          body_temperature,
          body_weight,
          body_height,
        },
        { transaction }
      );

      const createdPrescriptions: any[] = [];
      let originPrescriptionId: number | null = null;

      if (generalItems.length > 0) {
        const generalPrescription: any = await Prescription.create(
          {
            id_consultation: newConsultation.id_consultation,
            id_origin_prescription: null,
            is_controlled: false,
            medical_snapshot: resolvedSnapshot,
          },
          { transaction }
        );

        originPrescriptionId = generalPrescription.id_prescription;

        const detailsCreated: any[] = [];
        for (const gItem of generalItems) {
          const detail = await PrescriptionDetail.create(
            {
              id_prescription: generalPrescription.id_prescription,
              id_medication: Number(gItem.id_medication),
              dose: gItem.dose,
              route_administration: gItem.route_administration,
              dosing_frequency: gItem.dosing_frequency,
              duration: gItem.duration,
            },
            { transaction }
          );
          detailsCreated.push(detail);
        }

        await AuditLog.create(
          {
            id_user: Number(id_user),
            med_action: "EMISION_RECETA",
            affected_entity: "prescriptions",
            id_affected_registry: generalPrescription.id_prescription,
            details: "Emisión de receta general en consulta #" + String(newConsultation.id_consultation),
          },
          { transaction }
        );

        createdPrescriptions.push({
          ...generalPrescription.toJSON(),
          details: detailsCreated,
        });
      }

      for (const cItem of controlledItems) {
        const controlledPrescription: any = await Prescription.create(
          {
            id_consultation: newConsultation.id_consultation,
            id_origin_prescription: originPrescriptionId,
            is_controlled: true,
            medical_snapshot: resolvedSnapshot,
          },
          { transaction }
        );

        const cDetail = await PrescriptionDetail.create(
          {
            id_prescription: controlledPrescription.id_prescription,
            id_medication: Number(cItem.id_medication),
            dose: cItem.dose,
            route_administration: cItem.route_administration,
            dosing_frequency: cItem.dosing_frequency,
            duration: cItem.duration,
          },
          { transaction }
        );

        await AuditLog.create(
          {
            id_user: Number(id_user),
            med_action: "EMISION_RECETA",
            affected_entity: "prescriptions",
            id_affected_registry: controlledPrescription.id_prescription,
            details: originPrescriptionId
              ? "Emisión de receta controlada ligada a receta general #" + String(originPrescriptionId)
              : "Emisión de receta controlada individual en consulta #" + String(newConsultation.id_consultation),
          },
          { transaction }
        );

        createdPrescriptions.push({
          ...controlledPrescription.toJSON(),
          details: [cDetail],
        });
      }

      await transaction.commit();

      return res.status(201).json({
        message: "Consultation and prescriptions created successfully",
        consultation: newConsultation,
        total_prescriptions_generated: createdPrescriptions.length,
        prescriptions: createdPrescriptions,
      });
    } catch (error) {
      await transaction.rollback();
      console.error(error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  public async getPatientPrescriptionHistory(req: Request, res: Response) {
    try {
      const patientId = Number(req.params.patientId);
      if (isNaN(patientId) || patientId <= 0) {
        return res.status(400).json({ message: "Invalid patient ID" });
      }

      const history = await Consultation.findAll({
        where: { id_patient: patientId },
        include: [
          {
            model: Prescription,
            as: "prescriptions",
            include: [
              {
                model: PrescriptionDetail,
                as: "details",
                include: [{ model: Medicine, as: "medication" }],
              },
            ],
          },
        ],
        order: [["consultation_date", "DESC"]],
      });

      return res.status(200).json(history);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  public async getPrescriptionById(req: Request, res: Response) {
    try {
      const prescriptionId = Number(req.params.id);
      if (isNaN(prescriptionId) || prescriptionId <= 0) {
        return res.status(400).json({ message: "Invalid prescription ID" });
      }

      const prescription = await Prescription.findByPk(prescriptionId, {
        include: [
          {
            model: Consultation,
            as: "consultation",
            include: [{ model: Patient, as: "patient" }],
          },
          {
            model: PrescriptionDetail,
            as: "details",
            include: [{ model: Medicine, as: "medication" }],
          },
          {
            model: Prescription,
            as: "controlled_prescriptions",
          },
        ],
      });

      if (!prescription) {
        return res.status(404).json({ message: "Prescription not found" });
      }

      if (req.query.reprint === "true") {
        const idUser = Number(req.query.id_user) || 1;
        await AuditLog.create({
          id_user: idUser,
          med_action: "REIMPRESION_RECETA",
          affected_entity: "prescriptions",
          id_affected_registry: prescriptionId,
          details: "Reimpresión de receta #" + String(prescriptionId),
        });
      }

      return res.status(200).json(prescription);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  public async exportConsultationExcel(req: Request, res: Response) {
      try {
        const consultationId = Number(req.params.id);
        if (isNaN(consultationId) || consultationId <= 0) {
          return res.status(400).json({ message: "Invalid consultation ID" });
        }

        const consultation: any = await Consultation.findByPk(consultationId);
        if (!consultation) {
          return res.status(404).json({ message: "Consultation not found" });
        }

        const patient: any = await Patient.findByPk(consultation.id_patient);
        if (!patient) {
          return res.status(404).json({ message: "Patient not found" });
        }

        const today = new Date();
        const birth = new Date(patient.birthdate);
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
          age--;
        }

        const workbook = new ExcelJS.Workbook();
        const sheet = workbook.addWorksheet("Expediente");

        sheet.columns = [
          { header: "Nombre Completo", key: "full_name", width: 30 },
          { header: "Fecha de Nacimiento", key: "birthdate", width: 20 },
          { header: "Edad", key: "age", width: 10 },
          { header: "Diagnóstico", key: "diagnosis", width: 45 },
        ];

        sheet.addRow({
          full_name: patient.full_name,
          birthdate: patient.birthdate,
          age: `${age} años`,
          diagnosis: consultation.diagnosis,
        });

        res.setHeader(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="expediente_${consultationId}.xlsx"`
        );

        await workbook.xlsx.write(res);
        return res.end();
      } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Error generating Excel file" });
      }
    }
}