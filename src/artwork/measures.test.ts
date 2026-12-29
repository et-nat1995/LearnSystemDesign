import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { FALL_SECONDS, LINE_GAP, MAT_CELL, TOY_SIZE, TRAVEL_SECONDS } from "./measures";

const tokens = readFileSync("src/styles/tokens.css", "utf8");

it.each([
  ["toy-size", `${TOY_SIZE}px`],
  ["mat-cell", `${MAT_CELL}px`],
  ["space-2", `${LINE_GAP}px`],
  ["motion-travel", `${TRAVEL_SECONDS * 1000}ms`],
  ["motion-fall", `${FALL_SECONDS * 1000}ms`],
])("copies --%s from tokens.css", (name, copied) => {
  // The first value is the usual one. Later ones are for reduced motion.
  expect(tokens.match(new RegExp(`--${name}: ([^;]+);`))?.[1]).toBe(copied);
});
