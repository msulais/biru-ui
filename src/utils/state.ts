const _pendingStateNotifications = new Set<State>()
const _trackingStack: Set<State<any>>[] = []
let _batchDepth = 0

export type StateData<T> = T | State<T>

export class State<T = any> {
	#value: T
	#subscribers = new Set<(value: T) => unknown>()

	constructor(defaultValue: T) {
		this.#value = defaultValue
	}

	get value(): T {
		if (_trackingStack.length > 0) {
			_trackingStack[_trackingStack.length - 1].add(this)
		}
		return this.#value
	}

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

	public notify(): void {
		if (_batchDepth > 0) {
			_pendingStateNotifications.add(this)
			return
		}

		for (const subcriber of this.#subscribers) {
			subcriber(this.#value)
		}
	}

	public subscribe(fn: (value: T) => unknown, immediate = false): () => void {
		this.#subscribers.add(fn)
		if (immediate) {
			fn(this.#value)
		}

		return () => this.unsubscribe(fn)
	}

	public unsubscribe(fn: (value: T) => unknown): void {
		this.#subscribers.delete(fn)
	}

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

	static merge<T>(callback: () => T): State<T> {
		let state: State<T> | undefined
		State.effect(() => {
			const value = callback()
			if (state) {
				state.set(value)
			}
			else {
				state = new State<T>(value)
			}
		})
		return state!
	}
}