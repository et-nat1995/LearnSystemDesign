## Commits

- Trace every commit to a GitHub issue. If the work has no issue, create one before committing.
- Write the subject as `type(#issue): what happened`, for example `feat(#2): show the server overloading`. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
- Keep each commit to about 150-200 changed lines, and split larger work into commits that each make sense alone. Generated files such as lockfiles don't count towards the size.

## UI

Before building or changing anything visual (screens, controls, Simulator artwork, videos) or writing interface text, read `docs/design/style-guide.md`. Take every visual value from `src/styles/tokens.css`.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues on `et-nat1995/LearnSystemDesign`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
