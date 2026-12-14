import { Router } from "express";
import { MedicalAppointmentController } from "../controllers/medicalAppointment.controllers.ts";
import { authMiddleware } from "../middlewares/auth.ts";

export class MedicalAppointmentRoutes {
  static get router(): Router {
    const router = Router();
    const controller = new MedicalAppointmentController();

    router.use(authMiddleware);

    // GET
    router.get("/today", controller.getTodayAgenda.bind(controller));
    router.get("/", controller.getAgendaByDate.bind(controller));
    router.get("/:id", controller.openAppointment.bind(controller));

    // POST
    router.post("/", controller.createAppointment.bind(controller));

    // PUT / PATCH
    router.put("/:id", controller.updateAppointment.bind(controller));
    router.patch("/:id", controller.updateStatus.bind(controller));

    return router;
  }
}