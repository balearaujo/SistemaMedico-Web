import { Router } from "express";
import { MedicineRoutes } from "./medicine.routes.ts";
import { PatientRoutes } from "./patient.routes.ts";
import { PrescriptionRoutes } from "./prescription.routes.ts";

import { AuthRoutes } from "./auth.routes.ts";
import { MedicalAppointmentRoutes } from "./medicalAppointment.routes.ts";

import { DoctorRoutes } from "./doctor.routes.ts";



export class AppRoutes {
  static get router(): Router {
    const router = Router();

    router.use("/v1/medicine", MedicineRoutes.router);
    router.use("/v1/patients", PatientRoutes.router);
    router.use("/v1/prescriptions", PrescriptionRoutes.router);
    router.use("/v1/auth", AuthRoutes.router);
    router.use("/v1/appointments", MedicalAppointmentRoutes.router);


    return router;
  }

        router.use("/v1/medicine", MedicineRoutes.router);
        router.use("/v1/patients", PatientRoutes.router);
        router.use("/v1/prescriptions", PrescriptionRoutes.router);
        router.use("/v1/doctors", DoctorRoutes.router);
        return router;
    }
}