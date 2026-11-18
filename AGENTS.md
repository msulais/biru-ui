# AGENTS.md

## Commands

- `bun run dev` — Start the Vite dev server.
- `bun run build` — Type-check (`tsc`) and build for production (`vite build`).
- `bun run preview` — Preview the production build.

## Code Style

- Use TypeScript with `erasableSyntaxOnly` and `verbatimModuleSyntax` (`import type` for types; `as const` objects instead of `enum`).
- Indent with **tabs**, never spaces.
- **No semicolons** unless syntactically required.
- **Always use curly brackets `{ ... }`** for blocks (`if`, `else`, `for`, `while`, `try`, `catch`, `finally`), with `else`, `else if`, `catch`, and `finally` on a new line. Arrow functions are an exception (e.g. `.forEach(v => isTrue && arr.push(v))`).
- Keep code lines under 100 characters (long strings are an exception).
- Maximize CSS selectors (attributes, pseudo-classes, combinators, structural selectors) instead of relying only on classes.
- Order every CSS class name alphabetically.
- Prefer design tokens and CSS variables from `src/styles/variables.scss` (colors, typography, transitions, shadows); use custom values only when no token exists.

## Testing & Documentation

- Test and document every change (via markdown docs or code comments).
- Skip self-explanatory comments. Comment only exported symbols, public methods, or non-obvious internal logic.
- Keep `AGENTS.md` explanations simple and concise — avoid unnecessary words.
