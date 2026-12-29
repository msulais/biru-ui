# Theming & CSS Variables (`src/components/config/config.scss` & `BrConfig.Tokens`)

Scoped `.br:config` design tokens and base resets imported by `BrConfig` (`src/components/config/config.ts`), driven by attributes on `<div class="br:config">` and OS preference media queries, alongside matching TypeScript token constants on `BrConfig.Tokens`.

## `BrConfig` Scoping & Multi-Framework Isolation

All `--br-config-*` CSS custom properties and base resets are scoped strictly to `.br:config` (zero `:root` rules and zero global element resets), so Biru UI islands can be embedded in multi-framework pages such as AstroJS without affecting sibling frameworks or host styles.

- Always wrap everything in `new BrConfig({ ... }, [...])` as the root (rendering `<div class="br:config">`) when using Biru UI's built-in components, unless you are implementing your own design using only `BrComponent` and `BrElement`.
- Multiple `BrConfig` islands can coexist independently on one page, and `BrConfig` scopes can be nested (for example, a dark preview section inside a light app).
- Top Layer overlays (`BrPopover`, `BrMenu`, `BrTooltip`, `BrColorPicker`, `BrDatePicker`, `BrTimePicker`, `BrDialog`, `BrDrawer`, and `BrImage` previews) automatically resolve and mount inside their enclosing/active `BrConfig` container (unless overridden via `options.container`) so scoped themes, motion settings, and token overrides inherit seamlessly.

## Config Attributes

Managed automatically by `BrConfig` options (or set directly on `.br:config`):

- **`br:theme="system | light | dark"`**
	- Defaults to light tokens (`-light`).
	- Switches active color and shadow tokens (`--br-config-color-background`, `--br-config-color-surface`, `--br-config-color-surface-layer`, `--br-config-color-on-surface`, `--br-config-color-accent`, `--br-config-color-on-accent`, `--br-config-color-error`, `--br-config-color-on-error`, `--br-config-color-border-surface`, `--br-config-color-border-elevated`, and `--br-config-shadow-1`..`--br-config-shadow-5`) to `-dark` when `br:theme="dark"`, or when `br:theme="system"` and `@media (prefers-color-scheme: dark)` matches.
	- Explicitly sets `light` tokens for `br:theme="light"` (and `br:theme="system"` under `prefers-color-scheme: light`) so nested `BrConfig` instances can override a dark ancestor.
- **`br:animation="system | on | off"`**
	- Controls `--br-config-duration-transition` (default `.2s`).
	- Resolves to `0s` when `br:animation="off"`, or when `br:animation="system"` and `@media (prefers-reduced-motion: reduce)` matches.
	- Explicitly restores `.2s` for `br:animation="on"` (and `br:animation="system"` under `prefers-reduced-motion: no-preference`) for nested overrides.
- **`br:density="auto | compact | comfortable"`**
	- Defaults to `auto`, which detects touch/coarse-pointer devices via `@media (pointer: coarse)` (exposed reactively through `config.isCurrentDensityComfortable`).
	- Set `density: BrConfig.Density.Comfortable` or `BrConfig.Density.Compact` to force a specific density regardless of pointer type.
	- Switches active density tokens (`--br-config-font-size-caption`, `--br-config-font-size-control`, `--br-config-radius-*`, and `--br-config-space-*`) between `-compact` and `-comfortable` directly on `.br:config`, while components with additional component-specific density rules (such as custom track or icon dimensions) use `src/components/_density.scss` mixins (`density.compact` / `density.comfortable`). Both preserve clean nested `BrConfig` inheritance.
- **`br:direction="auto | ltr | rtl"`** & **`dir="ltr | rtl"`**
	- Defaults to `auto`, which resolves `dir` from the active `locale` (`Locale.dir` or BCP 47 RTL language/script detection, e.g. `arSA` → `dir="rtl"`).
	- Set `direction: BrConfig.Direction.Rtl` or `BrConfig.Direction.Ltr` to force a writing direction explicitly regardless of `locale`, including in nested `BrConfig` scopes.
	- Exposed reactively via `config.currentDirection` (`'ltr' | 'rtl'`) and `config.isCurrentDirectionRtl` (`boolean`), and automatically inherited by Top Layer overlays mounted inside `.br:config`.
- **`br:background="false"`**
	- `.br:config` paints `background-color: rgb(var(--br-config-color-background))` by default (`background: true`).
	- Pass `background: false` to `BrConfig` (setting `br:background="false"`) for a transparent container background.

