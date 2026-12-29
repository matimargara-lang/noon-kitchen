import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { App } from "./App.js";
import { ShopHoursProvider } from "./pickup/ShopHoursProvider.js";
import { SessionProvider } from "./session/SessionProvider.js";
import "./index.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("Falta el elemento #root en index.html.");
}

const router = createBrowserRouter([{ path: "*", element: <App /> }]);

createRoot(root).render(
  <StrictMode>
    <SessionProvider>
      <ShopHoursProvider>
        <RouterProvider router={router} />
      </ShopHoursProvider>
    </SessionProvider>
  </StrictMode>,
);
