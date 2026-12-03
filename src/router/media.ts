import { State } from "../utils/state.ts"

function _readMatches(query: string): boolean {
	if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
		return false
	}

	return Boolean(window.matchMedia(query).matches)
}

class _MediaQueryState extends State<boolean> {
	#query    : string
	#mql     ?: MediaQueryList
	#onChange?: (ev: MediaQueryListEvent) => void
	#listeners = new Set<(value: boolean) => unknown>()

	constructor(query: string) {
		super(_readMatches(query))
		this.#query = query
	}

	public override get value(): boolean {
		if (this.#listeners.size === 0) {
			this.set(_readMatches(this.#query), false)
		}

		return super.value
	}

	public override subscribe(
		fn: (value: boolean) => unknown,
		immediate = false
	): () => void {
		if (this.#listeners.size === 0 && !this.#mql) {
			this.#attach()
		}

		this.#listeners.add(fn)
		return super.subscribe(fn, immediate)
	}

	public override unsubscribe(fn: (value: boolean) => unknown): void {
		super.unsubscribe(fn)
		this.#listeners.delete(fn)
		if (this.#listeners.size === 0) {
			this.#detach()
		}
	}

	#attach(): void {
		if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
			return
		}

		const mql = window.matchMedia(this.#query)
		this.#mql = mql
		this.set(Boolean(mql.matches), false)
		this.#onChange = (ev: MediaQueryListEvent) => {
			this.set(Boolean(ev.matches))
		}
		mql.addEventListener?.('change', this.#onChange)
	}

	#detach(): void {
		if (this.#mql && this.#onChange) {
			this.#mql.removeEventListener?.('change', this.#onChange)
		}

		this.#mql = undefined
		this.#onChange = undefined
	}
}

/**
 * Creates a lazily activated reactive `State<boolean>` tracking a CSS media query.
 * Only attaches a `window.matchMedia` `'change'` listener while subscribed to,
 * and cleans up automatically when the last subscriber unsubscribes.
 */
export function createMediaQuery(query: string): State<boolean> {
	return new _MediaQueryState(query)
}
