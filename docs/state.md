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

### Subscribing

- `.subscribe(fn: (value: T) => unknown, immediate = false): () => void` — Registers a listener and returns an unsubscribe function. Passing `immediate = true` invokes `fn` right away with the current value. For a `State.computed()` state, the first subscriber activates its upstream effect.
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

### `State.effect(callback)`

Runs `callback` immediately and re-runs it whenever any `State` read via `.value` changes. Re-tracks dependencies on each run, unsubscribes stale dependencies no longer read on the latest pass, and returns a stop function.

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
