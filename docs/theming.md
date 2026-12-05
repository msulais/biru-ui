# Theming & CSS Variables (`src/components/config.scss` & `src/enums/css-variables.ts`)

Scoped `.br:config` design tokens and base resets imported by `BrConfig` (`src/components/config.ts`), driven by attributes on `<div class="br:config">` and OS preference media queries, alongside matching TypeScript token constants in `src/enums/css-variables.ts`.

## `BrConfig` Scoping & Multi-Framework Isolation

All `--g-*` CSS custom properties and base resets are scoped strictly to `.br:config` (zero `:root` rules and zero global element resets), so Biru UI islands can be embedded in multi-framework pages such as AstroJS without affecting sibling frameworks or host styles.

- Wrap styled Biru UI subtrees in `new BrConfig({ ... }, [...])` (which renders `<div class="br:config">`).
- Multiple `BrConfig` islands can coexist independently on one page, and `BrConfig` scopes can be nested (for example, a dark preview section inside a light app).
- Top Layer overlays (`BrPopover`, `BrMenu`, `BrTooltip`, `BrColorPicker`, `BrDatePicker`, `BrTimePicker`, `BrDialog`, `BrDrawer`, and `BrImage` previews) automatically resolve and mount inside their enclosing/active `BrConfig` container (unless overridden via `options.container`) so scoped themes, motion settings, and token overrides inherit seamlessly.

## Config Attributes

Managed automatically by `BrConfig` options (or set directly on `.br:config`):

- **`br:theme="system | light | dark"`**
	- Defaults to light tokens (`-light`).
	- Switches active color and shadow tokens (`--g-color-background`, `--g-color-surface`, `--g-color-surface-layer`, `--g-color-on-surface`, `--g-color-accent`, `--g-color-on-accent`, `--g-color-error`, `--g-color-on-error`, `--g-color-border-surface`, `--g-color-border-elevated`, and `--g-shadow-1`..`--g-shadow-5`) to `-dark` when `br:theme="dark"`, or when `br:theme="system"` and `@media (prefers-color-scheme: dark)` matches.
	- Explicitly sets `light` tokens for `br:theme="light"` (and `br:theme="system"` under `prefers-color-scheme: light`) so nested `BrConfig` instances can override a dark ancestor.
- **`br:animation="system | on | off"`**
	- Controls `--g-duration-transition` (default `.2s`).
	- Resolves to `0s` when `br:animation="off"`, or when `br:animation="system"` and `@media (prefers-reduced-motion: reduce)` matches.
	- Explicitly restores `.2s` for `br:animation="on"` (and `br:animation="system"` under `prefers-reduced-motion: no-preference`) for nested overrides.
- **`br:background="false"`**
	- `.br:config` paints `background-color: rgb(var(--g-color-background))` by default (`background: true`).
	- Pass `background: false` to `BrConfig` (setting `br:background="false"`) for a transparent container background.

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
- `--g-color-surface-layer` (`--g-color-surface-layer-light`: `255, 255, 255, 0.86`, `--g-color-surface-layer-dark`: `255, 255, 255, 0.06`) — RGBA channel list used with `rgba(var(--g-color-surface-layer))` for stackable `BrCard` (`variant="elevated"`) surfaces while `--g-color-surface` stays opaque for overlays and inputs.
- `--g-color-accent`, `--g-color-on-accent` (`-light`, `-dark`)
- `--g-color-error`, `--g-color-on-error` (`-light`, `-dark`)
- `--g-color-border-surface` (`-light`: `15, 23, 42, 0.1`, `-dark`: `0, 0, 0, 0.28`) — RGBA channel list used with `rgba(var(--g-color-border-surface))` for resting layout surfaces (`Card`, `Drawer`, demo containers).
- `--g-color-border-elevated` (`-light`: `15, 23, 42, 0.14`, `-dark`: `0, 0, 0, 0.44`) — RGBA channel list used with `rgba(var(--g-color-border-elevated))` for floating overlays (`Popover`, `Menu`, `ComboBox`, `Dialog`, `Tooltip`, slider tooltip). Pair surface borders with `background-clip: padding-box` so translucent black dark-mode strokes blend against the canvas behind the surface rather than its `#2B2B2B` fill.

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
	- `--g-transition-spring`: `cubic-bezier(.25, 0, 0, 1)` (applied to `.br:config` descendants as `transition-timing-function` in `src/components/config.scss`; do not declare it manually)
	- `--g-transition-spring-bounce`: `cubic-bezier(.25, 0, 0, 2)`
	- `--g-transition-spring-inverse`: `cubic-bezier(1, 0, 0.75, 1)`
	- `--g-transition-spring-bounce-inverse`: `cubic-bezier(1, -1, 0.75, 1)`
- **Duration**:
	- `--g-duration-transition`: `.2s` (`0s` when animations are disabled)
- **Shadows**:
	- `--g-shadow-1`..`--g-shadow-5` (aliases `--g-shadow-light-1`..`5` or `--g-shadow-dark-1`..`5` based on active theme)

## TypeScript Token Constants (`src/enums/css-variables.ts`)

Use these `as const` objects when referencing global CSS custom properties in TypeScript:

- `Colors`: `Background`, `Surface`, `SurfaceLayer`, `OnSurface`, `Accent`, `OnAccent`, `Error`, `OnError`, `BorderSurface`, `BorderElevated` (returns `var(--g-color-*)` RGB triplets or RGBA channels for composing `rgb(${Colors.Accent})`, `rgba(${Colors.Accent}, 0.5)`, `rgba(${Colors.SurfaceLayer})`, or `rgba(${Colors.BorderSurface})`)
- `Durations`: `Transition`
- `FontFamilies`: `SansSerif`, `Monospace`
- `FontSizes`: `S`, `XS`, `XXS`, `M`, `XM`, `XXM`, `L`, `XL`, `XXL`, `D`, `XD`, `XXD`
- `Shadows`: `Shadow1`..`Shadow5`
- `Transitions`: `Spring`, `SpringBounce`, `SpringInverse`, `SpringBounceInverse`

## Auto Accent & Color Contrast Utilities (`src/components/_color.ts`)

Pass any seed color (`#hex`, `rgb(...)`, `hsl(...)`, or `RgbColor`) to `BrConfig`'s `accent` option to automatically derive WCAG-contrasted light and dark accent tokens:

```ts
const app = new BrConfig({
	theme: BrConfig.Theme.System,
	accent: '#10b981',
}, [...])
```

- `generateAccentPalette(seed, minContrast = 10)` derives `{ light, onLight, dark, onDark }` (targeting `>= 10:1` contrast against white for light mode and black for dark mode) and sets `--g-color-accent-light`, `--g-color-on-accent-light`, `--g-color-accent-dark`, and `--g-color-on-accent-dark` on the `.br:config` host.
- Individual color helpers are also exported: `colorLuminance()`, `colorContrastRatio()`, `colorContrastPercentage()`, `generateColorAccent()`, `generateAccentPalette()`, and `type AccentPalette`.

## Runtime Style Injection & JSR Compatibility

- SCSS sources in `src/components/*.scss` are compiled to TypeScript modules (`*.css.ts`) via `node scripts/build-styles.mjs` (`bun run build:styles`), and kept up to date automatically during `vite` dev.
- `src/components/config.css.ts` is injected in the `base` layer (`br:components:config`), while all other component stylesheets are injected in the `component` layer through `injectStyle()` ([`src/utils/styles.ts`](../src/utils/styles.ts)), preserving `base` → `component` → user stylesheet cascade order and returning `false` cleanly in non-DOM environments.
