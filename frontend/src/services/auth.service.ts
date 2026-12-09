import { http } from "./http";
import { clearStoredSession, getStoredSession, saveStoredSession } from "./session";
import type { AuthUser, LoginResponse } from "../types/auth.types";

export const authService = {
  async login(username: string, password: string): Promise<AuthUser> {
    const response = await http.post<LoginResponse>("/auth/login", {
      username: username.trim(),
      password,
    });
    saveStoredSession({ token: response.token, user: response.user });
    return response.user;
  },

  logout(): void {
    clearStoredSession();
  },

  currentUser(): AuthUser | null {
    return getStoredSession()?.user ?? null;
  },
};
