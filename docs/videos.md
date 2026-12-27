# Videos

Each video is made on your own computer from a script in the repo. The finished files are committed, so the app plays them without Remotion or the voice model.

## Change a video

1. Edit `src/content/scaling-and-load-balancing/video/script.ts`. Each line is read aloud and becomes one caption. `showing` is the second of the Warm-up's run on screen as the line begins, and has to be later than the line before.
2. Run `npx playwright install chromium` if you haven't before. The animation is drawn in that browser.
3. Run the command below. It takes about a minute, plus a one-time download of the voice model (326 MB, kept in `.cache/`).
4. Watch the result in the app, then commit the script, `video.webm` and `captions.vtt` together.

```bash
npm run video
```

A browser test fails if the script and the captions have different words, which means the command wasn't run after an edit. It can't notice a changed `showing` or voice, so run the command after those too.

## The voice

The narrator is **Heart** (`af_heart`) from **Kokoro 82M v1.0**. The repo owner chose it on 2026-12-27 from samples of six voices reading the same script: Heart, Bella, Michael, Fenrir, Emma and George. To change it, edit `scripts/narrate.mjs`.

## Licences

Checked on 2026-12-27. All of these allow sharing the finished videos.

| Part | Licence | What it means here |
|---|---|---|
| [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M), model and voices | Apache 2.0 | Free to use, including commercially. It puts no conditions on the audio it makes. Its author says it was trained only on permissive or non-copyrighted audio |
| [ONNX version of the model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) and [kokoro-js](https://www.npmjs.com/package/kokoro-js), which run it | Apache 2.0 | As above |
| [phonemizer](https://www.npmjs.com/package/phonemizer), which kokoro-js uses to work out pronunciation | Published as Apache 2.0, but built from eSpeak NG, which is GPL 3.0 | Used only while making a video. It isn't part of the app or the finished files |
| Remotion | Its own licence | Free for individuals and small organisations. See [ADR-0001](adr/0001-remotion-for-videos.md) |
