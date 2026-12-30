// Checks WCAG AA contrast for every theme in both modes, reading tokens.css.
// Run: node scripts/check-contrast.mjs
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "");

const base = {};
const themes = {};
for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const vars = Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]),
  );
  const theme = selector.match(/data-theme="(\w+)"/)?.[1];
  if (theme) themes[theme] = vars;
  else if (selector.trim() === ":root" && "color-page" in vars) Object.assign(base, vars);
}

function resolve(name, mode, vars) {
  const value = vars[name];
  if (!value) throw new Error(`Unknown token --${name}`);
  const alias = value.match(/^var\(--([\w-]+)\)$/);
  if (alias) return resolve(alias[1], mode, vars);
  const pair = value.match(/^light-dark\((#\w{6}),\s*(#\w{6})\)$/);
  const hex = pair ? pair[mode === "light" ? 1 : 2] : value;
  if (!/^#\w{6}$/.test(hex)) throw new Error(`--${name} is not a six-digit hex colour: ${value}`);
  return hex;
}

/** The colour seen when a see-through panel covers another colour. */
function through(panel, behind, opacity) {
  const mixed = [1, 3, 5].map((i) => {
    const [over, under] = [panel, behind].map((hex) => parseInt(hex.slice(i, i + 2), 16));
    return Math.round(over * opacity + under * (1 - opacity)).toString(16).padStart(2, "0");
  });
  return `#${mixed.join("")}`;
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = 4.5;
const GRAPHIC = 3;
const toys = ["client", "server", "load-balancer", "database", "cache", "queue", "worker"].map((c) => `component-${c}`);
const loads = ["calm", "busy", "overloaded", "failing"].map((s) => `state-${s}`);
const pairs = [];
const add = (min, fgs, bgs) => fgs.forEach((f) => bgs.forEach((b) => pairs.push([f, b, min])));
// Everything that can be on the mat behind a panel: Components, requests, connections and the selection.
const behindPanels = ["color-mat", "color-mat-dot", ...toys, ...loads, "color-sweat", "accent", "color-outline", "color-ink", "color-page"];
const panelPairs = [];
const addOnPanel = (min, fgs) => fgs.forEach((f) => behindPanels.forEach((b) => panelPairs.push([f, b, min])));

add(TEXT, ["color-ink", "color-ink-soft", "accent-text"], ["color-page", "color-surface", "accent-wash"]);
add(TEXT, ["color-ink", "color-ink-soft"], ["color-mat"]);
add(TEXT, ["state-calm-text", "state-busy-text", "state-overloaded-text", "state-failing-text", "color-danger-text"], ["color-page", "color-surface"]);
add(TEXT, ["color-on-bright"], ["accent", "color-star", ...toys]);
add(GRAPHIC, ["color-line-strong"], ["color-page", "color-surface", "color-mat", "accent-wash"]);
add(GRAPHIC, ["color-outline"], [...toys, "color-star", "color-sweat", ...loads]);
addOnPanel(TEXT, ["color-ink", "color-ink-soft", "accent-text", "state-calm-text", "state-overloaded-text"]);

const panelOpacity = Number(base["panel-opacity"]?.match(/^(\d+)%$/)?.[1]) / 100;
if (!(panelOpacity <= 1)) throw new Error("--panel-opacity must be a percentage up to 100%");

// An accent control stands out by its edge in light mode, and by its fill in dark mode.
const accentShape = { light: "accent-edge", dark: "accent" };

let failures = 0;
let checks = 0;
for (const [theme, overrides] of Object.entries(themes)) {
  const vars = { ...base, ...overrides };
  for (const mode of ["light", "dark"]) {
    const check = (fg, background, name, min) => {
      checks++;
      const ratio = contrast(resolve(fg, mode, vars), background);
      if (ratio < min) {
        failures++;
        console.error(`FAIL ${theme}/${mode}: --${fg} on ${name} is ${ratio.toFixed(2)}, needs ${min}`);
      }
    };
    for (const bg of ["color-page", "color-surface", "color-mat"]) check(accentShape[mode], resolve(bg, mode, vars), `--${bg}`, GRAPHIC);
    for (const [fg, bg, min] of pairs) check(fg, resolve(bg, mode, vars), `--${bg}`, min);
    for (const [fg, behind, min] of panelPairs) {
      const background = through(resolve("color-surface", mode, vars), resolve(behind, mode, vars), panelOpacity);
      check(fg, background, `a panel over --${behind}`, min);
    }
  }
}

if (checks === 0) throw new Error("No themes found in tokens.css");
console.log(`${checks} checks, ${failures} failures (${Object.keys(themes).join(", ")})`);
process.exitCode = failures ? 1 : 0;
