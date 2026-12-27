import { fileURLToPath } from "node:url";
import { env } from "@huggingface/transformers";
import { KokoroTTS } from "kokoro-js";

/*
 * The voice model: Kokoro 82M, about 326 MB, downloaded once and then run on
 * this computer. Pinned to one revision, so that a script always sounds the
 * same. Its licence is recorded in docs/videos.md.
 */
const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
const REVISION = "1939ad2a8e416c0acfeecc08a694d14ef25f2231";
/** "Heart", chosen by the repo owner from samples of six voices. */
const VOICE = "af_heart";
env.cacheDir = fileURLToPath(new URL("../.cache/voice-model/", import.meta.url));
env.remotePathTemplate = `{model}/resolve/${REVISION}/`;

/** Reads each line aloud. Returns one recording per line, with its length in seconds. */
export async function narrate(lines) {
  const model = await KokoroTTS.from_pretrained(MODEL, { dtype: "fp32", device: "cpu" });
  const recordings = [];
  for (const line of lines) {
    const audio = await model.generate(line, { voice: VOICE });
    recordings.push({ wav: Buffer.from(audio.toWav()), seconds: audio.audio.length / audio.sampling_rate });
  }
  return recordings;
}
