import { body, param } from "express-validator";
import { handleValidationErrors } from "../middlewares/validation.middleware.ts";

export const validateMedicineId = [
    param("id")
        .isInt({ gt: 0 })
        .withMessage("Medicine ID must be a positive integer"),
    handleValidationErrors,
    ];

export const validateCreateMedicine = [
    body("brand_name").trim().notEmpty().withMessage("Brand name is required"),
    body("generic_name").trim().notEmpty().withMessage("Generic name is required"),
    body("presentation").trim().notEmpty().withMessage("Presentation is required"),
    body("is_controlled").optional().isBoolean().withMessage("is_controlled must be a boolean"),
    handleValidationErrors,
    ];