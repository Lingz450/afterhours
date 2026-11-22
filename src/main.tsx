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
import "./connection-games.css";
import "./first-and-second-night.css";
import "./dialog-controls.css";
import "./light-theme.css";
import App from "./App.tsx";
import { Analytics } from "@vercel/analytics/react";
import { privatePageView } from "./lib/analytics";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    {import.meta.env.PROD && (
      <Analytics debug={false} beforeSend={privatePageView} />
    )}
  </StrictMode>,
);
