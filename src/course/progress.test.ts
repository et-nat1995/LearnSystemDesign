import { describe, expect, it } from "vitest";
import { readProgress } from "./progress";

const finished = { scaling: ["warm-up", "challenge"] };
const stars = { scaling: 2 };
const design = {
  design: { components: [{ id: "clients", kind: "client", name: "Clients" }], connections: [] },
  positions: { clients: { column: 1, row: 1 } },
  stars: 2,
};
const defence = { text: "It copes.", submitted: true, covered: ["cost"] };
const current = { version: 3, finished, stars, designs: { scaling: design }, defences: { scaling: defence } };
const read = (saved: unknown) => readProgress(JSON.stringify(saved));

describe("reading saved progress", () => {
  it("keeps everything in the current version", () => {
    expect(read(current)).toEqual(current);
  });

  it("keeps finished steps from version 1", () => {
    expect(read({ version: 1, finished })).toEqual({ version: 3, finished, stars: {}, designs: {}, defences: {} });
  });

  it("keeps finished steps and Stars from version 2", () => {
    expect(read({ version: 2, finished, stars })).toEqual({ version: 3, finished, stars, designs: {}, defences: {} });
  });

  it.each([
    ["nothing", null],
    ["a list", []],
    ["a newer version", { ...current, version: 4 }],
    ["a missing part", { ...current, defences: undefined }],
    ["finished steps that aren't a list", { ...current, finished: { scaling: "warm-up" } }],
    ["too many Stars", { ...current, stars: { scaling: 4 } }],
    ["a design without its Stars", { ...current, designs: { scaling: { ...design, stars: undefined } } }],
    ["a design that can't be drawn", { ...current, designs: { scaling: { ...design, positions: {} } } }],
    ["a Defence without its text", { ...current, defences: { scaling: { ...defence, text: undefined } } }],
  ])("refuses %s", (_, saved) => {
    expect(read(saved)).toBeUndefined();
  });

  it("refuses text that isn't JSON, and an empty browser", () => {
    expect(readProgress("{")).toBeUndefined();
    expect(readProgress(null)).toBeUndefined();
  });
});
