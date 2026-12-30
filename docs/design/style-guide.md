# Style guide

The source of truth for how the app and its videos look. Values live in [`src/styles/tokens.css`](../../src/styles/tokens.css); this guide says when to use each one. [`preview.html`](preview.html) shows them live in every mode and theme.

Words: **Component** always means a Simulator building block (see `GLOSSARY.md`). Interface parts such as buttons and fields are **controls**. **Mode** is light or dark; **theme** is the accent colour.

## The idea: toys on a mat

System design is taught as a set of chunky toys you can pick up, connect and break. Two surfaces carry this:

- **The page** is for reading. Plain, flat and quiet.
- **The mat** is for playing. A coloured, dotted play mat that holds the Simulator and the Course Map, and nothing else.

**The toy edge** ties them together: a solid, unblurred edge underneath an element. It means "you can press this or pick it up". Everything else is flat. Depth comes only from the edge and from surface colour, never from blurred shadows or gradients.

Spend the playfulness on the toys. When a screen feels busy, quiet the page around them first.

## Rules for every change

1. Use a token for every colour, size, radius, space and duration. If none fits, add one to `tokens.css` and describe it here in the same change.
2. Style by role (`--color-ink`), so modes and themes work without extra code. Feature code contains no mode-specific or theme-specific colours.
3. Pair every colour signal with a second one: a face, icon, label, shape or fill level.
4. Check light and dark, the `x-large` text size, keyboard use and reduced motion before calling a UI change done.
5. After changing a colour, run `node scripts/check-contrast.mjs`. Add any new text and background pair to that script.

## Colour

| Role | Tokens | Use |
|---|---|---|
| Page | `--color-page` | Background for reading and most screens |
| Surface | `--color-surface` | Flat panels on the page, such as asides |
| Panel | `--color-panel` | See-through panels that float over the mat |
| Text | `--color-ink`, `--color-ink-soft` | Main text; secondary text and captions |
| Lines | `--color-line`, `--color-line-strong` | Dividers; borders of fields and other controls |
| Mat | `--color-mat`, `--color-mat-dot` | Simulator and Course Map background and its dots |
| Outline | `--color-outline` | Outlines of drawn artwork |
| Backdrop | `--color-backdrop` | Behind a dialog, dark in both modes |
| On bright | `--color-on-bright` | Text and icons on accent, Component and Star fills, in both modes |
| Accent | `--accent`, `--accent-edge` | Fill and toy edge of the main action and selected controls |
| Accent, quiet | `--accent-text`, `--accent-wash` | Links; background of a selected row or step |
| Star | `--color-star` | Earned Stars only |
| Sweat | `--color-sweat` | Sweat drops on a strained Component's face |
| Danger | `--color-danger-text` | Destructive actions and form errors |

One filled accent button per view. Links are `--accent-text` and always underlined, because the `plain` theme gives them no colour of their own.

### Component colours

`--component-*` gives each kind of Component one body colour. It never changes with load, mode or theme, so a Learner recognises a server anywhere, videos included. A new kind of Component gets its own token, distinct in both hue and silhouette.

### Load states

| State | When | Face | Label |
|---|---|---|---|
| `calm` | Load up to 70% of capacity | Smile | Calm |
| `busy` | Above 70%, up to 100% | Flat mouth, one sweat drop | Busy |
| `overloaded` | Above 100%, or requests still waiting | Open mouth, sweat drops | Overloaded |
| `failing` | Waiting line full, requests dropped | Crosses for eyes | Dropping requests |

A queue is meant to hold jobs, so its load is the share of its room in use, and waiting jobs alone never make it `overloaded`.

State colour appears in the gauge and badge only. `--state-*` is a fill; `--state-*-text` is for words on the page or a surface. Target results use `calm` for met and `overloaded` for missed, with a tick or cross.

### Modes and themes

- **Modes:** system (default), light, dark. Set `data-mode` on `<html>`. Any other value, or none, follows the system.
- **Themes:** `bubblegum` (default), `grape`, `sky`, `plain`. Set `data-theme` on `<html>`. A theme changes the four `--accent*` tokens and nothing else. Keep new themes clear of green, yellow and red, which belong to load states.

## Typography

| Token | Typeface | Use |
|---|---|---|
| `--font-display` | Gabarito | Headings, buttons, Component names, big numbers |
| `--font-ui` | Atkinson Hyperlegible Next | Interface text |
| `--font-reading` | The Learner's choice | Lesson and Defence text: Atkinson (default), Literata or OpenDyslexic |
| `--font-code` | Atkinson Hyperlegible Mono | Code and config only |

