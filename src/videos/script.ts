/*
 * What a video says, and when. The rendering script runs this file directly in
 * Node, so it can only import types.
 */
import type { Traffic } from "../engine/simulate";
import type { Layout } from "../simulator/layout";

/** A design to show in a video, and the traffic sent through it. */
export interface Scene extends Layout {
  traffic: Traffic;
}

/** Told in order. Each scene cuts to a design of its own. */
export type VideoScript<SceneId extends string = string> = ScriptScene<SceneId>[];

export interface ScriptScene<SceneId extends string = string> {
  /** Which design and traffic to show, listed in the Chapter's scenes. */
  scene: SceneId;
  /** The second of the simulated run on screen as the scene begins. */
  from: number;
  numbers: LiveNumbers;
  /** Read aloud in order. */
  lines: ScriptLine[];
}

export interface ScriptLine {
  /** One caption, so keep it short enough for two lines. */
  text: string;
  /**
   * The second of the run on screen as the line begins. The run slows down or
   * speeds up to get there. Without it, the run carries on. A scene's first
   * line begins at the scene's `from` instead.
   */
  showing?: number;
  /** Replaces the scene's numbers from this line on. */
  numbers?: LiveNumbers;
}

/** The number to show above a Component, by its id. Show only the ones the narration talks about. */
export type LiveNumbers = Record<string, "traffic" | "waiting" | "dropped" | "response time" | "hit rate" | "job time">;

/** A line with its place in the finished video, in seconds. */
export interface Cue {
  scene: string;
  text: string;
  showing?: number;
  numbers: LiveNumbers;
  start: number;
  end: number;
}

/** Silence before the first line and between lines. */
const PAUSE_SECONDS = 0.4;
/** Silence before a new scene, so that one idea settles before the next. */
const SCENE_PAUSE_SECONDS = 1;
/** How long the picture carries on after the last line. */
const ENDING_SECONDS = 2;

/** Places each line after the one before it, given how long each takes to say. */
export function cuesFor(script: VideoScript, spokenSeconds: number[]): Cue[] {
  const cues: Cue[] = [];
  for (const { scene, from, lines, ...sceneStart } of script) {
    if (cues.at(-1)?.scene === scene) throw new Error(`Two scenes in a row are "${scene}". Join them into one.`);
    let { numbers } = sceneStart;
    let latest = -Infinity;
    lines.forEach((line, i) => {
      const showing = i === 0 ? from : line.showing;
      if (showing !== undefined) {
        if (showing <= latest) throw new Error(`"${line.text}" has to show a later moment than the lines before it.`);
        latest = showing;
      }
      numbers = line.numbers ?? numbers;
      const before = cues.at(-1);
      const start = before ? before.end + (i === 0 ? SCENE_PAUSE_SECONDS : PAUSE_SECONDS) : PAUSE_SECONDS;
      cues.push({ scene, text: line.text, showing, numbers, start, end: start + spokenSeconds[cues.length]! });
    });
  }
  if (cues.length === 0) throw new Error("The script has no lines.");
  return cues;
}

export const videoSeconds = (cues: Cue[]) => cues.at(-1)!.end + ENDING_SECONDS;

/** What to draw at a moment of the video. */
export function momentAt(cues: Cue[], second: number): { scene: string; numbers: LiveNumbers; runSecond: number } {
  const current = Math.max(0, cues.findLastIndex((cue) => cue.start <= second));
  const { scene, numbers } = cues[current]!;
  // Every scene's first line has a moment, so this never reaches back into another scene.
  const from = cues.slice(0, current + 1).findLast((cue) => cue.showing !== undefined)!;
  const to = cues.slice(current + 1).find((cue) => cue.showing !== undefined);
  // Without a later moment to reach in this scene, the run plays in real time.
  const speed = to?.scene === scene ? (to.showing! - from.showing!) / (to.start - from.start) : 1;
  return { scene, numbers, runSecond: from.showing! + Math.max(0, second - from.start) * speed };
}

/** The captions file, in the format browsers read. */
export function toWebVtt(cues: Cue[]): string {
  const blocks = cues.map(({ start, end, text }) => `${timestamp(start)} --> ${timestamp(end)}\n${escaped(text)}\n`);
  return ["WEBVTT\n", ...blocks].join("\n");
}

/** Browsers read these two as the start of a tag or a special character. */
const escaped = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

const timestamp = (seconds: number) => new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23);
