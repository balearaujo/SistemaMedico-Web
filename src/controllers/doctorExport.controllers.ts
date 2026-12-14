import type { Request, Response } from "express";
import { Sequelize } from "sequelize";
import sequelizeConnection from "../conf/sequelize.connection.ts";
import { setupAssociations } from "../models/associations.ts";
import Doctor from "../models/doctor.models.ts";
import professional_title from "../models/professionalTitle.models.ts";
import Patient from "../models/patient.models.ts";
import Consultation from "../models/consultation.models.ts";
import AuditLog from "../models/auditLog.models.ts"
import { off } from "node:cluster";
import { title } from "node:process";

setupAssociations();

const sequelize = sequelizeConnection.getSequelize();

export class DoctorExportController { 
    public async getDoctorProfile (req: Request, res: Response){
        try{
            const doctorId = Number(req.params.id) || 1;
            const doctor = await Doctor.findByPk(doctorId, {
                include: [{ model: professional_title, as: "titles" }],
            });

            if(!doctor){
                 return res.status(404).json({ message: "Doctor profile not dound"});
            }
            return res.status(200).json(doctor);
        }catch(error){
            console.error(error);
            return res.status(500).json({ message: "Intenal server error"});
        }
    }

    public async updateDoctorProfile(req: Request, res:Response) {
        const transaction = await sequelize.transaction();
        try{
            const doctorId = Number(req.params.id) || 1;
            const { full_name, address, office, office_phone, whatsapp, email, titles } = req.body;

            if (!full_name || !address || !office || !office_phone || !email){
                await transaction.rollback();
                return res.status(400).json({ message: "full_name, address, office, office_phone and email are required",
                });
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(String(email))){
                await transaction.rollback();
                return res.status(400).json({ message: "Invalid email format"});
            }

            const doctor = await Doctor.findByPk(doctorId, {transaction});
            if (!doctor){
                await transaction.rollback();
                return res.status(404).json({ message: "Doctor profile not found"});
            }

            await doctor.update({
                full_name: String(full_name).trim(),
                address: String(address).trim(),
                office: String(office).trim(),
                office_phone: String(office_phone).trim(),
                whatsapp: whatsapp ? String(whatsapp).trim() : "",
                email: String(email).trim(),
            },
            {transaction}
            );

            if (Array.isArray(titles)){
                await professional_title.destroy({ where: {id_doctor: doctorId}, transaction });
                for (const t of titles){
                    const titleText = t.title || t.title_name;
                    if (titleText && t.university && t.professional_license){
                        await professional_title.create(
                            {
                                id_doctor: doctorId,
                                title : String(titleText).trim(),
                                university: String(t.university).trim(),
                                professional_license: String(t.professional_license).trim(),
                            },
                            {transaction}
                        );
                    }
                }
            }

            await transaction.commit();

            const updatedDoctor = await Doctor.findByPk(doctorId, {
                include: [{ model: professional_title, as: "titles "}],
            });
            
            return res.status(200).json({ 
                message: "Doctor profiles updated successfully (previous prescriptions keep their original snapshot)",
                doctor: updatedDoctor,
            });
        }catch(error){
            await transaction.rollback();
            console.error(error);
            return res.status(500).json({ message: "Internal server error"});
        }
    }

    public async getPatientExportData(req: Request, res: Response){
        try{
            const patientId = Number(req.params.patientId);
            if (isNaN(patientId) || patientId <= 0){
                return res.status(400).json({ message: "Invalid patient ID"});
            }

            const patient: any = await Patient.findByPk(patientId, {
                attributes: [
                    "id_patient",
                    "full_name",
                    "birthdate",
                    [Sequelize.literal("TIMESTAMPDIFF(YEAR, birthdate, CURDATE())"), "age"],
                    "contact",
                    "opening_date",
                ],
                include: [{
                    model: Consultation,
                    as: "consultations",
                    attributes: ["id_consultation", "consultation:date", "diagnosis"],
                },
                ],
                order: [[{ model: Consultation, as: "consultations"}, "consultation_date", "DESC"]],
            });

            if (!patient){
                return res.status(404).json({ message: "Patient not found"});
            }

            const idUser = Number (req.query.id_user) || 1;
            await AuditLog.create({
                id_user: idUser,
                med_action: "EXPORTACION_DATOS",
                affected_entity: "patients",
                id_affected_registry: patientId,
                details: `Exportación de datos clínicos (Word/Excel) del paciente #${patientId}`,
            });

            const latestDiagnosis =
                patient.consultations && patient.consultations.length > 0
                ? patient.consultations[0].diagnosis
                : "Sin diagnóstico registrado";
            
                return res.status(200).json({
                export_metadata: {
                    generated_at: new Date().toISOString(),
                    format_ready: ["DOCX", "XLSX"],
                },
                patient_record: {
                    full_name: patient.full_name,
                    age: patient.get("age"),
                    birthdate: patient.birthdate,
                    latest_diagnosis: latestDiagnosis,
                    all_consultations: patient.consultations,
                },
            });
        } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Internal server error" });
        }
    }
}

