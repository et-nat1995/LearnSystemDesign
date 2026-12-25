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
const toys = ["client", "server", "load-balancer", "database", "cache", "queue"].map((c) => `component-${c}`);
const pairs = [];
const add = (min, fgs, bgs) => fgs.forEach((f) => bgs.forEach((b) => pairs.push([f, b, min])));

add(TEXT, ["color-ink", "color-ink-soft", "accent-text"], ["color-page", "color-surface", "accent-wash"]);
add(TEXT, ["color-ink", "color-ink-soft"], ["color-mat"]);
add(TEXT, ["state-calm-text", "state-busy-text", "state-overloaded-text", "state-failing-text", "color-danger-text"], ["color-page", "color-surface"]);
add(TEXT, ["color-on-bright"], ["accent", "color-star", ...toys]);
add(GRAPHIC, ["color-line-strong"], ["color-page", "color-surface", "color-mat", "accent-wash"]);
add(GRAPHIC, ["color-outline"], [...toys, "color-star", "color-sweat", "state-calm", "state-busy", "state-overloaded", "state-failing"]);

let failures = 0;
let checks = 0;
for (const [theme, overrides] of Object.entries(themes)) {
  const vars = { ...base, ...overrides };
  for (const mode of ["light", "dark"]) {
    for (const [fg, bg, min] of pairs) {
      checks++;
      const ratio = contrast(resolve(fg, mode, vars), resolve(bg, mode, vars));
      if (ratio < min) {
        failures++;
        console.error(`FAIL ${theme}/${mode}: --${fg} on --${bg} is ${ratio.toFixed(2)}, needs ${min}`);
      }
    }
  }
}

if (checks === 0) throw new Error("No themes found in tokens.css");
console.log(`${checks} checks, ${failures} failures (${Object.keys(themes).join(", ")})`);
process.exitCode = failures ? 1 : 0;
