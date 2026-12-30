# Videos

Each video is made on your own computer from a script in the repo. The finished files are committed, so the app plays them without Remotion or the voice model.

## Change a video

1. Edit the files in the `video` folder of the Chapter, such as `src/content/caching/video`:
   - `script.ts` holds the words, scene by scene. Each line is read aloud and becomes one caption. A scene starts `from` a second of its simulated run, and `numbers` picks the live numbers above the Components. The run plays in real time, unless a line has a `showing`: the second of the run to reach as that line begins, later than any before it in the scene.
   - `scenes.ts` holds the design and traffic of each scene.
2. Run `npm test`. `scenes.test.ts` checks that the runs do what the narration says. Update it if you change what a scene claims.
3. Run `npx playwright install chromium` if you haven't before. The animation is drawn in that browser.
4. Run the command below with the name of the Chapter's folder. It takes about 10 minutes, plus a one-time download of the voice model (326 MB, kept in `.cache/`).
5. Watch the result in the app, then commit the script, `video.webm` and `captions.vtt` together. Each render adds about 10 MB to the git history, so settle the words first.

```bash
npm run video caching
```

A browser test fails if the script and the captions have different words, which means the command wasn't run after an edit. It can't notice a changed scene, moment, number or voice, so run the command after those too.

## Add a video to a Chapter

Give the Chapter a `video` folder with a `script.ts` and a `scenes.ts`, and list its scenes in `src/videos/Video.tsx`.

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
