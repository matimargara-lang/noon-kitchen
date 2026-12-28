import { Route, Routes } from "react-router";
import { CalendarPage } from "./calendar/CalendarPage.js";
import { DishesPage } from "./dishes/DishesPage.js";
import { HomePage } from "./home/HomePage.js";
import { Header } from "./layout/Header.js";
import { MenuPage } from "./menu/MenuPage.js";
import { ForgotPasswordPage } from "./session/ForgotPasswordPage.js";
import { NewPasswordPage } from "./session/NewPasswordPage.js";
import { RequireRole } from "./session/RequireRole.js";
import { SignInPage } from "./session/SignInPage.js";
import { SignUpPage } from "./session/SignUpPage.js";
import { StaffPage } from "./staff/StaffPage.js";
import { NotFoundPage } from "./ui/NotFoundPage.js";

export function App() {
  return (
    <div className="mx-auto w-[min(72.5rem,91%)]">
      <Header />
      <main className="mx-auto max-w-3xl py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/ingresar" element={<SignInPage />} />
          <Route path="/crear-cuenta" element={<SignUpPage />} />
          <Route path="/recuperar" element={<ForgotPasswordPage />} />
          <Route path="/nueva-contrasena" element={<NewPasswordPage />} />
          <Route
            path="/admin/platos"
            element={
              <RequireRole role="admin">
                <DishesPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/menu"
            element={
              <RequireRole role="admin">
                <MenuPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/calendario"
            element={
              <RequireRole role="admin">
                <CalendarPage />
              </RequireRole>
            }
          />
          <Route
            path="/admin/usuarios"
            element={
              <RequireRole role="admin">
                <StaffPage />
              </RequireRole>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}
