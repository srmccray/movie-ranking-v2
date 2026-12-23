import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";
import "./styles/analytics.css";
import "./styles/analytics_bento.css";
import "./styles/analytics_columns.css";
import "./styles/drawer.css";
import "./styles/cinema.css";
import "./styles/modals.css";
import "./styles/wrapped.css";
import "./styles/wrapped_stage.css";
import "./styles/wrapped_posters.css";
import "./styles/wrapped_chapters.css";
import "./styles/wrapped_motion.css";
import "./styles/compact_list.css";
import "./styles/backdrops.css";
import "./styles/interactions.css";
import "./styles/motion.css";
import { App } from "./App";
import { initBackdropBeforeRender } from "./hooks/useBackdropTheme";
import { initThemeBeforeRender } from "./hooks/useTheme";

initThemeBeforeRender();
initBackdropBeforeRender();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
