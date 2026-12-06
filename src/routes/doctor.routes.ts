import { Router } from "express";
import { DoctorExportController } from "../controllers/doctorExport.controllers.ts";

const controller = new DoctorExportController();

export class DoctorRoutes {
  static get router(): Router {
    const router = Router();

    router.get("/:id", controller.getDoctorProfile);
    router.put("/:id", controller.updateDoctorProfile);
    router.get("/export/patient/:patientId", controller.getPatientExportData);

    return router;
  }
}