## Reactive Getters, Change Listeners & Descendant Context

`BrConfig` exposes both reactive getters (which auto-track inside `State.effect()` / `State.computed()`) and change listeners for all effective resolved values (including OS media-query changes for `system` / `auto` modes):

- **Getters**: `currentTheme` (`'light' | 'dark'`), `isCurrentThemeLight`, `currentAnimation` (`'on' | 'off'`), `isCurrentAnimationOn`, `currentDensity` (`'compact' | 'comfortable'`), `isCurrentDensityComfortable`, `currentDirection` (`'ltr' | 'rtl'`), `isCurrentDirectionRtl`, `currentBackground` (`boolean`), `currentAccent` (`RgbColor | undefined`), `currentLocale` (`Locale`), `snapshot` (`BrConfigSnapshot`), and `transitionDuration(duration?)`.
- **Declarative listener options** (automatically cleaned up when `BrConfig.remove()` runs): `onThemeChange`, `onAnimationChange`, `onDensityChange`, `onDirectionChange`, `onBackgroundChange`, `onAccentChange`, `onLocaleChange`, and `onChange` (receives `BrConfigSnapshot`).
- **Imperative listener methods** (return an unsubscribe function, with optional `immediate = false`): `config.onThemeChange(fn, immediate?)`, `config.onAnimationChange(...)`, `config.onDensityChange(...)`, `config.onDirectionChange(...)`, `config.onBackgroundChange(...)`, `config.onAccentChange(...)`, `config.onLocaleChange(...)`, and `config.onChange(...)`.
- **Descendant access (`BrConfig.current(hint?)`)**: Resolves the active enclosing `BrConfig` instance from the render stack (`onCreate`, `ref`, `effect`, surviving `withoutDefaults()`), from a DOM node/event target `hint`, or from the sole connected root `BrConfig`:

```ts
const child = new BrElement('div', {
	onCreate: () => {
		const config = BrConfig.current()
		const unsub = config?.onThemeChange((theme) => {
			console.log('Effective theme:', theme)
		}, true)
		child.onRemove(() => unsub?.())
	},
})
```

## CSS Variables

### Colors

All color tokens store comma-separated RGB channels (for example `37, 99, 235`) for use with `rgb(var(--br-config-color-*))` or `rgba(var(--br-config-color-*), <alpha>)` so callers can specify dynamic opacity:

```css
.card {
	background-color: rgb(var(--br-config-color-surface));
	color: rgb(var(--br-config-color-on-surface));
	border: 1px solid rgba(var(--br-config-color-accent), 0.25);
}
```

- `--br-config-color-background` (`--br-config-color-background-light`, `--br-config-color-background-dark`)
- `--br-config-color-surface`, `--br-config-color-on-surface` (`-light`, `-dark`)
- `--br-config-color-surface-layer` (`--br-config-color-surface-layer-light`: `255, 255, 255, 0.86`, `--br-config-color-surface-layer-dark`: `255, 255, 255, 0.06`) — RGBA channel list used with `rgba(var(--br-config-color-surface-layer))` for stackable `BrCard` (`variant="elevated"`) surfaces while `--br-config-color-surface` stays opaque for overlays and inputs.
- `--br-config-color-accent`, `--br-config-color-on-accent` (`-light`, `-dark`)
- `--br-config-color-error`, `--br-config-color-on-error` (`-light`, `-dark`)
- `--br-config-color-border` (`var(--br-config-color-on-surface), 0.32`) — RGBA channel list used with `rgba(var(--br-config-color-border))` for standard component borders and dividers (such as `BrTable` borders and column separators), automatically following the active theme's `--br-config-color-on-surface`.
- `--br-config-color-border-surface` (`-light`: `15, 23, 42, 0.1`, `-dark`: `0, 0, 0, 0.28`) — RGBA channel list used with `rgba(var(--br-config-color-border-surface))` for resting layout surfaces (`Card`, `Drawer`, demo containers).
- `--br-config-color-border-elevated` (`-light`: `15, 23, 42, 0.14`, `-dark`: `0, 0, 0, 0.44`) — RGBA channel list used with `rgba(var(--br-config-color-border-elevated))` for floating overlays (`Popover`, `Menu`, `ComboBox`, `Dialog`, `Tooltip`, slider tooltip). Pair surface borders with `background-clip: padding-box` so translucent black dark-mode strokes blend against the canvas behind the surface rather than its `#2B2B2B` fill.

### Typography

