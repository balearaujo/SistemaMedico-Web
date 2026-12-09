import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./hooks/useAuth";
import { HomePage } from "./pages/HomePage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PatientsAppointmentsPage } from "./pages/PatientsAppointmentsPage";
import { PrescriptionsPage } from "./pages/PrescriptionsPage";
import { RequireAuth, RequireRole } from "./routes/ProtectedRoute";
import DashboardLayout from "./templates/DashboardLayout";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<DashboardLayout />}>
              <Route index element={<HomePage />} />
              <Route path="pacientes" element={<PatientsAppointmentsPage />} />
              <Route element={<RequireRole roles={["doctor"]} />}>
                <Route path="recetas" element={<PrescriptionsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
