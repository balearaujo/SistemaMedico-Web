import { body, param } from "express-validator";
import { handleValidationErrors } from "../middlewares/validation.middleware.ts";

export const validatePrescriptionId = [
    param("id")
        .isInt({ gt: 0 })
        .withMessage("ID must be a positive integer"),
    handleValidationErrors,
];

export const validatePatientId = [
    param("patientId")
        .isInt({ gt: 0 })
        .withMessage("Patient ID must be a positive integer"),
    handleValidationErrors,
];

export const validateCreatePrescription = [
    body("id_patient")
        .isInt({ gt: 0 })
        .withMessage("Valid id_patient is required"),
    body("diagnosis")
        .trim()
        .notEmpty()
        .withMessage("Diagnosis is required"),
    body("items")
        .isArray({ min: 1 })
        .withMessage("At least one medication item is required"),
    body("items.*.id_medication")
        .isInt({ gt: 0 })
        .withMessage("Each item requires a valid id_medication"),
    body("items.*.dose")
        .trim()
        .notEmpty()
        .withMessage("Each item requires a dose"),
    body("items.*.route_administration")
        .trim()
        .notEmpty()
        .withMessage("Each item requires a route_administration"),
    body("items.*.dosing_frequency")
        .trim()
        .notEmpty()
        .withMessage("Each item requires a dosing_frequency"),
    body("items.*.duration")
        .trim()
        .notEmpty()
        .withMessage("Each item requires a duration"),
    handleValidationErrors,
];