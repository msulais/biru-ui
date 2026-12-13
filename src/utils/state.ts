const _pendingStateNotifications = new Map<State<any>, boolean>()
const _trackingStack: (Set<State<any>> | undefined)[] = []
let _batchDepth = 0
let _forcedNotify = false

/**
 * Returns whether the current subscriber execution was triggered by an explicit
 * `State.notify()` call rather than a value-changing `State.set()`.
 */
export function isForcedNotify(): boolean {
	return _forcedNotify
}

/** Static value or reactive `State` wrapping `T`. */
export type StateData<T> = T | State<T>

/** Static or reactive value that may also be `undefined`. */
export type OptionalStateData<T> = StateData<T> | StateData<T | undefined>

/**
 * Fine-grained reactive container that notifies subscribers when its value changes.
 * Supports batched updates, auto-tracked side effects (`State.effect`), and
 * lazily activated derived values (`State.computed`).
 */
export class State<T = undefined> {
	#value: T
	#subscribers = new Set<(value: T) => unknown>()

	/** Compute callback for derived states created via `State.computed()`; undefined for plain states. */
	#compute?: () => T

	/** Cleanup handle for the active `State.effect()` backing a derived state; defined only while subscribed to. */
	#stopEffect?: () => void

	/** Creates a reactive state initialized with `defaultValue`. */
	constructor(defaultValue?: T) {
		this.#value = defaultValue as any
	}

	/**
	 * Reads the current value.
	 * Registers this state as a dependency if called inside an active `State.effect()` run,
	 * and computes a fresh value on demand for sleeping `State.computed()` states.
	 */
	get value(): T {
		const current = _trackingStack[_trackingStack.length - 1]
		if (current) {
			current.add(this)
		}

		if (this.#compute && !this.#stopEffect) {
			_trackingStack.push(undefined)
			try {
				this.#value = this.#compute()
			}
			finally {
				_trackingStack.pop()
			}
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
			this.#notify(false)
		}
	}

	/**
	 * Notifies all subscribers with the current value, or queues notification until the active
	 * batch ends. Recommended after mutating an object or array in place via `.value` so you
	 * can trigger updates without copying large structures.
	 *
	 * @example
	 * ```ts
	 * const arr = new State([1, 2, 3])
	 * arr.value.push(100)
	 * arr.value.pop()
	 * arr.notify()
	 * ```
	 */
	public notify(): void {
		this.#notify(true)
	}

	#notify(forced: boolean): void {
		if (_batchDepth > 0) {
			const prev = _pendingStateNotifications.get(this) ?? false
			_pendingStateNotifications.set(this, prev || forced)
			return
		}

		const prevForced = _forcedNotify
		_forcedNotify = forced
		_trackingStack.push(undefined)
		try {
			for (const subscriber of [...this.#subscribers]) {
				subscriber(this.#value)
			}
		}
		finally {
			_trackingStack.pop()
			_forcedNotify = prevForced
		}
	}

	/**
	 * Registers a listener for future changes and returns an unsubscribe function.
	 * Pass `immediate = true` to invoke `fn` right away with the current value.
	 * For a `State.computed()` state, the first subscriber wakes up its upstream effect.
	 */
	public subscribe(fn: (value: T) => unknown, immediate = false): () => void {
		if (this.#compute && !this.#stopEffect) {
			const compute = this.#compute
			let initialized = false
			this.#stopEffect = State.effect(() => {
				const next = compute()
				if (!initialized) {
					initialized = true
					this.#value = next
					return
				}

				if (Object.is(next, this.#value)) {
					if (_forcedNotify && typeof next === 'object' && next !== null) {
						this.#notify(true)
					}

					return
				}

				this.#value = next
				this.#notify(false)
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
	 * For a `State.computed()` state, removing the last subscriber stops its upstream effect
	 * so it goes back to sleep and can be garbage-collected if unused.
	 */
	public unsubscribe(fn: (value: T) => unknown): void {
		this.#subscribers.delete(fn)

		// Sleep computed state (1 -> 0 subscribers): release upstream subscriptions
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
			pending.forEach(([state, forced]) => state.#notify(forced))
		}
	}

	/**
	 * Runs `callback` immediately and re-runs it whenever any `State` read via `.value` changes.
	 * Re-tracks dependencies on every run, unsubscribes stale ones, and returns a stop function.
	 */
	static effect(callback: () => unknown): () => void {
		const tracked = new Set<State<any>>()
		let active = true
		const run = () => {
			if (!active) {
				return
			}

			const runTracked = new Set<State<any>>()
			_trackingStack.push(runTracked)
			let succeeded = false
			try {
				callback()
				succeeded = true
			}
			finally {
				_trackingStack.pop()
				if (active) {
					for (const dep of runTracked) {
						if (!tracked.has(dep)) {
							tracked.add(dep)
							dep.subscribe(run)
						}
					}

					if (succeeded) {
						for (const dep of tracked) {
							if (!runTracked.has(dep)) {
								tracked.delete(dep)
								dep.unsubscribe(run)
							}
						}
					}
				}
			}
		}

		run()
		return () => {
			active = false
			tracked.forEach(dep => dep.unsubscribe(run))
			tracked.clear()
		}
	}

	/**
	 * Creates a lazily activated derived `State` whose value is computed by `callback`.
	 * Stays asleep (unsubscribed from upstream states) until at least one subscriber attaches,
	 * and sleeps again automatically once all subscribers unsubscribe.
	 */
	static computed<T>(callback: () => T): State<T> {
		const state = new State<T>(undefined as T)
		state.#compute = callback
		return state
	}
}