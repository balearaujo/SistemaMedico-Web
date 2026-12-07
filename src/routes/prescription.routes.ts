import { Router } from "express";
import { PrescriptionController } from "../controllers/prescription.controllers.ts";
import {
  validatePrescriptionId,
  validatePatientId,
  validateCreatePrescription,
} from "../validators/prescription.validator.ts";

const prescriptionController = new PrescriptionController();

export class PrescriptionRoutes{
    static get router(): Router{
        const router = Router();

        router.get(
            "/patient/:patientId/last", validatePatientId,
            prescriptionController.getLastPrescriptionByPatient
        );

        router.get(
            "/patient/:patientId/history", validatePatientId,
            prescriptionController.getPatientPrescriptionHistory
        );

        router.get("/consultation/:id/export/excel", validatePrescriptionId, prescriptionController.exportConsultationExcel);

        router.get("/:id", validatePrescriptionId, prescriptionController.getPrescriptionById);

        router.post("/", validateCreatePrescription, prescriptionController.createPrescription);

        
        return router;
    }
}