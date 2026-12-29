import { useRef } from "react";
import { Route, Routes, ScrollRestoration } from "react-router";
import { CounterPage } from "./counter/CounterPage.js";
import { SalePage } from "./counter/SalePage.js";
import { ConcurrencyPage } from "./demo/ConcurrencyPage.js";
import { DemoBanner } from "./demo/DemoBanner.js";
import { DemoPage } from "./demo/DemoPage.js";
import { EmailsPage } from "./demo/EmailsPage.js";
import { IS_DEMO } from "./demo/is-demo.js";
import { HomePage } from "./home/HomePage.js";
import { KitchenPage } from "./kitchen/KitchenPage.js";
import { Footer } from "./layout/Footer.js";
import { Header } from "./layout/Header.js";
import { PageLayout } from "./layout/PageLayout.js";
import { SkipLink } from "./layout/SkipLink.js";
import { useFocusOnNavigation } from "./layout/use-focus-on-navigation.js";
import { LocalPage } from "./local/LocalPage.js";
import { MenuPage } from "./menu/MenuPage.js";
import { ForgotPasswordPage } from "./session/ForgotPasswordPage.js";
import { NewPasswordPage } from "./session/NewPasswordPage.js";
import { MyOrdersPage } from "./purchase/MyOrdersPage.js";
import { PurchasePage } from "./purchase/PurchasePage.js";
import { PurchaseStatusPage } from "./purchase/PurchaseStatusPage.js";
import { RefundsPage } from "./refunds/RefundsPage.js";
import { SimulatedPaymentPage } from "./simulated-payment/SimulatedPaymentPage.js";
import { RequireRole } from "./session/RequireRole.js";
import { SignInPage } from "./session/SignInPage.js";
import { SignUpPage } from "./session/SignUpPage.js";
import { NotFoundPage } from "./ui/NotFoundPage.js";

export function App() {
  const mainRef = useRef<HTMLElement>(null);
  useFocusOnNavigation(mainRef);

  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollRestoration />
      <SkipLink mainRef={mainRef} />
      {IS_DEMO && <DemoBanner />}
      <Header />
      <main
        ref={mainRef}
        id="contenido"
        tabIndex={-1}
        className="flex-1 overflow-x-clip outline-none"
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route element={<PageLayout />}>
            {IS_DEMO && <Route path="/demo" element={<DemoPage />} />}
            {IS_DEMO && <Route path="/demo/concurrencia" element={<ConcurrencyPage />} />}
            {IS_DEMO && <Route path="/demo/emails" element={<EmailsPage />} />}
            <Route path="/ingresar" element={<SignInPage />} />
            <Route path="/crear-cuenta" element={<SignUpPage />} />
            <Route path="/recuperar" element={<ForgotPasswordPage />} />
            <Route path="/nueva-contrasena" element={<NewPasswordPage />} />
            <Route
              path="/compra/:id"
              element={
                <RequireRole role="customer">
                  <PurchaseStatusPage />
                </RequireRole>
              }
            />
            <Route
              path="/mis-pedidos"
              element={
                <RequireRole role="customer">
                  <MyOrdersPage />
                </RequireRole>
              }
            />
            <Route
              path="/pago-simulado/:id"
              element={
                <RequireRole role="customer">
                  <SimulatedPaymentPage />
                </RequireRole>
              }
            />
            <Route
              path="/mostrador"
              element={
                <RequireRole role="counter">
                  <CounterPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/reembolsos"
              element={
                <RequireRole role="admin">
                  <RefundsPage />
                </RequireRole>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route element={<PageLayout width="wide" />}>
            <Route
              path="/cocina"
              element={
                <RequireRole role="kitchen">
                  <KitchenPage />
                </RequireRole>
              }
            />
            <Route
              path="/mostrador/venta"
              element={
                <RequireRole role="counter">
                  <SalePage />
                </RequireRole>
              }
            />
            <Route
              path="/compra"
              element={
                <RequireRole role="customer">
                  <PurchasePage />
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
              path="/admin/local"
              element={
                <RequireRole role="admin">
                  <LocalPage />
                </RequireRole>
              }
            />
          </Route>
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
