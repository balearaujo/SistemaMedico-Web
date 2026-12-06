import { body } from "express-validator";
import { handleValidationErrors } from "../middlewares/validation.middleware.ts";

export const validateCreatePatient = [
    body("full_name").trim().notEmpty().withMessage("Full name is required"),
    body("birthdate").notEmpty().withMessage("Birthdate is required").isISO8601()
        .withMessage("Birthdate must use the format(YYYY-MM-DD)")
        .custom((value) => {
        if (new Date(value) > new Date()) {
            throw new Error("Birthdate can't be later than today");
        }
        return true;
        }),
    body("contact").trim().notEmpty().withMessage("Contact is required"),
    handleValidationErrors,
];