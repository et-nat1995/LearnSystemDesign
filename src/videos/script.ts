/*
 * What a video says, and when. The rendering script runs this file directly in
 * Node, so it can only import types.
 */

export interface VideoScript {
  /** Read aloud in order. Each line is one caption, so keep it to a sentence that fits two lines. */
  lines: ScriptLine[];
}

export interface ScriptLine {
  text: string;
  /**
   * The second of the simulated run on screen as the line begins, later than
   * the line before it. The run slows down or speeds up to fit.
   */
  showing: number;
}

/** A line with its place in the finished video, in seconds. */
export interface Cue extends ScriptLine {
  start: number;
  end: number;
}

/** Silence before the first line and between lines. */
const PAUSE_SECONDS = 0.4;
/** How long the picture carries on after the last line. */
const ENDING_SECONDS = 2;

/** Places each line after the one before it, given how long each takes to say. */
export function cuesFor({ lines }: VideoScript, spokenSeconds: number[]): Cue[] {
  if (lines.length === 0) throw new Error("The script has no lines.");
  const early = lines.find((line, i) => i > 0 && line.showing <= lines[i - 1]!.showing);
  if (early) throw new Error(`"${early.text}" has to show a later moment than the line before it.`);

  let start = PAUSE_SECONDS;
  return lines.map((line, i) => {
    const end = start + spokenSeconds[i]!;
    const cue = { ...line, start, end };
    start = end + PAUSE_SECONDS;
    return cue;
  });
}

export const videoSeconds = (cues: Cue[]) => cues.at(-1)!.end + ENDING_SECONDS;

/** The second of a run lasting `runSeconds` to show at a moment of the video. */
export function runSecondAt(cues: Cue[], second: number, runSeconds: number): number {
  const next = cues.findIndex((cue) => cue.start > second);
  if (next === 0) return cues[0]!.showing;
  const from = cues.at(next === -1 ? -1 : next - 1)!;
  const to = cues[next];
  // The last line plays in real time, or slower if the run would end before the video does.
  const speed = to
    ? (to.showing - from.showing) / (to.start - from.start)
    : Math.min(1, (runSeconds - from.showing) / (videoSeconds(cues) - from.start));
  return from.showing + (second - from.start) * speed;
}

/** The captions file, in the format browsers read. */
export function toWebVtt(cues: Cue[]): string {
  const blocks = cues.map(({ start, end, text }) => `${timestamp(start)} --> ${timestamp(end)}\n${escaped(text)}\n`);
  return ["WEBVTT\n", ...blocks].join("\n");
}

/** Browsers read these two as the start of a tag or a special character. */
const escaped = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const timestamp = (seconds: number) => new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23);
