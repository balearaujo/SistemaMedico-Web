import Patient from "./patient.models.ts";
import Medicine from "./medicine.models.ts";
import Consultation from "./consultation.models.ts";
import Prescription from "./prescription.models.ts";
import PrescriptionDetail from "./prescriptionDetail.models.ts";
import Doctor from "./doctor.models.ts";
import professional_title from "./professionalTitle.models.ts";

let associationsInitialized = false;
import MedicalAppointment from "./medicalAppointment.models.ts";

export function setupAssociations(): void{
    if (associationsInitialized) return;

    Patient.hasMany(Consultation, {
        foreignKey: "id_patient",
        as: "consultations",
    });

    Consultation.belongsTo(Patient, { 
        foreignKey: "id_patient", 
        as: "patient" 
    });

    Consultation.hasMany(Prescription, {
        foreignKey: "id_consultation",
        as: "prescriptions",
    });

    Prescription.belongsTo(Consultation, {
        foreignKey: "id_consultation",
        as: "consultation",
    });

    Prescription.hasMany(Prescription, {
        foreignKey: "id_origin_prescription",
        as: "controlled_prescriptions",
    });
    
    Prescription.belongsTo(Prescription, {
        foreignKey: "id_origin_prescription",
        as: "origin_prescription",
    });

    Prescription.hasMany(PrescriptionDetail, {
        foreignKey: "id_prescription",
        as: "details",
    });

    PrescriptionDetail.belongsTo(Prescription, {
        foreignKey: "id_prescription",
        as: "prescription",
    });

    Medicine.hasMany(PrescriptionDetail, {
        foreignKey: "id_medication",
        as: "prescription_items",
    });

    PrescriptionDetail.belongsTo(Medicine, {
        foreignKey: "id_medication",
        as: "medication",
    });

    Doctor.hasMany(professional_title, {
    foreignKey: "id_doctor",
    as: "titles",
    });

    professional_title.belongsTo(Doctor, {
    foreignKey: "id_doctor",
    as: "doctor",
    });

    Patient.hasMany(MedicalAppointment, {
    foreignKey: "id_patient",
    as: "appointments",
    });

    MedicalAppointment.belongsTo(Patient, {
    foreignKey: "id_patient",
    as: "patient",
    });

    MedicalAppointment.hasOne(Consultation, {
    foreignKey: "id_med_app",
    as: "consultation",
    });

    Consultation.belongsTo(MedicalAppointment, {
    foreignKey: "id_med_app",
    as: "appointment",
    });

    associationsInitialized = true;

    
}