# Learn System Design

An interactive course in system design for working developers. Terms are defined in [`GLOSSARY.md`](GLOSSARY.md).

## Start the app

You need Node 24 or later.

```bash
npm install && npm start
```

## Check a change

| Command | Checks |
|---|---|
| `npm test` | The simulation engine, the calculations for panning the mat, that saved progress from every version can be read, that the numbers drawing code copies match `tokens.css`, that the shipped Warm-up fails with the numbers the lesson quotes, that the video's runs match its narration, that the shipped Challenge can be beaten at three Stars, that the model answer quotes its real results, and what a failed run advises |
| `npm run test:browser` | The app in a real browser. Run `npx playwright install chromium` once first |
| `npm run check` | Types, the production build, colour contrast and both sets of tests |

`main` only accepts pull requests. GitHub Actions runs `npm run check` on each one, and it must pass before you can merge.

## Change a video

Edit the script or scenes in the Chapter's `video` folder, then run `npm run video` with the name of the Chapter's folder. [`docs/videos.md`](docs/videos.md) explains how it works and which licences apply.

## Where things live

| Folder | Holds |
|---|---|
| `src/engine` | Simulation rules and Challenge scoring. No React, browser or clock. Its own `tsconfig.json` leaves out browser types |
| `src/artwork` | Component and Star drawings, shared by the Simulator and the videos |
| `src/simulator` | The full-screen mat and the panels over it, design editing, playback, readouts, moving requests (which the videos also use), and a Challenge's goal, result and hints. No simulation rules |
| `src/course` | The Course Map, moving through a Chapter, and saved progress |
| `src/lesson` | How a lesson is laid out: sections, definitions, sources, videos and still pictures of designs |
| `src/defence` | Writing a Defence beside a picture of the winning design, then the model answer and checklist |
| `src/videos` | The Remotion animation that a video is rendered from. The app never loads it, only the finished files |
| `src/settings` | The panel for changing the look, and the saved choices. `tokens.css` holds what each choice does |
| `src/content` | Course content, separate from app code. One folder per Chapter, listed in `course.ts` |
| `src/styles` | Design tokens and shared controls. See the [style guide](docs/design/style-guide.md) |
