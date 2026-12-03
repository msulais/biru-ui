# Theming & CSS Variables (`src/styles/variables.scss` & `src/enums/css-variables.ts`)

Global `:root` design tokens imported by `src/main.ts`, driven by attributes on `<html>` (`:root`) and OS preference media queries, alongside matching TypeScript token constants in `src/enums/css-variables.ts`.

## Root Attributes

Set on `<html>` (for example `<html lang="en" br:theme="system" br:animation="system">`):

- **`br:theme="system | light | dark"`**
	- Defaults to light tokens (`-light`).
	- Switches active color, border, and shadow tokens (`--g-color-background`, `--g-color-surface`, `--g-color-on-surface`, `--g-color-accent`, `--g-color-on-accent`, `--g-color-error`, `--g-color-on-error`, `--g-border-surface`, `--g-border-elevated`, and `--g-shadow-1`..`--g-shadow-5`) to `-dark` when `br:theme="dark"`, or when `br:theme="system"` and `@media (prefers-color-scheme: dark)` matches.
- **`br:animation="system | on | off"`**
	- Controls `--g-duration-transition` (default `.25s`).
	- Resolves to `0s` when `br:animation="off"`, or when `br:animation="system"` and `@media (prefers-reduced-motion: reduce)` matches.

## CSS Variables

### Colors

All color tokens store comma-separated RGB channels (for example `37, 99, 235`) for use with `rgb(var(--g-color-*))` or `rgba(var(--g-color-*), <alpha>)` so callers can specify dynamic opacity:

```css
.card {
	background-color: rgb(var(--g-color-surface));
	color: rgb(var(--g-color-on-surface));
	border: 1px solid rgba(var(--g-color-accent), 0.25);
}
```

- `--g-color-background` (`--g-color-background-light`, `--g-color-background-dark`)
- `--g-color-surface`, `--g-color-on-surface` (`-light`, `-dark`)
- `--g-color-accent`, `--g-color-on-accent` (`-light`, `-dark`)
- `--g-color-error`, `--g-color-on-error` (`-light`, `-dark`)

### Typography

- **Font sizes**:
	- `--g-font-size-s` (`0.75rem` / `12px`)
	- `--g-font-size-xs` (`0.875rem`)
	- `--g-font-size-xxs` (`1rem` / `16px`)
	- `--g-font-size-m` (`1.125rem`)
	- `--g-font-size-xm` (`1.25rem`)
	- `--g-font-size-xxm` (`1.5rem`)
	- `--g-font-size-l` (`1.75rem`)
	- `--g-font-size-xl` (`2rem`)
	- `--g-font-size-xxl` (`2.25rem`)
	- `--g-font-size-d` (`2.75rem`)
	- `--g-font-size-xd` (`3.25rem`)
	- `--g-font-size-xxd` (`3.75rem`)
- **Font families**:
	- `--g-font-family-sans-serif` (`'Figtree'`, sans-serif stack)
	- `--g-font-family-monospace` (`'Google Sans Code'`, monospace stack)

### Transitions, Duration, Shadows & Borders

- **Transitions**:
	- `--g-transition-spring`: `cubic-bezier(.25, 0, 0, 1)` (applied globally as `transition-timing-function` in `src/styles/global.scss`; do not declare it manually)
	- `--g-transition-spring-bounce`: `cubic-bezier(.25, 0, 0, 2)`
	- `--g-transition-spring-inverse`: `cubic-bezier(1, 0, 0.75, 1)`
	- `--g-transition-spring-bounce-inverse`: `cubic-bezier(1, -1, 0.75, 1)`
- **Duration**:
	- `--g-duration-transition`: `.25s` (`0s` when animations are disabled)
- **Shadows**:
	- `--g-shadow-1`..`--g-shadow-5` (aliases `--g-shadow-light-1`..`5` or `--g-shadow-dark-1`..`5` based on active theme)
- **Borders**:
	- `--g-border-surface` (aliases `--g-border-surface-light`: `rgba(15, 23, 42, 0.1)` or `--g-border-surface-dark`: `rgba(0, 0, 0, 0.28)`): resting layout surfaces (`Card`, `Drawer`, demo containers).
	- `--g-border-elevated` (aliases `--g-border-elevated-light`: `rgba(15, 23, 42, 0.14)` or `--g-border-elevated-dark`: `rgba(0, 0, 0, 0.44)`): floating overlays (`Popover`, `Menu`, `ComboBox`, `Dialog`, `Tooltip`, slider tooltip).
	- Pair surface borders with `background-clip: padding-box` so translucent black dark-mode strokes blend against the canvas behind the surface rather than its `#2B2B2B` fill.

## TypeScript Token Constants (`src/enums/css-variables.ts`)

Use these `as const` objects when referencing global CSS custom properties in TypeScript:

- `Borders`: `Surface`, `Elevated` (returns `var(--g-border-*)`)
- `Colors`: `Background`, `Surface`, `OnSurface`, `Accent`, `OnAccent`, `Error`, `OnError` (returns `var(--g-color-*)` RGB triplets for composing `rgb(${Colors.Accent})` or `rgba(${Colors.Accent}, 0.5)`)
- `Durations`: `Transition`
- `FontFamilies`: `SansSerif`, `Monospace`
- `FontSizes`: `S`, `XS`, `XXS`, `M`, `XM`, `XXM`, `L`, `XL`, `XXL`, `D`, `XD`, `XXD`
- `Shadows`: `Shadow1`..`Shadow5`
- `Transitions`: `Spring`, `SpringBounce`, `SpringInverse`, `SpringBounceInverse`

## Runtime Style Injection & JSR Compatibility

- SCSS sources in `src/styles/*.scss` and `src/components/*.scss` are compiled to TypeScript modules (`*.css.ts`) via `node scripts/build-styles.mjs` (`bun run build:styles`), and kept up to date automatically during `vite` dev.
- Each generated `*.css.ts` module registers its compiled CSS once in `document.head` through `injectStyle()` ([`src/utils/styles.ts`](../src/utils/styles.ts)), preserving `base` → `component` → user stylesheet cascade order and returning `false` cleanly in non-DOM environments.
