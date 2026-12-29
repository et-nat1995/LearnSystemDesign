import { useEffect, useState } from "react";

/** What the Learner can choose, the usual look first. Each name and value is a `data-` attribute that tokens.css styles. */
export const choices = {
  mode: ["system", "light", "dark"],
  theme: ["bubblegum", "grape", "sky", "plain"],
  textSize: ["small", "medium", "large", "x-large"],
  font: ["sans", "serif", "dyslexic"],
  width: ["narrow", "medium", "wide"],
} as const;

type Choices = typeof choices;
export type Settings = { [Name in keyof Choices]: Choices[Name][number] };

const usual: Settings = { mode: "system", theme: "bubblegum", textSize: "medium", font: "sans", width: "medium" };

const KEY = "settings";
/** When the shape of what is saved changes, raise this and migrate older data in `loadSettings`. */
const VERSION = 1;

/** The Learner's settings, applied and saved as they change, and kept in step with other tabs. */
export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => applySettings(settings), [settings]);
  useEffect(() => {
    const update = () => setSettings(loadSettings());
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);

  function change(changed: Partial<Settings>) {
    const next = { ...settings, ...changed };
    setSettings(next);
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...next }));
    } catch {
      // Storage is blocked or full. The settings still work until the page closes.
    }
  }

  return { settings, change };
}

export function applySettings(settings: Settings) {
  Object.assign(document.documentElement.dataset, settings);
}

/** Anything missing or unknown in what is saved gets the usual look. */
export function loadSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved?.version !== VERSION) return usual;
    const known = Object.entries(choices).filter(([name, values]) => (values as readonly unknown[]).includes(saved[name]));
    return { ...usual, ...Object.fromEntries(known.map(([name]) => [name, saved[name]])) };
  } catch {
    return usual; // Not valid JSON, or the browser blocks storage.
  }
}
