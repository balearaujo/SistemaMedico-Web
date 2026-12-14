import { ApiError, http } from "./http";
import { downloadBlob } from "../utils/download";
import { calcAge } from "../utils/format";
import type { Medicine } from "../types/medicine.types";
import type {
  ConsultationHistoryEntry,
  CreatePrescriptionDto,
  CreatePrescriptionResult,
  MedicalSnapshot,
  PatientRecordSummary,
  PreloadedMedication,
  PrintablePrescription,
  PrescriptionItemView,
} from "../types/prescription.types";

interface ApiSnapshotTitle {
  title: string;
  university: string;
  license: string;
}

interface ApiMedicalSnapshot {
  full_name: string;
  address: string;
  office: string;
  office_phone: string;
  whatsapp: string;
  email: string;
  titles?: ApiSnapshotTitle[] | null;
}

interface ApiPrescriptionDetail {
  id_medication: number;
  dose: string;
  route_administration: string;
  dosing_frequency: string;
  duration: string;
  medication?: Medicine | null;
}

interface ApiPrescription {
  id_prescription: number;
  id_consultation: number;
  id_origin_prescription: number | null;
  issue_date: string;
  is_controlled: boolean;
  medical_snapshot: ApiMedicalSnapshot;
  details?: ApiPrescriptionDetail[] | null;
}

interface ApiLastResponse {
  is_subsequent: boolean;
  id_patient?: number;
  last_consultation_id?: number;
  last_consultation_date?: string;
  preloaded_diagnosis?: string | null;
  preloaded_medications?: PreloadedMedication[] | null;
}

interface ApiConsultationHistory {
  id_consultation: number;
  consultation_date: string;
  diagnosis: string;
  prescriptions?: ApiPrescription[] | null;
}

interface ApiPrescriptionFull extends ApiPrescription {
  consultation?: {
    id_consultation: number;
    diagnosis: string;
    consultation_date: string;
    patient?: { id_patient: number; full_name: string; birthdate?: string } | null;
  } | null;
}

interface ApiCreateResponse {
  message: string;
  consultation: { id_consultation: number; consultation_date: string; diagnosis: string };
  total_prescriptions_generated: number;
  prescriptions: ApiPrescription[];
}

function toSnapshot(raw: ApiMedicalSnapshot): MedicalSnapshot {
  return {
    full_name: raw.full_name,
    address: raw.address,
    office: raw.office,
    office_phone: raw.office_phone,
    whatsapp: raw.whatsapp,
    email: raw.email,
    titles: (raw.titles ?? []).map((title) => ({
      title: title.title,
      university: title.university,
      license: title.license,
    })),
  };
}

function fallbackMedicine(id: number): Medicine {
  return {
    id_medication: id,
    brand_name: `Medicamento #${id}`,
    generic_name: "No disponible en el catálogo",
    presentation: "—",
    is_controlled: false,
  };
}

function toItems(details: ApiPrescriptionDetail[] | null | undefined): PrescriptionItemView[] {
  return (details ?? []).map((detail) => ({
    medicine: detail.medication ?? fallbackMedicine(detail.id_medication),
    dose: detail.dose,
    route_administration: detail.route_administration,
    dosing_frequency: detail.dosing_frequency,
    duration: detail.duration,
  }));
}

export const prescriptionService = {
  // Un 404 indica que es la primera consulta del paciente.
  async getLastForPatient(patientId: number): Promise<PatientRecordSummary> {
    try {
      const response = await http.get<ApiLastResponse>(`/prescriptions/patient/${patientId}/last`);
      return {
        is_subsequent: true,
        last_consultation_id: response.last_consultation_id,
        last_consultation_date:
          response.last_consultation_date !== undefined
            ? String(response.last_consultation_date).slice(0, 10)
            : undefined,
        diagnosis: response.preloaded_diagnosis ?? null,
        medications: response.preloaded_medications ?? [],
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return { is_subsequent: false, diagnosis: null, medications: [] };
      }
      throw error;
    }
  },

  async getHistory(patientId: number): Promise<ConsultationHistoryEntry[]> {
    const response = await http.get<ApiConsultationHistory[]>(`/prescriptions/patient/${patientId}/history`);
    return response.map((entry) => ({
      id_consultation: entry.id_consultation,
      consultation_date: String(entry.consultation_date).slice(0, 10),
      diagnosis: entry.diagnosis,
      prescriptions: (entry.prescriptions ?? []).map((prescription) => ({
        id_prescription: prescription.id_prescription,
        is_controlled: prescription.is_controlled,
        issue_date: String(prescription.issue_date),
      })),
    }));
  },

  // `reprint` hace que el backend registre la reimpresión en la bitácora.
  async getById(
    id: number,
    options: { reprint?: boolean; idUser?: number } = {},
  ): Promise<PrintablePrescription> {
    const segments: string[] = [];
    if (options.reprint === true) segments.push("reprint=true");
    if (options.idUser !== undefined) segments.push(`id_user=${options.idUser}`);
    const query = segments.length > 0 ? `?${segments.join("&")}` : "";

    const full = await http.get<ApiPrescriptionFull>(`/prescriptions/${id}${query}`);
    const birthdate = full.consultation?.patient?.birthdate;

    return {
      id_prescription: full.id_prescription,
      is_controlled: full.is_controlled,
      issue_date: String(full.issue_date),
      diagnosis: full.consultation?.diagnosis ?? null,
      patient: {
        full_name: full.consultation?.patient?.full_name ?? "",
        age:
          birthdate !== undefined && birthdate !== ""
            ? calcAge(String(birthdate).slice(0, 10))
            : undefined,
      },
      snapshot: toSnapshot(full.medical_snapshot),
      items: toItems(full.details),
      consultationId: full.consultation?.id_consultation,
    };
  },

  // El backend emite cada medicamento controlado en una receta separada.
  async create(dto: CreatePrescriptionDto): Promise<CreatePrescriptionResult> {
    const response = await http.post<ApiCreateResponse>("/prescriptions", dto);
    return {
      message: response.message,
      consultationId: response.consultation.id_consultation,
      consultationDate: String(response.consultation.consultation_date),
      total: response.total_prescriptions_generated,
      prescriptions: response.prescriptions.map((prescription) => ({
        id_prescription: prescription.id_prescription,
        is_controlled: prescription.is_controlled,
        issue_date: String(prescription.issue_date),
        snapshot: toSnapshot(prescription.medical_snapshot),
        details: (prescription.details ?? []).map((detail) => ({
          id_medication: detail.id_medication,
          dose: detail.dose,
          route_administration: detail.route_administration,
          dosing_frequency: detail.dosing_frequency,
          duration: detail.duration,
        })),
      })),
    };
  },

  async exportConsultationExcel(consultationId: number): Promise<string> {
    const { blob, filename } = await http.download(
      `/prescriptions/consultation/${consultationId}/export/excel`,
    );
    const finalName = filename ?? `expediente_${consultationId}.xlsx`;
    downloadBlob(blob, finalName);
    return finalName;
  },
};
