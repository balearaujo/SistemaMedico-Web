import type { Medicine } from "./medicine.types";

export type RouteAdministration =
  | "Oral"
  | "Intramuscular"
  | "Intravenosa"
  | "Tópica"
  | "Sublingual"
  | "Oftálmica"
  | "Nasal"
  | "Rectal"
  | "Inhalatoria";

export interface MedicalSnapshotTitle {
  title: string;
  university: string;
  license: string;
}

export interface MedicalSnapshot {
  full_name: string;
  address: string;
  office: string;
  office_phone: string;
  whatsapp: string;
  email: string;
  titles: MedicalSnapshotTitle[];
}

export interface PreloadedMedication {
  id_medication: number;
  brand_name: string;
  generic_name: string;
  presentation: string;
  is_controlled: boolean;
  dose: string;
  route_administration: string;
  dosing_frequency: string;
  duration: string;
}

export interface PatientRecordSummary {
  is_subsequent: boolean;
  last_consultation_id?: number;
  last_consultation_date?: string;
  diagnosis: string | null;
  medications: PreloadedMedication[];
}

export interface CreatePrescriptionItemDto {
  id_medication: number;
  dose: string;
  route_administration: RouteAdministration;
  dosing_frequency: string;
  duration: string;
}

export interface CreatePrescriptionDto {
  id_patient: number;
  id_med_app?: number | null;
  diagnosis: string;
  blood_pressure?: string;
  pulse?: number;
  body_temperature?: number;
  body_weight?: number;
  body_height?: number;
  items: CreatePrescriptionItemDto[];
}

export interface CreatedPrescriptionDetail {
  id_medication: number;
  dose: string;
  route_administration: string;
  dosing_frequency: string;
  duration: string;
}

export interface CreatedPrescription {
  id_prescription: number;
  /** El backend crea una receta independiente por cada medicamento controlado. */
  is_controlled: boolean;
  issue_date: string;
  snapshot: MedicalSnapshot;
  details: CreatedPrescriptionDetail[];
}

export interface CreatePrescriptionResult {
  message: string;
  consultationId: number;
  consultationDate: string;
  total: number;
  prescriptions: CreatedPrescription[];
}

export interface PrescriptionHistoryEntry {
  id_prescription: number;
  is_controlled: boolean;
  issue_date: string;
}

export interface ConsultationHistoryEntry {
  id_consultation: number;
  consultation_date: string;
  diagnosis: string;
  prescriptions: PrescriptionHistoryEntry[];
}

export interface PrescriptionItemView {
  medicine: Medicine;
  dose: string;
  route_administration: string;
  dosing_frequency: string;
  duration: string;
}

export interface PrintablePrescription {
  id_prescription: number;
  is_controlled: boolean;
  issue_date: string;
  diagnosis: string | null;
  patient: { full_name: string; age?: number };
  snapshot: MedicalSnapshot;
  items: PrescriptionItemView[];
  consultationId?: number;
}
