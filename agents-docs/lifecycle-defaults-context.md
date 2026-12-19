# Component Lifecycle, `DefaultsMap`, & `BrContext` (Agent Reference)

Internal architecture of `BrComponent` (`src/components/component/component.ts`), `BrDefault` (`src/components/default/default.ts`), `BrContext` (`src/components/context/context.ts`), and `BrConfig` (`src/components/config/config.ts`).

## Lazy Lifecycle & Reopenability

- `BrComponent` defers DOM creation until `.element()` or `.nodes()` is called.
- Execution order inside `BrComponent.element()`:
  1. Create & cache DOM node (within the component's `DefaultsMap` transformer if registered).
  2. Run `onCreate` hooks (for `BrElement`, its internal hook runs first to bind reactive `style` merged with `defaultKey`, `events`, `attributes`, `id`, `className`, and `children`, before user/subclass `onCreate` hooks).
  3. Invoke `ref(node)`.
  4. Start `effect` via `State.effect()`.
- `.remove()` must tear down **everything** cleanly (child components, subscriptions, `events`, managed `style`, `effect`, `onRemove` hooks, `ref(undefined)`, cached node) so calling `.element()` again later reopens cleanly without leaked listeners or stale state.

## `DefaultsMap` Stack & Scoped Providers

`_defaultsStack` (`src/components/component/component.ts`) propagates immutable `DefaultsMap` (`ReadonlyMap<symbol, Record<string, unknown>>`) snapshots during mount and reactive updates:

- `currentDefaultsMap()` — Reads the top of `_defaultsStack` (or `_EMPTY_DEFAULTS`).
- `withDefaultsMap(map, fn)` — Pushes `map` around `fn()` with `try/finally` pop.
- `setComponentDefaultsTransformer(component, transform)` — Registers a `(parent) => next` map transformer applied whenever `component.element()` mounts its subtree (used by `BrDefault`, `BrContext`, and `BrConfig`).
- `withoutDefaults(fn)` — Clears style/option defaults for internal widget chrome (e.g. a `BrButton` inside `BrDialog` shouldn't inherit an outer `BrButton.Default`) **while keeping keys registered via `preserveDefaultKey(key)`**.

### Ambient Context Keys (`preserveDefaultKey`)

- `BrContext` (`createContext()`) and `BrConfig` (locale + enclosing `BrConfig` instance) call `preserveDefaultKey(key)`.
- That guarantees ambient context (`BrContext.current()`, `BrConfig.current()`, active `Locale`) **survives `withoutDefaults()` boundaries** even inside internal widget chrome.

### Merging Defaults

- `mergeDefaultOptions(base, override)` and `mergeStyleOptions(base, override)` preserve reactivity:
  - Defined `override` fields win; `undefined` falls back to `base`.
  - When `override[key]` is a `State` and `base[key]` is defined, a `State.computed()` falls back to `base` whenever the `State` emits `undefined`.
  - `style` records merge **per CSS property** rather than replacing the entire object.

## Top Layer Overlay Mounting (`BrConfig` & Lazy Overlays)

- `BrDialog`, `BrDrawer`, `BrPopover` (and subclasses `BrMenu`, `BrColorPicker`, `BrDatePicker`, `BrTimePicker`), and `BrSnackBar` are **lazy, comment-anchored components** (`BrComponent<DocumentFragment>`).
- They must be placed in component `children` (rendering only comment markers while closed; DOM elements and children are created only on open and torn down after exit animations) and opened via reactive `open: State<boolean>` or instance `.open()` / `.close()` (no `.show()` or static `.open(comp)`).
- Because they live in the component tree, they unambiguously capture `DefaultsMap` and `BrContext` from their exact tree position — even when multiple `<Component>.Default` scopes exist on the page.
- `BrConfig` registers its host element via `registerConfigHost()` / `unregisterConfigHost()` (`src/components/_utils.ts`). `BrSnackBar` mounts its active surface into the shared viewport stack host inside `resolveConfigContainer(undefined, startMarker)` so stacking and `maxVisible` queueing work seamlessly.
- `BrConfig.current(hint?)` resolves from: active render stack → DOM `hint` ancestor → sole connected root `BrConfig`.
