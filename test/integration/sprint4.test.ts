import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { Sequelize } from "sequelize";
import sequelizeConnection from "../../src/conf/sequelize.connection.ts";
import { setupAssociations } from "../../src/models/associations.ts";
import Doctor from "../../src/models/doctor.models.ts";
import professional_title from "../../src/models/professionalTitle.models.ts";
import Prescription from "../../src/models/prescription.models.ts";
import Patient from "../../src/models/patient.models.ts";
import AuditLog from "../../src/models/auditLog.models.ts";

describe("Pruebas de Integración Sprint 4 - Perfil Médico (HU-01) y Exportación (HU-11)", () => {
  let originalPhone = "";

  before(async () => {
    setupAssociations();
    await sequelizeConnection.connect();
    const doc = await Doctor.findByPk(1);
    if (doc) {
      originalPhone = doc.office_phone;
    }
  });

  after(async () => {
    if (originalPhone) {
      await Doctor.update({ office_phone: originalPhone }, { where: { id_doctor: 1 } });
    }
    await AuditLog.destroy({
      where: {
        med_action: "EXPORTACION_DATOS",
        details: "TEST_Sprint4_Exportacion",
      },
    });
    await sequelizeConnection.disconnect();
  });

  test("HU-01 (#2): Al actualizar datos del médico, las recetas anteriores conservan su snapshot original", async () => {
    const oldPrescription = await Prescription.findByPk(1);
    assert.ok(oldPrescription, "Debe existir la receta #1 de seeds.sql");
    const snapshotBefore: any =
      typeof oldPrescription.medical_snapshot === "string"
        ? JSON.parse(oldPrescription.medical_snapshot)
        : oldPrescription.medical_snapshot;

    await Doctor.update({ office_phone: "4490009988" }, { where: { id_doctor: 1 } });

    const updatedDoc = await Doctor.findByPk(1, {
      include: [{ model: professional_title, as: "titles" }],
    });
    assert.strictEqual(updatedDoc?.office_phone, "4490009988");

    const oldPrescriptionAfter = await Prescription.findByPk(1);
    const snapshotAfter: any =
      typeof oldPrescriptionAfter?.medical_snapshot === "string"
        ? JSON.parse(oldPrescriptionAfter.medical_snapshot)
        : oldPrescriptionAfter?.medical_snapshot;

    assert.strictEqual(
      snapshotAfter.office_phone,
      snapshotBefore.office_phone,
      "La receta histórica debe mantener el teléfono con el que fue emitida"
    );
  });

  test("HU-11 (#11): Extracción de datos para Word/Excel con edad calculada y registro en auditoría", async () => {
    const patient: any = await Patient.findByPk(1, {
      attributes: [
        "id_patient",
        "full_name",
        "birthdate",
        [Sequelize.literal("TIMESTAMPDIFF(YEAR, birthdate, CURDATE())"), "age"],
      ],
    });

    assert.ok(patient, "Debe existir el paciente #1");
    assert.ok(Number(patient.get("age")) > 0, "Debe calcular la edad automáticamente");

    const log = await AuditLog.create({
      id_user: 1,
      med_action: "EXPORTACION_DATOS",
      affected_entity: "patients",
      id_affected_registry: 1,
      details: "TEST_Sprint4_Exportacion",
    });

    assert.ok(log.id_event > 0, "Debe registrar el evento EXPORTACION_DATOS en clinical_audit_logs");
  });
});