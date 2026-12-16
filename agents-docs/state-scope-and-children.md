# `State.scope()` & Function Children (Agent Reference)

Internal mechanics and invariants for ownership scopes (`src/utils/state.ts`) and child slot mounting (`src/components/_utils.ts`).

## Where `State.scope()` Runs

`State.scope()` is **not** called around a parent's `[...children]` array. It is called **per function child** inside `mountChildSlot()` (`src/components/_utils.ts`):

- `typeof child === 'function'` (`ComponentChildFactory = () => ComponentChild`):
  - Evaluates `child()` inside `State.scope(() => withDefaultsMap(capturedDefaults, () => child()))`.
  - Disposes the scope (and any inner cleanup) when the child slot unmounts or is replaced.
- `child instanceof BrComponent`:
  - Stored directly in `refs[index]` with **no** `State.scope()`. The component manages its own lifecycle (`onCreate`, `onRemove`, `effect`, `.remove()`).
- `string | number | null | undefined`:
  - Plain text `BrComponent` or `_EMPTY_COMPONENT`, **no** `State.scope()`.
- `child instanceof State`:
  - Subscribes to the `State`; if its current/next value is a function, recurses into `mountChildSlot()` and creates a `State.scope()` for that function.

Separately, `BrIf`, `BrFor`, and `BrContext` (`Consumer` and lazy `Provider` callbacks) wrap their own render callbacks in `State.scope()`.

## What `State.scope()` Collects

Synchronously during `callback()`, `_ownerStack` captures:
- `State.effect()` calls (auto-stopped on `dispose()`)
- `state.subscribe()` calls (auto-unsubscribed on `dispose()`)
- Nested `State.scope()` calls (auto-disposed on parent `dispose()`)
- `State.onCleanup(fn)` callbacks

All cleanups run in reverse (LIFO) order on `dispose()`. Inside `State.effect()`, each run also has an inner owner scope that disposes before the next re-run and when the effect stops.

## Why Eager Calls Leak (`[Comp(props)]` vs `[() => Comp(props)]`)

JavaScript evaluates array elements **before** passing them to the parent constructor:

```ts
new BrElement('div', {}, [PlainComp(props)])
```

1. `PlainComp(props)` runs first — outside `mountChildSlot()`'s `State.scope()` and before `capturedDefaults` / `BrContext` are active.
2. `BrElement` receives the returned `BrComponent` instance, not a function, so `mountChildSlot()` never creates a `State.scope()` for it.
3. Because `ComponentChild` accepts both `BrComponent` and `() => ComponentChild`, TypeScript **will not warn** if a caller forgets `() =>` around a `BrComponent`-returning function.

## Required Patterns for Function Components

When a function component uses `State.effect()`, `.subscribe()`, `State.onCleanup()`, or `BrContext.current()`:

1. **No props:** pass the function reference itself — `[Counter]`, never `[Counter()]`.
2. **With props (preferred — impossible to misuse):** return `ComponentChildFactory` (`() => ComponentChild`):
   ```ts
   const Counter = (props: CounterProps): ComponentChildFactory => () => {
   	// Runs inside mountChildSlot's State.scope() + DefaultsMap
   	...
   }
   // Call site:
   new BrElement('div', {}, [Counter({ initial: 5 })])
   ```
3. **With props (plain function):** wrap at the call site:
   ```ts
   new BrElement('div', {}, [() => PlainCounter({ initial: 5 })])
   ```

## Performance Note

An empty `State.scope()` (no effects/subscribers/cleanups registered) is safe and cheap (one owner object + `Set` + `dispose` closure). Avoid wrapping thousands of tiny static nodes (e.g. large table cell grids) in unnecessary function children; pass plain `BrElement` / text values directly instead.
