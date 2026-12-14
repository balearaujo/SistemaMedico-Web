import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { authService } from "../services/auth.service";
import { subscribeToSession } from "../services/session";
import type { AuthUser } from "../types/auth.types";

interface AuthContextValue {
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => authService.currentUser());

  useEffect(
    () =>
      subscribeToSession(() => {
        setUser(authService.currentUser());
      }),
    [],
  );

  const login = async (username: string, password: string): Promise<AuthUser> => {
    const authenticated = await authService.login(username, password);
    setUser(authenticated);
    return authenticated;
  };

  const logout = (): void => {
    authService.logout();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error("useAuth debe utilizarse dentro de <AuthProvider>.");
  }
  return context;
}
