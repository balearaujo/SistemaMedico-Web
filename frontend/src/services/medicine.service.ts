import { http } from "./http";
import type { Medicine } from "../types/medicine.types";

export const medicineService = {
  async search(query: string): Promise<Medicine[]> {
    const normalized = query.trim();
    const path = normalized === "" ? "/medicine/search" : `/medicine/search?q=${encodeURIComponent(normalized)}`;
    return http.get<Medicine[]>(path);
  },
};
