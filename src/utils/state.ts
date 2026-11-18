const _pendingStateNotifications = new Set<State>()
const _trackingStack: Set<State<any>>[] = []
let _batchDepth = 0

/** Static value or reactive `State` wrapping `T`. */
export type StateData<T> = T | State<T>

/** Static or reactive value that may also be `undefined`. */
export type OptionalStateData<T> = StateData<T> | StateData<T | undefined>

/**
 * Fine-grained reactive container that notifies subscribers when its value changes.
 * Supports batched updates, auto-tracked side effects (`State.effect`), and
 * lazily activated derived values (`State.merge`).
 */
export class State<T = any> {
	#value: T
	#subscribers = new Set<(value: T) => unknown>()

	/** Compute callback for derived states created via `State.merge()`; undefined for plain states. */
	#compute?: () => T

	/** Cleanup handle for the active `State.effect()` backing a derived state; defined only while subscribed to. */
	#stopEffect?: () => void

	/** Creates a reactive state initialized with `defaultValue`. */
	constructor(defaultValue: T) {
		this.#value = defaultValue
	}

	/**
	 * Reads the current value.
	 * Registers this state as a dependency if called inside an active `State.effect()` run,
	 * and computes a fresh value on demand for sleeping `State.merge()` states.
	 */
	get value(): T {
		if (_trackingStack.length > 0) {
			_trackingStack[_trackingStack.length - 1].add(this)
		}

		if (this.#compute && !this.#stopEffect) {
			this.#value = this.#compute()
		}

		return this.#value
	}

	/**
	 * Updates the stored value (or derives the next value from an updater function).
	 * Skips notification if `Object.is` considers the new value unchanged.
	 */
	public set(v: T | ((v: T) => T), notify = true): void {
		const newValue = typeof v === 'function' ? (v as ((v: T) => T))(this.#value) : v
		if (Object.is(newValue, this.#value)) {
			return
		}

		this.#value = newValue
		if (notify) {
			this.notify()
		}
	}

	/** Notifies all subscribers with the current value, or queues notification until the active batch ends. */
	public notify(): void {
		if (_batchDepth > 0) {
			_pendingStateNotifications.add(this)
			return
		}

		for (const subcriber of this.#subscribers) {
			subcriber(this.#value)
		}
	}

	/**
	 * Registers a listener for future changes and returns an unsubscribe function.
	 * Pass `immediate = true` to invoke `fn` right away with the current value.
	 * For a `State.merge()` state, the first subscriber wakes up its upstream effect.
	 */
	public subscribe(fn: (value: T) => unknown, immediate = false): () => void {
		if (this.#compute && !this.#stopEffect) {
			const compute = this.#compute
			this.#stopEffect = State.effect(() => {
				this.set(compute())
			})
		}

		this.#subscribers.add(fn)
		if (immediate) {
			fn(this.#value)
		}

		return () => this.unsubscribe(fn)
	}

	/**
	 * Removes a previously registered listener.
	 * For a `State.merge()` state, removing the last subscriber stops its upstream effect
	 * so it goes back to sleep and can be garbage-collected if unused.
	 */
	public unsubscribe(fn: (value: T) => unknown): void {
		this.#subscribers.delete(fn)

		// Sleep merged state (1 -> 0 subscribers): release upstream subscriptions
		if (this.#subscribers.size === 0 && this.#stopEffect) {
			this.#stopEffect()
			this.#stopEffect = undefined
		}
	}

	/**
	 * Groups multiple `set()` calls so each modified state notifies its subscribers
	 * only once when the outermost batch finishes.
	 */
	static batch(callback: () => unknown): void {
		_batchDepth++
		try {
			callback()
		}
		finally {
			_batchDepth--

			// Only flush notifications if we've exited the outermost batch
			if (_batchDepth > 0) {
				return
			}

			const pending = [..._pendingStateNotifications]
			_pendingStateNotifications.clear()
			_batchDepth = 0
			pending.forEach(v => v.notify())
		}
	}

	/**
	 * Runs `callback` immediately and re-runs it whenever any `State` read via `.value` changes.
	 * Re-tracks dependencies on every run to handle conditional branches, and returns a stop function.
	 */
	static effect(callback: () => unknown): () => void {
		const tracked = new Set<State<any>>()
		const run = () => {
			const runTracked = new Set<State<any>>()
			_trackingStack.push(runTracked)
			try {
				callback()
			}
			finally {
				_trackingStack.pop()
				// Subscribe to any newly discovered dependencies (preserving earlier ones)
				for (const dep of runTracked) {
					if (!tracked.has(dep)) {
						tracked.add(dep)
						dep.subscribe(run)
					}
				}
			}
		}

		run()
		return () => {
			tracked.forEach(dep => dep.unsubscribe(run))
			tracked.clear()
		}
	}

	/**
	 * Creates a lazily activated derived `State` whose value is computed by `callback`.
	 * Stays asleep (unsubscribed from upstream states) until at least one subscriber attaches,
	 * and sleeps again automatically once all subscribers unsubscribe.
	 */
	static merge<T>(callback: () => T): State<T> {
		const state = new State<T>(undefined as T)
		state.#compute = callback
		return state
	}
}
