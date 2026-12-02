# Theming & CSS Variables (`src/styles/variables.scss` & `src/enums/css-variables.ts`)

Global `:root` design tokens imported by `src/main.ts`, driven by attributes on `<html>` (`:root`) and OS preference media queries, alongside matching TypeScript token constants in `src/enums/css-variables.ts`.

## Root Attributes

Set on `<html>` (for example `<html lang="en" data-theme="system" data-animation="system">`):

- **`data-theme="system | light | dark"`**
	- Defaults to light tokens (`-light`).
	- Switches active color and shadow tokens (`--g-color-background`, `--g-color-surface`, `--g-color-on-surface`, `--g-color-accent`, `--g-color-on-accent`, `--g-color-error`, `--g-color-on-error`, and `--g-shadow-1`..`--g-shadow-5`) to `-dark` when `data-theme="dark"`, or when `data-theme="system"` and `@media (prefers-color-scheme: dark)` matches.
- **`data-animation="system | on | off"`**
	- Controls `--g-duration-transition` (default `.25s`).
	- Resolves to `0s` when `data-animation="off"`, or when `data-animation="system"` and `@media (prefers-reduced-motion: reduce)` matches.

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

### Transitions, Duration & Shadows

- **Transitions**:
	- `--g-transition-spring`: `cubic-bezier(.25, 0, 0, 1)` (applied globally as `transition-timing-function` in `src/styles/global.scss`; do not declare it manually)
	- `--g-transition-spring-bounce`: `cubic-bezier(.25, 0, 0, 2)`
	- `--g-transition-spring-inverse`: `cubic-bezier(1, 0, 0.75, 1)`
	- `--g-transition-spring-bounce-inverse`: `cubic-bezier(1, -1, 0.75, 1)`
- **Duration**:
	- `--g-duration-transition`: `.25s` (`0s` when animations are disabled)
- **Shadows**:
	- `--g-shadow-1`..`--g-shadow-5` (aliases `--g-shadow-light-1`..`5` or `--g-shadow-dark-1`..`5` based on active theme)

## TypeScript Token Constants (`src/enums/css-variables.ts`)

Use these `as const` objects when referencing global CSS custom properties in TypeScript:

- `Colors`: `Background`, `Surface`, `OnSurface`, `Accent`, `OnAccent`, `Error`, `OnError` (returns `var(--g-color-*)` RGB triplets for composing `rgb(${Colors.Accent})` or `rgba(${Colors.Accent}, 0.5)`)
- `Durations`: `Transition`
- `FontFamilies`: `SansSerif`, `Monospace`
- `FontSizes`: `S`, `XS`, `XXS`, `M`, `XM`, `XXM`, `L`, `XL`, `XXL`, `D`, `XD`, `XXD`
- `Shadows`: `Shadow1`..`Shadow5`
- `Transitions`: `Spring`, `SpringBounce`, `SpringInverse`, `SpringBounceInverse`