Gabarito was drawn for a learning platform, and Atkinson for low-vision readers. All five typefaces use the SIL Open Font License. Install them from Fontsource and bundle them so the app works offline: `@fontsource-variable/gabarito`, `@fontsource-variable/atkinson-hyperlegible-next`, `@fontsource-variable/atkinson-hyperlegible-mono`, `@fontsource-variable/literata` and `@fontsource/opendyslexic`.

| Size | Use |
|---|---|
| `--text-3xl` | Chapter title, once per Chapter |
| `--text-2xl` | Screen title |
| `--text-xl` | Section heading, Budget |
| `--text-lg` | Subheading, lesson opening paragraph, the Defence's question, live numbers, title and Budget of the folded goal |
| `--text-body` | Lesson text |
| `--text-md` | Interface text, buttons, fields |
| `--text-sm` | Captions and secondary labels; the smallest size allowed |

- Headings use `--weight-display` and `--leading-tight`; lesson text uses `--leading-reading`; interface text uses `--leading-ui`.
- `--text-2xl` and `--text-3xl` step down below 640px, so long words fit a phone at the `x-large` text size.
- Use sentence case everywhere, including buttons and labels.
- Align text left. Centre only a short result message.
- Numbers that change or line up in columns use `font-variant-numeric: tabular-nums`.
- Type is in `rem` and space is in `px`, so the text size setting enlarges words without stretching the layout. Give controls a minimum height, never a fixed one, so larger text fits.

## Space and size

Use `--space-1` to `--space-9`, on a 4px base.

- Inside a control: `--space-2` to `--space-4`
- Between related items: `--space-3` or `--space-4`
- Panel padding: `--space-5`, or `--space-4` for panels over the mat, with `--space-3` above and below a row of controls or numbers
- Around and between panels over the mat: `--space-3`; between rows of live numbers: `--space-1`
- Between paragraphs: `--space-4`; above a section heading: `--space-7`
- Between major parts of a page: `--space-8` or `--space-9`

Controls are at least `--control-md` high and wide. The main action of a step uses `--control-lg`. Icons are `--icon-md` inside controls and `--icon-lg` alone, drawn with 2px rounded strokes.

## Radius

Radius shows what something is, so sizes are not interchangeable.

| Token | Use |
|---|---|
| `--radius-inline` | Inline code, small tags, checkboxes |
| `--radius-control` | Buttons, fields, menu items |
| `--radius-toy` | Component bodies |
| `--radius-panel` | Mat, video frame, dialogs, large panels |
| `--radius-pill` | State badges, gauges, switches |

Lesson sections and lists sit straight on the page, separated by space rather than boxed into cards.

## The toy edge

| State | Treatment |
|---|---|
| Rest | `box-shadow: 0 var(--edge-rest) 0 <edge colour>` |
| Hover | No movement; the fill or border may change |
| Pressed | Move down by `--edge-rest` and remove the edge, over `--motion-press` |
| Lifted (dragging) | Move up, with edge `--edge-lifted` |
| Disabled | Flat, with a dashed `--color-line-strong` border and a reason nearby |

Edge colour is `--accent-edge` on accent fills, `--color-line-strong` on plain controls and `--color-outline` on Components.

## Layout

| Name | Width | Behaviour |
|---|---|---|
| Small | below 640px | One column; steps collapse into a menu; reading works, the Simulator asks for a wider screen |
| Medium | from 640px | One column with wider margins; the rest as in Small |
| Large | from 1024px | Full layouts below; the smallest supported Simulator size |

CSS media queries can't read custom properties, so write `640px` and `1024px` literally.

The page is a 12-column grid, `--page-max` wide, with `--grid-gutter` gutters and `--page-margin` margins.

**Lesson:** left-aligned, with the reading column capped at `--measure`. The page grows with that column instead of stopping at `--page-max`, so the line width setting makes a difference wherever the window has room. Definitions and citations sit in the aside, beside the text they support. Below 1280px they move inline, because the text would be squeezed too narrow for the line width setting to matter.

```
| step rail |  reading column        |  aside      |
| 240       |  up to --measure       |  240        |
```

- **Aside:** each definition or source starts level with the passage it supports. Moved inline, it follows that passage on a `--color-surface` panel.
- **Opening paragraph:** the first one of the lesson only, in `--text-lg`.
- **Pictures:** still Components on a `--color-surface` panel with `--radius-panel`, never on a mat, because they can't be played with. A caption below says what to notice.
- **Picture direction:** a design runs across when its panel has at least 520px inside, and down when it has less, so that its labels stay readable.

**Defence:** the steps run across the top, to leave room for writing beside the design. Below 1024px the design comes first, then the writing.