- **Font sizes**:
	- `--br-config-font-size-s` (`0.75rem` / `12px`)
	- `--br-config-font-size-xs` (`0.875rem`)
	- `--br-config-font-size-xxs` (`1rem` / `16px`)
	- `--br-config-font-size-m` (`1.125rem`)
	- `--br-config-font-size-xm` (`1.25rem`)
	- `--br-config-font-size-xxm` (`1.5rem`)
	- `--br-config-font-size-l` (`1.75rem`)
	- `--br-config-font-size-xl` (`2rem`)
	- `--br-config-font-size-xxl` (`2.25rem`)
	- `--br-config-font-size-d` (`2.75rem`)
	- `--br-config-font-size-xd` (`3.25rem`)
	- `--br-config-font-size-xxd` (`3.75rem`)
	- `--br-config-font-size-caption` (`0.75rem` / `12px` compact, `0.875rem` / `14px` comfortable; aliases `--br-config-font-size-s` / `--br-config-font-size-xs` with `-compact` / `-comfortable` override pairs for auxiliary/meta UI like tooltips and menu shortcuts)
	- `--br-config-font-size-control` (`0.875rem` / `14px` compact, `1rem` / `16px` comfortable; aliases `--br-config-font-size-xs` / `--br-config-font-size-xxs` with `-compact` / `-comfortable` override pairs for interactive control UI)
- **Font families**:
	- `--br-config-font-family-sans-serif` (system sans-serif stack)
	- `--br-config-font-family-monospace` (system monospace stack)

### Transitions, Duration & Shadows

- **Transitions**:
	- `--br-config-transition-spring`: `cubic-bezier(.25, 0, 0, 1)` (applied to `.br:config` descendants as `transition-timing-function` in `src/components/config/config.scss`; do not declare it manually)
	- `--br-config-transition-spring-bounce`: `cubic-bezier(.25, 0, 0, 2)`
	- `--br-config-transition-spring-inverse`: `cubic-bezier(1, 0, 0.75, 1)`
	- `--br-config-transition-spring-bounce-inverse`: `cubic-bezier(1, -1, 0.75, 1)`
- **Duration**:
	- `--br-config-duration-transition`: `.2s` (`0s` when animations are disabled)
- **Shadows**:
	- `--br-config-shadow-1`..`--br-config-shadow-5` (aliases `--br-config-shadow-light-1`..`5` or `--br-config-shadow-dark-1`..`5` based on active theme)

### Density Tokens (Control Typography, Radius & Space)

All density-adaptive tokens expose `-compact` and `-comfortable` override pairs (e.g. `--br-config-font-size-control-compact` / `--br-config-font-size-control-comfortable`, `--br-config-space-m-compact` / `--br-config-space-m-comfortable`) and automatically follow `br:density` on `.br:config`:

- **Control typography** (`--br-config-font-size-caption`, `--br-config-font-size-control`):
	- `--br-config-font-size-caption`: `var(--br-config-font-size-s)` (`0.75rem` / `12px`) compact / `var(--br-config-font-size-xs)` (`0.875rem` / `14px`) comfortable
	- `--br-config-font-size-control`: `var(--br-config-font-size-xs)` (`0.875rem` / `14px`) compact / `var(--br-config-font-size-xxs)` (`1rem` / `16px`) comfortable

- **Border radius** (`--br-config-radius-*`):
	- `--br-config-radius-none`: `0` (invariant)
	- `--br-config-radius-xs`: `0.125rem` (`2px`) compact / `0.25rem` (`4px`) comfortable
	- `--br-config-radius-s`: `0.25rem` (`4px`) compact / `0.5rem` (`8px`) comfortable
	- `--br-config-radius-m`: `0.5rem` (`8px`) compact / `1rem` (`16px`) comfortable
	- `--br-config-radius-l`: `0.5rem` (`8px`) compact / `1.5rem` (`24px`) comfortable
	- `--br-config-radius-pill`: `0.25rem` (`4px`) compact / `1.25rem` (`20px`) comfortable (bounded pill silhouette for buttons and controls without distorting tall or multi-line elements)
	- `--br-config-radius-full`: `9999px` (invariant, for bounded circular/capsule elements like switches, avatars, and progress tracks)
