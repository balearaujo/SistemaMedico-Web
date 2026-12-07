import { Router } from "express";
import { MedicineController } from "../controllers/medicine.controllers.ts";
import {
  validateCreateMedicine,
  validateMedicineId,
} from "../validators/medicine.validator.ts";
const medicineController = new MedicineController();

export class MedicineRoutes {
    static get router(): Router {
        const router = Router();

        router.get('/search', medicineController.searchMedicines);
        router.get('/:id', validateMedicineId, medicineController.getMedicineById);
        router.post('/', validateCreateMedicine, medicineController.createMedicine);

        return router;
    }
}   
