# Biru UI

[![JSR](https://jsr.io/badges/@biru/biru-ui)](https://jsr.io/@biru/biru-ui)
[![JSR Score](https://jsr.io/badges/@biru/biru-ui/score)](https://jsr.io/@biru/biru-ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/msulais/biru-ui/blob/main/LICENSE)

Biru UI (`@biru/biru-ui`) is a lightweight, zero-VDOM reactive UI library built with vanilla TypeScript, native DOM APIs, fine-grained `State` signals, and SCSS design tokens.

## Why Biru UI

- **Fine-grained reactivity (`State`)**: Minimal `State<T>` containers with `State.batch()`, auto-tracked `State.effect()`, and lazily activated `State.computed()` derivations.
- **Lazy DOM lifecycle (`BrComponent`, `BrElement`)**: Defer DOM node allocation until `.element()` or `.nodes()` is called, bind reactive inline `style` and `events` maps, and clean up listeners and subscriptions automatically on `.remove()`.
- **Zero-wrapper control flow & routing**: `BrFragment`, `BrIf`, `BrFor`, `Router`, `BrView`, `BrViews`, and `createMediaQuery` reconcile DOM ranges between `Comment` markers without wrapper elements that break CSS selectors.
- **Scoped defaults (`<Component>.Default`)**: Stylable components expose comment-anchored `.Default` providers (`BrButton.Default`, `BrInput.Default`, `BrHeading.Default`, etc.) that cascade static or reactive default options down a subtree.
- **Native web platform primitives**: Built directly on the Popover API (`BrPopover`), modal `<dialog>` (`BrDialog`, `BrDrawer`), `field-sizing: content` (`BrMultiLineInput`), History API (`Router`), and standard `aria-*` states.
- **Scoped, zero-config styling & theming**: Compiled component styles and `.br:config` design tokens are automatically injected into `document.head` in `base` → `component` order before your own stylesheets—no SCSS or CSS loader setup required, and safe alongside other frameworks in multi-island setups.
- **Zero runtime dependencies**: Pure TypeScript and standard browser APIs.

## Installation

Install [`@biru/biru-ui`](https://jsr.io/@biru/biru-ui) from JSR using your package manager:

```bash
deno add jsr:@biru/biru-ui
bunx jsr add @biru/biru-ui
npx jsr add @biru/biru-ui
pnpm i jsr:@biru/biru-ui
yarn add jsr:@biru/biru-ui
```

> **Note:** No bundler CSS/SCSS plugin is needed. Importing from `@biru/biru-ui` automatically injects component styles (and `BrConfig` injects base tokens in the `base` layer) into `document.head` via `injectStyle()` before any user `<link rel="stylesheet">` or `<style>` tags.

## Quick Start

1. Always wrap everything in `BrConfig` as the root container and mount it into the DOM so built-in components receive scoped design tokens, base resets, theming, and Top Layer overlay mounting—unless you are building your own design using only `BrComponent` and `BrElement`:

```ts
import { BrButton, BrConfig, State } from '@biru/biru-ui'

function main(): void {
    const root = document.querySelector('#app') ?? document.body
    const count = new State(0)

    const app = new BrConfig({
        theme: BrConfig.Theme.System,
        animation: BrConfig.Animation.System,
    }, [
        new BrButton({
            variant: [BrButton.Variant.Filled],
            size: BrButton.Size.Medium,
            style: {
                'font-size': State.computed(() => `${Math.max(14, 14 + count.value)}px`),
            },
            events: {
                click: () => {
                    count.set(v => v + 1)
                },
            },
        }, ['Count: ', count]),
    ])

    root.append(app.element())
}

main()
```

> **Tip:** Plain `State` values (`string`, `number`, or `BrComponent`) can be passed directly inside a component's `children` array (like `['Count: ', count]`) without `State.computed()`—reactive text and number states update their DOM `Text` node in place.

## Core Concepts

### Reactivity (`State`)

Create reactive values, derive lazy computed signals, track side effects, and batch multiple writes:

```ts
import { State } from '@biru/biru-ui'

const first = new State('Biru')
const last = new State('UI')
const fullName = State.computed(() => `${first.value} ${last.value}`)

const stop = State.effect(() => {
    console.log(fullName.value)
})

State.batch(() => {
    first.set('Hello')
    last.set('World')
})

stop()
```

For objects and arrays, avoid unnecessary copying by mutating `.value` directly in place and calling `.notify()` once after all mutations complete:

```ts
const arr = new State([1, 2, 3])
arr.value.push(100)
arr.value.pop()
arr.notify()
```

### Function Children & Auto-Cleanup

When a function component uses `State.effect()`, `.subscribe()`, `State.onCleanup()`, or `BrContext.current()`, **pass it to `children` as a function (`() => ComponentChild`) instead of calling it eagerly**. Biru UI runs function children lazily inside a `State.scope()` on mount so all effects, subscriptions, and cleanups dispose automatically on unmount (and ambient context is resolved at mount time):

```ts
import { BrButton, BrElement, State } from '@biru/biru-ui'

// No props: pass the function reference directly
const Counter = () => {
    const count = new State(0)
    State.effect(() => console.log(count.value))
    return new BrButton({ events: { click: () => count.set(v => v + 1) } }, ['Count: ', count])
}

// With props: return a factory `(props) => () => ...` (or wrap as `() => Comp(props)`)
const StepCounter = (props: { step: number }) => () => {
    const count = new State(0)
    State.effect(() => console.log(count.value))
    return new BrButton({
        events: { click: () => count.set(v => v + props.step) },
    }, ['Count: ', count])
}

new BrElement('div', {}, [
    Counter,                    // ✅ auto-disposes on unmount
    StepCounter({ step: 5 }),   // ✅ auto-disposes on unmount
    // Counter(),               // ❌ runs outside State.scope() and leaks effect
])
```

See [Function Components with Effects or Subscribers](https://github.com/msulais/biru-ui/blob/main/docs/state.md#function-components-with-effects-or-subscribers) for more patterns.

### Control Flow (`BrIf`, `BrFor`)

Render conditional branches and keyed lists directly between `Comment` markers without wrapper elements:

```ts
import { BrElement, BrFor, BrIf, State } from '@biru/biru-ui'

const items = new State(['Signals', 'Components', 'Router'])

const list = new BrIf(
    State.computed(() => items.value.length > 0),
    {
        fallback: () => [new BrElement('p', {}, ['No items yet.'])],
    },
    [
        new BrElement('ul', {}, [
            new BrFor(items, { key: (item) => item }, (item, index) => (
                new BrElement('li', {}, [
                    State.computed(() => `${index.value + 1}. ${item.value}`),
                ])
            )),
        ]),
    ]
)
```

### Scoped Defaults (`<Component>.Default`)

Share static or reactive defaults across any subtree without extra DOM wrappers:

```ts
import { BrButton } from '@biru/biru-ui'

const toolbar = new BrButton.Default(
    {
        variant: [BrButton.Variant.Tonal],
        size: BrButton.Size.Small,
    },
    {},
    [
        new BrButton({}, ['Save']),
        new BrButton({ variant: [BrButton.Variant.Filled] }, ['Publish']),
    ]
)
```

### Theming & Custom Styles

- Wrap styled UI subtrees in `BrConfig` (`theme`, `animation`, `background`, `accent`) to scope `br:theme="system | light | dark"` and `br:animation="system | on | off"` without touching `:root` or sibling frameworks, or auto-generate WCAG-contrasted light/dark accent tokens from a single seed color (`accent: '#10b981'`).
- Reference scoped `.br:config` tokens in TypeScript with `BrConfig.Tokens` (`Colors`, `FontSizes`, `Shadows`, `Durations`, `FontFamilies`, and `Transitions`), or in CSS via `var(--br-config-*)`:

```css
.my-panel {
    background-color: rgb(var(--br-config-color-surface));
    color: rgb(var(--br-config-color-on-surface));
    border: 1px solid rgba(var(--br-config-color-border-surface));
    box-shadow: var(--br-config-shadow-2);
}
```

- Override tokens on any `BrConfig` instance via `style` (e.g. `style: { '--br-config-color-accent': '16, 185, 129' }`), or nest `BrConfig` scopes for mixed light/dark sections. Because library styles are injected ahead of your own `<link>` and `<style>` tags (`base` → `component` → user stylesheets), your CSS rules take precedence naturally.

## Component Catalog

| Category | Exports |
| --- | --- |
| **Foundations** | `BrComponent`, `BrElement`, `BrConfig`, `BrDefault` (`<Component>.Default`) |
| **Control Flow** | `BrFragment`, `BrIf`, `BrFor` |
| **Layout & Typography** | `BrCard`, `BrToolBar`, `BrTabs`, `BrTab`, `BrTabPanel`, `BrHeading`, `BrIcon` |
| **Actions** | `BrButton`, `BrLink`, `BrLinkButton`, `BrToggleButton` |
| **Form Controls** | `BrCheckBox`, `BrRadioButton`, `BrSwitch`, `BrSlider`, `BrInput`, `BrMultiLineInput`, `BrComboBox`, `BrComboBoxItem`, `BrComboBoxGroup`, `BrColorPickerView`, `BrDatePickerView`, `BrDateInput`, `BrTimeInput` |
| **Overlays & Pickers** | `BrPopover`, `BrTooltip`, `BrMenu`, `BrSubMenu`, `BrMenuItem`, `BrMenuItemCheckBox`, `BrMenuItemRadio`, `BrMenuItemHeader`, `BrMenuItemDivider`, `BrColorPicker`, `BrDatePicker`, `BrTimePicker`, `BrDialog`, `BrDrawer` |
| **Feedback** | `BrCircularProgressIndicator`, `BrLinearProgressIndicator`, `BrSkeleton`, `BrSnackBar` |
| **Media** | `BrImage`, `BrVideo` |
| **Routing** | `Router`, `BrView`, `BrViews`, `createBrowserHistory`, `createHashHistory`, `createMemoryHistory`, `createMediaQuery`, `bindRouterLink` |
| **Theming & Utilities** | `State`, `BrConfig.Tokens`, `Icons`, `injectStyle`, `generateColorAccent`, `generateAccentPalette`, `colorLuminance`, `colorContrastRatio`, `colorContrastPercentage` |
| **Localization** | `enUS`, `idID`, `esES`, `zhCN`, `zhTW`, `jaJP`, `koKR`, `frFR`, `deDE`, `ptBR`, `msMY`, `viVN`, `thTH`, `arSA`, `hiIN`, `itIT`, `ruRU`, `trTR`, `nlNL`, `mergeLocale`, `formatLocaleTemplate` |

## Documentation

- [Reactivity (`State`)](https://github.com/msulais/biru-ui/blob/main/docs/state.md) — Reactive containers, `State.batch()`, `State.effect()`, and lazy `State.computed()`.
- [Routing (`Router`, `BrView`, `BrViews`, `createMediaQuery`)](https://github.com/msulais/biru-ui/blob/main/docs/router.md) — History adapters (`browser`, `hash`, `memory`), query matching, additive/exclusive views, and `BrLink` SPA navigation.
- [Components](https://github.com/msulais/biru-ui/blob/main/docs/components.md) — Lifecycle, scoped defaults, control flow, form controls, overlays, pickers, feedback, and media components.
- [Theming & CSS Variables](https://github.com/msulais/biru-ui/blob/main/docs/theming.md) — Scoped `.br:config` design tokens (`BrConfig`), TypeScript token constants, `br:theme`, `br:animation`, `br:background`, and runtime style injection.
- [Localization (`BrConfig.locale`)](https://github.com/msulais/biru-ui/blob/main/docs/localization.md) — 19 tree-shakeable built-in locale packs, reactive language switching, partial overrides, and JSON template support.
- [Interactive Showcase](https://github.com/msulais/biru-ui/blob/main/docs/demo.md) — Local documentation site (`src/demo/`) with live component playgrounds and API references.

## Local Development

Clone the repository and run the interactive documentation and component showcase locally with [Bun](https://bun.sh/):

```bash
git clone https://github.com/msulais/biru-ui.git
cd biru-ui
bun install
bun run dev
```

### Available Scripts

```bash
bun run dev           # Compile styles & start the Vite dev server
bun run build:styles  # Compile SCSS sources into TypeScript style modules (*.css.ts)
bun run check:styles  # Verify generated *.css.ts modules match their SCSS sources
bun run typecheck     # Type-check without emitting files
bun run test          # Run unit tests (Vitest) and browser E2E tests (Playwright)
bun run build         # Build style modules, type-check, and bundle for production
bun run preview       # Preview the production build
```

## Contributing

Issues and pull requests are welcome on [GitHub](https://github.com/msulais/biru-ui). Before opening a pull request, please run `bun run check:styles`, `bun run typecheck`, and `bun run test` to verify your changes.

## License

MIT © 2026 Muhammad Sulais — see [LICENSE](https://github.com/msulais/biru-ui/blob/main/LICENSE) for details.