- **Space** (`--br-config-space-*`, unified for `padding`, `gap`, and control/element sizes):
	- `--br-config-space-xxs`: `0.125rem` (`2px`) compact / `0.25rem` (`4px`) comfortable
	- `--br-config-space-xs`: `0.25rem` (`4px`) compact / `0.5rem` (`8px`) comfortable
	- `--br-config-space-s`: `0.5rem` (`8px`) compact / `0.75rem` (`12px`) comfortable
	- `--br-config-space-m`: `0.75rem` (`12px`) compact / `1rem` (`16px`) comfortable
	- `--br-config-space-l`: `1rem` (`16px`) compact / `1.25rem` (`20px`) comfortable
	- `--br-config-space-xl`: `1.25rem` (`20px`) compact / `1.5rem` (`24px`) comfortable
	- `--br-config-space-xxl`: `1.5rem` (`24px`) compact / `2rem` (`32px`) comfortable
	- `--br-config-space-xxxl`: `2rem` (`32px`) compact / `2.5rem` (`40px`) comfortable
	- `--br-config-space-xxxxl`: `2.5rem` (`40px`) compact / `3rem` (`48px`) comfortable
	- `--br-config-space-xxxxxl`: `3rem` (`48px`) compact / `3.5rem` (`56px`) comfortable

## TypeScript Token Constants (`BrConfig.Tokens`)

Use `BrConfig.Tokens` (from `src/components/config/config.ts`) when referencing scoped `.br:config` CSS custom properties in TypeScript:

- `BrConfig.Tokens.Colors`: `Background`, `Surface`, `SurfaceLayer`, `OnSurface`, `Accent`, `OnAccent`, `Error`, `OnError`, `Border`, `BorderSurface`, `BorderElevated` (returns `var(--br-config-color-*)` RGB triplets or RGBA channels for composing `rgb(${BrConfig.Tokens.Colors.Accent})`, `rgba(${BrConfig.Tokens.Colors.Accent}, 0.5)`, `rgba(${BrConfig.Tokens.Colors.SurfaceLayer})`, `rgba(${BrConfig.Tokens.Colors.Border})`, or `rgba(${BrConfig.Tokens.Colors.BorderSurface})`)
- `BrConfig.Tokens.Durations`: `Transition`
- `BrConfig.Tokens.FontFamilies`: `SansSerif`, `Monospace`
- `BrConfig.Tokens.FontSizes`: `S`, `XS`, `XXS`, `M`, `XM`, `XXM`, `L`, `XL`, `XXL`, `D`, `XD`, `XXD`, `Caption`, `Control`
- `BrConfig.Tokens.Radii`: `None`, `XS`, `S`, `M`, `L`, `Pill`, `Full`
- `BrConfig.Tokens.Shadows`: `Shadow1`..`Shadow5`
- `BrConfig.Tokens.Spaces`: `XXS`, `XS`, `S`, `M`, `L`, `XL`, `XXL`, `XXXL`, `XXXXL`, `XXXXXL`
- `BrConfig.Tokens.Transitions`: `Spring`, `SpringBounce`, `SpringInverse`, `SpringBounceInverse`

## Auto Accent & Color Contrast Utilities (`src/components/_color.ts`)

Pass any seed color (`#hex`, `rgb(...)`, `hsl(...)`, or `RgbColor`) to `BrConfig`'s `accent` option to automatically derive WCAG-contrasted light and dark accent tokens:

```ts
const app = new BrConfig({
	theme: BrConfig.Theme.System,
	accent: '#10b981',
}, [...])
```

- `generateAccentPalette(seed, minContrast = 10)` derives `{ light, onLight, dark, onDark }` (targeting `>= 10:1` contrast against white for light mode and black for dark mode) and sets `--br-config-color-accent-light`, `--br-config-color-on-accent-light`, `--br-config-color-accent-dark`, and `--br-config-color-on-accent-dark` on the `.br:config` host.
- Individual color helpers are also exported: `colorLuminance()`, `colorContrastRatio()`, `colorContrastPercentage()`, `generateColorAccent()`, `generateAccentPalette()`, and `type AccentPalette`.

## Runtime Style Injection & JSR Compatibility

- SCSS sources in `src/components/*.scss` are compiled to TypeScript modules (`*.css.ts`) via `node scripts/build-styles.mjs` (`bun run build:styles`), and kept up to date automatically during `vite` dev.
- `src/components/config/config.css.ts` is injected in the `base` layer (`br:components:config`), while all other component stylesheets are injected in the `component` layer through `injectStyle()` ([`src/utils/styles.ts`](../src/utils/styles.ts)), preserving `base` → `component` → user stylesheet cascade order and returning `false` cleanly in non-DOM environments.