```
| question, field, Submit |  picture of the design |
| 5 parts                 |  7 parts               |
| model answer            |  aside                 |
| checklist, up to --measure                       |
```

- **Design:** a still picture, laid out as the Learner left it. It stays in view beside a long Defence. It shrinks to fit its column and 60% of the window's height, so its labels can fall below `--text-sm`; the caption says in full-size text what it's made of and what it costs.
- **Model answer and checklist:** missing, not greyed out, until the Defence is submitted. Submitting moves focus to the model answer's heading.
- **Main button:** "Submit defence", then "Finish the chapter" once it's submitted.

**Simulator:** the mat fills the window and everything else floats over it in panels. The page never scrolls. The Warm-up and the Challenge share one layout.

```
| Course Map link, steps, Continue |        | numbers       |
| goal              |      clear area       | details       |
| --panel-width     |                       | --panel-width |
|        result message, parts, Undo, run controls         |
```

- **Goal:** the title and note, then the Challenge's expected traffic, Targets, Budget, Stars and hints. When a run finishes, it adds a verdict to each Target and to the Budget, open or folded.
- **Folded goal:** the title, then the Challenge's Targets, Budget and Stars. In the Warm-up, only the title. The panel narrows to `--panel-width-folded` (240px) and the clear area takes the room. The width is fixed, not fitted to the words, so a verdict arriving never moves the mat. It is a short summary, so that it fits a small laptop without scrolling: the title and the Budget amount drop to `--text-lg`, the Targets and verdicts to `--text-sm`, gaps to `--space-1` and the padding above and below to `--space-3`. The Budget sits beside its label. Stars show as "Best so far" and three Star icons in a row, without the written goals.
- **Folding:** a quiet button under the title, "Goal details", with a chevron that points up while open and down while folded. The goal starts open from 1280px and folded below that, judged when the step opens. After that only the Learner changes it, and the choice isn't saved.
- **Numbers:** traffic, response time, errors and total cost.
- **Details:** the selected Component, only while one is selected. A cache's has a choice group for its time to live, between its figures and its buttons. Without it, the clear area takes its place.
- **Controls:** the result message has room for two lines, so a new message rarely changes the panel's height. When a run finishes with a next step to go to, a plain button sits beside the message in the same row, within the same reserved height.
- **Clear area:** the part of the mat that no panel's row or column takes up.
- A panel that is too tall for its place scrolls inside itself. The panels at the top and bottom take at most 30% and 35% of the window's height, so the middle keeps some room.
- Below 1024px, only the steps panel, title and note are left, with a message asking for a wider screen and no fold button. The design is kept.

**See-through panels** are for the mat only. They have a `--color-panel` fill, a `--stroke-line` outline in `--color-line-strong` and `--radius-panel`, with no toy edge, blur or shadow. `--panel-opacity` is 90%. Text needs at least 88% to stay readable with a Component or connection behind it, which the contrast script checks. Buttons on a panel keep their solid fill.

**Course Map:** a full-width mat with Chapters as toys along one path. From 1024px it runs across in rows of three and turns back at each end, so the second row runs from right to left. Below that it runs down. A Chapter toy is up to `--chapter-toy-width` wide and shows a step marker for each step. "Coming soon" Chapters are flat dashed outlines without an edge. Below the mat, "Your progress" sits straight on the page with the export, import and reset buttons in a row, then a line for the result.

The mat has no edges, and it pans instead of scrolling:

- Dragging an empty spot moves the mat and its dots with the pointer. There is no zoom.
- The design starts in the middle of the clear area, and stays there until the Learner pans, or selects, focuses, moves or adds a Component.
- Panning stops while at least one whole Component is still in the clear area.
- A Component that is selected, focused, moved or added slides into the clear area over `--motion-move`, only as far as it has to. With reduced motion it jumps.
- When the window changes size, whatever is in the middle of the clear area stays there. Opening or closing a panel moves nothing, unless it would cover the Component last slid into view.
- Dragging a part from its button lifts it at full size under the pointer, above every panel. Dropped on the mat, it snaps to the nearest cell and is selected. Dropped on a panel, or let go with Escape, it adds nothing.
- Clicking a part, or pressing Enter or Space on it, adds it to a free spot in the clear area.
- Clicking an empty spot or pressing Escape cancels a connection being made. Otherwise it clears the selection.

Components snap to `--mat-cell`. A Component is `--toy-size` square, which is four cells, with at least two free cells between neighbours. On the button that adds it, it is `--toy-size-small`. Stack elements with `--layer-*` only.

## Components on the mat

