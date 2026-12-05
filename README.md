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
- **Zero-config styling & theming**: Compiled component styles and `:root` design tokens are automatically injected into `document.head` in `base` → `component` order before your own stylesheets—no SCSS or CSS loader setup required.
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

> **Note:** No bundler CSS/SCSS plugin is needed. Importing from `@biru/biru-ui` automatically injects base tokens and component styles into `document.head` via `injectStyle()` before any user `<link rel="stylesheet">` or `<style>` tags.

## Quick Start

1. Set the theme and motion attributes on `<html>`:

```html
<!doctype html>
<html lang="en" br:theme="system" br:animation="system">
    <head>
        <meta charset="UTF-8" />
        <title>Biru UI App</title>
    </head>
    <body>
        <div id="app"></div>
        <script type="module" src="/src/main.ts"></script>
    </body>
</html>
```

2. Import signals and components from `@biru/biru-ui` and mount them into the DOM:

```ts
import { BrButton, State } from '@biru/biru-ui'

function main(): void {
    const root = document.querySelector('#app') ?? document.body
    const count = new State(0)
    const label = State.computed(() => `Count: ${count.value}`)

    const btn = new BrButton({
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
    }, [label])

    root.append(btn.element())
}

main()
```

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

- Control color scheme and animations via `br:theme="system | light | dark"` and `br:animation="system | on | off"` on `<html>`.
- Reference global `:root` tokens in TypeScript with `Colors`, `FontSizes`, `Shadows`, `Durations`, `FontFamilies`, and `Transitions`, or in CSS via `var(--g-*)`:

```css
.my-panel {
    background-color: rgb(var(--g-color-surface));
    color: rgb(var(--g-color-on-surface));
    border: 1px solid rgba(var(--g-color-border-surface));
    box-shadow: var(--g-shadow-2);
}
```

- Because library styles are injected ahead of your own `<link>` and `<style>` tags (`base` → `component` → user stylesheets), your CSS rules and `:root` token overrides take precedence naturally.

## Component Catalog

| Category | Exports |
| --- | --- |
| **Foundations** | `BrComponent`, `BrElement`, `BrDefault` (`<Component>.Default`) |
| **Control Flow** | `BrFragment`, `BrIf`, `BrFor` |
| **Layout & Typography** | `BrCard`, `BrToolBar`, `BrTabs`, `BrTab`, `BrTabPanel`, `BrHeading`, `BrIcon` |
| **Actions** | `BrButton`, `BrLink`, `BrLinkButton`, `BrToggleButton` |
| **Form Controls** | `BrCheckBox`, `BrRadioButton`, `BrSwitch`, `BrSlider`, `BrInput`, `BrMultiLineInput`, `BrComboBox`, `BrComboBoxItem`, `BrComboBoxGroup`, `BrColorPickerView`, `BrDatePickerView`, `BrDateInput`, `BrTimeInput` |
| **Overlays & Pickers** | `BrPopover`, `BrTooltip`, `BrMenu`, `BrSubMenu`, `BrMenuItem`, `BrMenuItemCheckBox`, `BrMenuItemRadio`, `BrMenuItemHeader`, `BrMenuItemDivider`, `BrColorPicker`, `BrDatePicker`, `BrTimePicker`, `BrDialog`, `BrDrawer` |
| **Feedback** | `BrCircularProgressIndicator`, `BrLinearProgressIndicator` |
| **Media** | `BrImage`, `BrVideo` |
| **Routing** | `Router`, `BrView`, `BrViews`, `createBrowserHistory`, `createHashHistory`, `createMemoryHistory`, `createMediaQuery`, `bindRouterLink` |
| **Theming & Utilities** | `State`, `Colors`, `FontSizes`, `FontFamilies`, `Shadows`, `Durations`, `Transitions`, `Icons`, `injectStyle` |

## Documentation

- [Reactivity (`State`)](https://github.com/msulais/biru-ui/blob/main/docs/state.md) — Reactive containers, `State.batch()`, `State.effect()`, and lazy `State.computed()`.
- [Routing (`Router`, `BrView`, `BrViews`, `createMediaQuery`)](https://github.com/msulais/biru-ui/blob/main/docs/router.md) — History adapters (`browser`, `hash`, `memory`), query matching, additive/exclusive views, and `BrLink` SPA navigation.
- [Components](https://github.com/msulais/biru-ui/blob/main/docs/components.md) — Lifecycle, scoped defaults, control flow, form controls, overlays, pickers, feedback, and media components.
- [Theming & CSS Variables](https://github.com/msulais/biru-ui/blob/main/docs/theming.md) — Global `:root` design tokens, TypeScript token constants, `br:theme`, `br:animation`, and runtime style injection.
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
