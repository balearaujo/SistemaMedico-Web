import { Router } from "express";
import { PrescriptionController } from "../controllers/prescription.controllers.ts";
import authMiddleware from "../middlewares/auth.ts";
import { requireRole } from "../middlewares/role.ts";

const prescriptionController = new PrescriptionController();

export class PrescriptionRoutes {
  static get router(): Router {
    const router = Router();

    router.get(
      "/patient/:patientId/last",
      authMiddleware,
      requireRole("doctor", "secretaria"),
      prescriptionController.getLastPrescriptionByPatient
    );

    router.get(
      "/patient/:patientId/history",
      authMiddleware,
      requireRole("doctor"),
      prescriptionController.getPatientPrescriptionHistory
    );

    router.get(
      "/consultation/:id/export/excel",
      authMiddleware,
      requireRole("doctor"),
      prescriptionController.exportConsultationExcel
    );

    router.get(
      "/:id",
      authMiddleware,
      requireRole("doctor"),
      prescriptionController.getPrescriptionById
    );

    router.post(
      "/",
      authMiddleware,
      requireRole("doctor"),
      prescriptionController.createPrescription
    );

    return router;
  }
}