- **Shape:** a front-facing, simple silhouette with a `--stroke-toy` outline in `--color-outline`, a flat body colour and a toy edge.
- **Character:** a small face, two dot eyes and a mouth, whose expression follows the load state. Only the face, sweat and gauge react.
- **Labels:** the name sits below in `--font-display`. The gauge shows load by fill level.
- **Connections:** `--stroke-toy` lines in `--color-ink`, with rounded corners and an arrowhead showing direction.
- **Requests:** small round beads in `--accent` with an outline. A failed request becomes a cross and drops off the line.
- **Selection:** the focus ring around a page-coloured tile, plus the Component's details in their panel. Focus alone is the ring without the tile.

## Controls

- **Main button:** accent fill, `--color-on-bright` text, `--accent-edge` edge. Names the action: "Run traffic", not "Submit".
- **Plain button:** page fill, `--stroke-control` border and edge in `--color-line-strong`.
- **Quiet button:** text only, underlined, for actions such as "Skip the Warm-up".
- **Unavailable button:** use `aria-disabled`, not `disabled`, so keyboard focus isn't lost when it becomes unavailable.
- **Destructive button:** a plain button with `--color-danger-text` text. It always asks for confirmation. An action that can be undone, such as removing a Component, uses a plain button instead.
- **Field:** flat, `--stroke-control` border in `--color-line-strong`, visible label above, error below in `--color-danger-text`.
- **Checkbox:** `--icon-lg` with `--radius-inline`. Ticked, it has an accent fill and a tick. Its label sits beside it and can be pressed too.
- **Step marker:** a `--step-marker-size` circle holding the step's number. A finished step has an accent fill and a tick. A step that isn't open yet has a dashed border, and its name isn't a link.
- **Stars:** `--icon-lg`, always three in a row or list. An earned Star has a `--color-star` fill and a `--color-outline` outline; an unearned one is an empty `--color-line-strong` outline. The number is always in text beside them.
- **Verdict:** a tick or cross and a word, "Met" or "Missed", in `--state-calm-text` or `--state-overloaded-text`, followed by the measured value. The Budget's says "Within budget" or how far over it is.
- **Choice group** (every setting, and a cache's time to live): plain buttons in a row, with `--space-6` at each side to leave room for the tick. The selected one has an accent fill, a tick, and sits pressed down. They are radio buttons underneath, so arrow keys move between them.
- **Settings:** a quiet button beside the "Course map" link, or beside the Course Map's title. It opens one panel, `--settings-width` wide, at the top right over any screen. It has a page fill, a `--stroke-control` outline and `--radius-panel`, with no backdrop, so each change shows on the screen behind it. Escape, "Close" or a press outside closes it.
- **Dialog:** page fill, a `--stroke-control` outline and `--radius-panel`, up to `--dialog-width` wide, over the flat `--color-backdrop`. Reserve it for confirmations. It asks a question, says what will be lost, then offers "Cancel", which has focus first, and a destructive button that names the action.
- **Focus:** `outline: 3px solid var(--color-ink); outline-offset: 3px` on every focusable element.

## Motion

Motion shows cause and effect: a press, a move, traffic flowing, a result.

- Pressing uses `--motion-press`. Moving and opening use `--motion-move` with `--ease-out`.
- `--motion-celebrate` with `--ease-bounce` is for one moment only: Stars landing after a beaten Challenge.
- `--motion-travel` is how long a bead takes to cross a connection, and `--motion-fall` how long a dropped request takes to fall. Drawing code copies both in `src/artwork/measures.ts`, along with the sizes it calculates with.
- Content appears in place, without entrance animation.
- With reduced motion, the tokens drop to zero. Travelling beads are replaced by a live request count on each connection, and faces change without shaking.

## Videos

- Render at 1920 by 1080 in light mode with the `bubblegum` theme, importing the same tokens and artwork as the app.
- Set the action on the mat, filling the frame. Draw Components at 2 to 3 times `--toy-size`.
- Use the `x-large` text size, with no text under 40px in the frame, and keep the bottom 160px clear for captions.
- Above a Component, show the one or two live numbers that the narration talks about, in `--font-display`. Round them to tens so they can be read, except times under 100 ms.
- In a lesson, a video has `--radius-panel`, the browser's own controls and captions that start switched on. It never starts by itself. A caption below says what to notice.
- Show one idea at a time, and hold each new label for at least 2 seconds.

## Words

- Use glossary terms exactly, in lower case inside interface sentences: "Beat the challenge".
- Be direct and light. Let the toys be funny; keep instructions plain.
- When something fails, say what happened and what to try: "The waiting line for the server filled up, so 312 requests were dropped. Try sharing the traffic."
- Failure is part of learning. Describe the design, never the Learner: "This design is over budget."
