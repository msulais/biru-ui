# AGENTS.md

## Code Style

- Use TypeScript with `erasableSyntaxOnly` and `verbatimModuleSyntax` (`import type` for types; `as const` objects instead of `enum`).
- Indent with **tabs**, never spaces.
- **No semicolons** unless syntactically required.
- **Always use curly brackets `{ ... }`** for blocks (`if`, `else`, `for`, `while`, `try`, `catch`, `finally`), with `else`, `else if`, `catch`, and `finally` on a new line. Arrow functions are an exception (e.g. `.forEach(v => isTrue && arr.push(v))`).
- Keep code lines under 100 characters (long strings are an exception).
- Maximize CSS selectors (attributes, pseudo-classes, combinators, structural selectors) instead of relying only on classes.
- Order every CSS class name alphabetically.
- Use `rem` instead of `px` (keep `px` for borders and lines). Base measurements on `0px`, `2px`, `4px`, and multiples of `4px` (`4x`) in `px` before converting to `rem` (`1rem = 16px`).
- Prefer design tokens and CSS variables from `src/components/config/config.scss` (colors, typography, transitions, shadows); use custom values only when no token exists.
- Do not set `transition-timing-function: var(--br-config-transition-spring)`; it is already applied to `.br:config` descendants in `src/components/config/config.scss`.
- Keep control `font-size` at `var(--br-config-font-size-control)` (`14px` compact / `16px` comfortable) even for `size="small"`; do not shrink control text below `14px`. Use `var(--br-config-font-size-caption)` (`12px` compact / `14px` comfortable) for auxiliary/meta UI (tooltips, shortcuts, captions).
- Do not lower icon opacity (`opacity < 1` or translucent `rgba(...)` `fill`/`color`) independently of text; icons should inherit `currentColor` from their surrounding text color (excluding hidden `opacity: 0` states and muted/disabled states where text is also dimmed).
- Use standard `aria-*` attributes for accessible states, roles, and properties, and target them in CSS when no native pseudo-class applies.
- Function components using `State.effect()`, `.subscribe()`, `State.onCleanup()`, or `BrContext.current()` must be passed to `children` as `() => ComponentChild` (return a factory `(props) => () => ...`, or wrap as `() => Comp(props)`) so `State.scope()` disposes them on unmount.

## Testing & Documentation

- Use `bun` instead of `npm` (and `bunx` instead of `npx`) for running scripts and CLI commands.
- Test and document every change (via markdown docs or code comments).
- Keep `docs/` example-focused for package users; put internal mechanics and agent-facing reference docs in `agents-docs/`:
  - `agents-docs/state-scope-and-children.md` — `State.scope()`, `mountChildSlot()`, and function-child patterns
  - `agents-docs/styles-pipeline.md` — SCSS → `*.css.ts` generation and `injectStyle()` layers
  - `agents-docs/lifecycle-defaults-context.md` — `BrComponent` lifecycle, `DefaultsMap`, `BrContext`, and `BrConfig` overlays
  - `agents-docs/comment-ranges.md` — Comment-anchored multi-node primitives (`BrFragment`, `BrIf`, `BrFor`, `BrViews`)
  - `agents-docs/testing.md` — `_mock-dom.ts` unit tests vs Playwright E2E tests
  - `agents-docs/demo.md` — Interactive demo app architecture and page authoring
- Always update the demo (`src/demo/`) whenever a new component is added or an existing component changes. The demo must stay up to date.
- Skip self-explanatory comments. Comment only exported symbols, public methods, or non-obvious internal logic.
- When updating the package version, keep `package.json` and `jsr.json` at the same version.
- Keep `AGENTS.md` explanations simple and concise — avoid unnecessary words.
