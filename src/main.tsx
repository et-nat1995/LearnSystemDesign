import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/gabarito";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/literata";
import "@fontsource/opendyslexic/400.css";
import "@fontsource/opendyslexic/700.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/controls.css";
import { App } from "./App";
import { applySettings, loadSettings } from "./settings/settings";
import { SettingsPanel } from "./settings/SettingsPanel";

// Before anything is drawn, so that the usual look never flashes up first.
applySettings(loadSettings());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <SettingsPanel />
  </StrictMode>,
);
