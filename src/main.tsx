import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { TripProvider } from "./state/TripContext";
import App from "./App";
import "./styles/global.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TripProvider>
      <App />
    </TripProvider>
  </StrictMode>,
);
