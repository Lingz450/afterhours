import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./fixes.css";
import "./motion.css";
import "./chat.css";
import "./neutral-borders.css";
import "./profile.css";
import "./scrollbars.css";
import "./responsive.css";
import "./landing.css";
import "./header.css";
import "./surface-theme.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
