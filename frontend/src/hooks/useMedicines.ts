import { useCallback, useEffect, useState } from "react";
import { medicineService } from "../services/medicine.service";
import type { Medicine } from "../types/medicine.types";

interface UseMedicinesResult {
  medicines: Medicine[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useMedicines(): UseMedicinesResult {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      setMedicines(await medicineService.search(""));
      setError(null);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "No fue posible cargar el catálogo de medicamentos.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { medicines, loading, error, refetch: () => void load() };
}
