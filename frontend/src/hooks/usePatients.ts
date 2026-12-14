import { useEffect, useState } from "react";
import { patientService } from "../services/patient.service";
import type { Patient } from "../types/patient.types";
import { useDebounce } from "./useDebounce";

interface UsePatientsResult {
  patients: Patient[];
  loading: boolean;
  error: string | null;
}

export function usePatients(query = "", reloadToken: number = 0): UsePatientsResult {
  const debouncedQuery = useDebounce(query, 300);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = { cancelled: false };
    setLoading(true);
    setError(null);
    void patientService
      .search(debouncedQuery)
      .then((result) => {
        if (!controller.cancelled) setPatients(result);
      })
      .catch((caughtError: unknown) => {
        if (!controller.cancelled) {
          setError(caughtError instanceof Error ? caughtError.message : "No fue posible cargar los pacientes.");
        }
      })
      .finally(() => {
        if (!controller.cancelled) setLoading(false);
      });
    return () => {
      controller.cancelled = true;
    };
  }, [debouncedQuery, reloadToken]);

  return { patients, loading, error };
}
