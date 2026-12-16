# Reactivity (`src/utils/state.ts`)

Fine-grained reactive container with batched updates, auto-tracked side effects, and lazily activated derived states.

## `StateData<T>` & `OptionalStateData<T>`

```ts
export type StateData<T> = T | State<T>
export type OptionalStateData<T> = StateData<T> | StateData<T | undefined>
```

Allows component inputs and options to accept either a static value or a reactive `State<T>`. `OptionalStateData<T>` extends this to accept static or reactive values that may also be `undefined`.

## `State<T>`

### Creating & Reading

```ts
import { State } from '../utils/state'

const count = new State(0)
console.log(count.value)
```

- `new State<T>(defaultValue: T)` — Initializes a reactive state container with `defaultValue`.
- `.value` — Returns the current value. If accessed inside an active `State.effect()` callback, automatically registers this state as a dependency. If accessed on a sleeping `State.computed()` state, computes a fresh value on demand.

### Updating & Notifying

- `.set(v: T | ((v: T) => T), notify = true): void` — Updates the value directly or via an updater function. Uses `Object.is` to skip notification if the value did not change.
- `.notify(): void` — Notifies a snapshot of current subscribers untracked (so reads inside subscribers do not attach to any enclosing `State.effect()` or `State.computed()`), or queues notification if inside a `State.batch()` call.

```ts
count.set(1)
count.set(prev => prev + 1)
```

### Updating Objects & Arrays

You do not need to clone an object or copy a large array just to trigger a reactive update. The recommended approach is to mutate `.value` directly in place and call `.notify()` once after all edits are complete.

This avoids unnecessary copying and allocations (even for very large arrays), triggers subscribers only once across multiple mutations, and still coalesces inside `State.batch()`. Calling `.set(state.value)` after an in-place mutation is skipped because `.set()` uses `Object.is` reference equality, so call `.notify()` instead:

```ts
const arr = new State([1, 2, 3])
arr.value.push(100)
arr.value.pop()
arr.notify()
```

```ts
const user = new State({ name: 'Biru', count: 0 })
user.value.name = 'Biru UI'
user.value.count++
user.notify()
```

> Explicit `.notify()` also propagates through `State.computed()` whenever a computation returns an object or array reference (including chained `State.computed()` derivations), while primitive results still deduplicate via `Object.is`.

### Subscribing

- `.subscribe(fn: (value: T) => unknown, immediate = false): () => void` — Registers a listener and returns an unsubscribe function. Passing `immediate = true` invokes `fn` right away with the current value. For a `State.computed()` state, the first subscriber activates its upstream effect. When called inside an active `State.scope()` or `State.effect()`, automatically unsubscribes when that owner disposes.
- `.unsubscribe(fn: (value: T) => unknown): void` — Removes a listener. For a `State.computed()` state, removing the last subscriber stops its upstream effect so it sleeps until subscribed to again.

```ts
const stop = count.subscribe(value => {
	console.log(value)
}, true)

stop()
```

### `State.batch(callback)`

Groups multiple `.set()` calls so each modified state notifies its subscribers only once when the outermost batch finishes.

```ts
const first = new State('Biru')
const last = new State('UI')

State.batch(() => {
	first.set('Hello')
	last.set('World')
})
```

### `State.scope(callback)` & `State.onCleanup(fn)`

Creates an ownership scope (similar to SolidJS `createRoot` / `onCleanup`) that collects every `State.effect()`, `state.subscribe()`, nested `State.scope()`, and `State.onCleanup()` registered synchronously inside `callback`, and returns `{ result, dispose }`. Calling `dispose()` tears down all registered cleanups in reverse (LIFO) order.

```ts
const { dispose } = State.scope(() => {
	State.effect(() => {
		console.log(`Count is ${count.value}`)
	})

	const timer = setInterval(() => count.set(v => v + 1), 1000)
	State.onCleanup(() => clearInterval(timer))
})

// Stops the effect and clears the interval in one call
dispose()
```

- Function children (`() => ComponentChild`), `BrIf` branch/fallback factories, `BrFor` row/fallback renderers, and `BrContext` `Consumer` / lazy `Provider` callbacks automatically run inside a `State.scope()` that disposes when they unmount.
- Inside `State.effect()`, each run also has an inner owner scope so `State.onCleanup(fn)` runs before the next re-run and when the effect stops.

#### Function Components with Effects or Subscribers

Pass function components as functions in `children` so their effects, subscribers, and cleanups auto-dispose on unmount:

```ts
// 1. No props — pass the function itself (do not call it)
const Counter = () => {
	const count = new State(0)
	State.effect(() => console.log(count.value))
	return new BrButton({ events: { click: () => count.set(v => v + 1) } }, ['Count: ', count])
}

new BrElement('div', {}, [Counter])   // ✅ auto-disposes
// new BrElement('div', {}, [Counter()]) // ❌ leaks effect
```

```ts
// 2. With props (recommended) — return a function
const Counter = (props: { initial?: number }) => () => {
	const count = new State(props.initial ?? 0)
	State.effect(() => console.log(count.value))
	return new BrButton({ events: { click: () => count.set(v => v + 1) } }, ['Count: ', count])
}

new BrElement('div', {}, [Counter({ initial: 5 })]) // ✅ auto-disposes
```

```ts
// 3. With props (plain function) — wrap in `() =>` at the call site
const PlainCounter = (props: { initial?: number }) => {
	const count = new State(props.initial ?? 0)
	State.effect(() => console.log(count.value))
	return new BrButton({ events: { click: () => count.set(v => v + 1) } }, ['Count: ', count])
}

new BrElement('div', {}, [() => PlainCounter({ initial: 5 })]) // ✅ auto-disposes
// new BrElement('div', {}, [PlainCounter({ initial: 5 })])    // ❌ leaks effect
```

### `State.effect(callback)`

Runs `callback` immediately and re-runs it whenever any `State` read via `.value` changes. Re-tracks dependencies on each run, unsubscribes stale dependencies no longer read on the latest pass, disposes per-run `State.onCleanup()` callbacks before re-running or stopping, auto-registers with any enclosing `State.scope()`, and returns a stop function.

```ts
const stop = State.effect(() => {
	console.log(`Count is ${count.value}`)
})

stop()
```

### `State.computed(callback)`

Creates a lazily activated derived `State<T>`. It stays unsubscribed from upstream states while it has no subscribers, wakes up when the first subscriber attaches, and returns to sleep once all subscribers unsubscribe.

```ts
const doubled = State.computed(() => count.value * 2)
```

### Passing `State`, `null`/`undefined`, and Function Factories as Component Children

Plain `State` instances holding a `string`, `number`, `BrComponent`, `null`, `undefined`, or `() => ComponentChild` factory can be placed directly inside any component's `children` array without wrapping them in `State.computed()`. Reactive `string` and `number` states update their DOM `Text` node in place and unsubscribe automatically when the component is removed:

```ts
const counter = new State(0)
const btn = new BrButton({
	events: {
		click: () => counter.set(v => v + 1),
	},
}, ['Count: ', counter])
```

Use `State.computed()` only when you need to derive or transform one or more states into a new value.
