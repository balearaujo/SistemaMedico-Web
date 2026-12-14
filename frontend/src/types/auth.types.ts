export type UserRole = "doctor" | "secretaria";

export interface AuthUser {
  id_user: number;
  username: string;
  role: UserRole;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: AuthUser;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  doctor: "Doctor",
  secretaria: "Secretaria",
};
