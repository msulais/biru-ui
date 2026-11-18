# AGENTS.md

## Commands

- `bun run dev` — Start the Vite development server.
- `bun run build` — Type-check (`tsc`) and build for production (`vite build`).
- `bun run preview` — Preview the production build.

## Code Style

- Use TypeScript with `erasableSyntaxOnly` and `verbatimModuleSyntax` (`import type` for types; `as const` objects instead of `enum`).
- Always indent with **tabs**\, never spaces.
- **No semicolons** unless syntactically necessary.
- **Always use curly brackets `{ ... }`** for all blocks (`if`, `else`, `for`, `while`, `try`, `catch`, `finally`), with `else`, `else if`, `catch`, and `finally` on a new line. Function are an exception (e.g. `.forEach(v => isTrue && arr.push(v))`).
- Maximize the use of CSS selectors (attributes, pseudo-classes, combinators, structural selectors, etc.) — don't just use classes for everything.
- Always prefer design tokens and CSS variables from `src/styles/variables.scss` (colors, typography, transitions, shadows, etc); only use custom styling when no suitable token exists.

## Testing & Documentation

- Every change must be tested and documented (via markdown docs or code comments).
- Don't comment things that are already self-explanatory. Focus comments on exported functions, classes, types, public methods, or variables used outside the file, or internal logic that isn't clear enough — skip noisy comments inside classes/functions and on private members.
