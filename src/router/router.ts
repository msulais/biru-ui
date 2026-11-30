import type {
	BrHistory,
	BrHistoryAction,
	BrLocation,
} from "./history"
import type { BrViewCondition } from "./matcher"
import { State } from "../utils/state"
import {
	createBrowserHistory,
	createHashHistory,
	createMemoryHistory,
	formatUrl,
	resolveUrl,
} from "./history"
import { compileCondition } from "./matcher"
import { createMediaQuery } from "./media"

/** Supported history modes for `BrRouter`. */
export type BrRouterMode = (typeof BrRouter.Mode)[keyof typeof BrRouter.Mode]

/** Scroll restoration strategy applied after navigation. */
export type BrScrollOption =
	| 'top'
	| 'none'
	| ((location: BrLocation, action: BrHistoryAction) => void)

/** Options accepted by `BrRouter.navigate()`. */
export type BrNavigateOptions = {
	replace?: boolean
	state  ?: unknown
	scroll ?: BrScrollOption
	force  ?: boolean
}

/** Options accepted by `BrRouter.setSearchParams()`. */
export type BrSearchParamsOptions = {
	merge  ?: boolean
	replace?: boolean
}

/**
 * Navigation guard invoked before `BrRouter.navigate()` commits a route change.
 * Return `false` to cancel navigation or a target string to redirect (`replace: true`).
 */
export type BrNavigationGuard = (
	to: BrLocation,
	from: BrLocation
) => boolean | string | void

/** Configuration options for `new BrRouter()`. */
export type BrRouterOptions = {
	mode          ?: BrRouterMode
	base          ?: string
	initialEntries?: string[]
	initialIndex  ?: number
	history       ?: BrHistory
	scroll        ?: BrScrollOption
}

function _createAdapter(options?: BrRouterOptions): BrHistory {
	if (options?.history) {
		return options.history
	}

	const hasBrowserLocation = typeof window !== 'undefined' && Boolean(window.location)
	const mode = options?.mode ?? (
		hasBrowserLocation ? BrRouter.Mode.Browser : BrRouter.Mode.Memory
	)

	switch (mode) {
	case BrRouter.Mode.Browser:
		return createBrowserHistory(options?.base)
	case BrRouter.Mode.Hash:
		return createHashHistory()
	case BrRouter.Mode.Memory:
		return createMemoryHistory(options?.initialEntries, options?.initialIndex)
	}
}

/**
 * Reactive SPA router managing URL state (`location`, `pathname`, `searchParams`, `hash`),
 * history navigation, navigation guards, and active condition matching.
 */
export class BrRouter {
	static #default?: BrRouter

	/** Current full location snapshot. */
	public readonly location: State<BrLocation>

	/** Current normalized pathname. */
	public readonly pathname: State<string>

	/** Current parsed URL query parameters. */
	public readonly searchParams: State<URLSearchParams>

	/** Current URL hash fragment (including leading `#`, or `""`). */
	public readonly hash: State<string>

	#history        : BrHistory
	#scroll         : BrScrollOption
	#guards         = new Set<BrNavigationGuard>()
	#unlistenHistory?: () => void

	/** Creates a router backed by browser, hash, memory, or a custom `BrHistory` adapter. */
	constructor(options?: BrRouterOptions) {
		this.#history = _createAdapter(options)
		this.#scroll = options?.scroll ?? 'top'

		const initial = this.#history.read()
		this.location = new State(initial)
		this.pathname = new State(initial.pathname)
		this.searchParams = new State(initial.searchParams)
		this.hash = new State(initial.hash)

		this.#unlistenHistory = this.#history.listen((nextLoc, action) => {
			this.#commit(nextLoc)
			this.#applyScroll(nextLoc, action)
		})
	}

	/** Lazily created global default `BrRouter` used when components omit `options.router`. */
	public static get default(): BrRouter {
		if (!BrRouter.#default) {
			BrRouter.#default = new BrRouter()
		}

		return BrRouter.#default
	}

	/** Replaces or clears the global default `BrRouter` instance. */
	public static setDefault(router: BrRouter | undefined): void {
		BrRouter.#default = router
	}

	/** Navigates to a relative/absolute URL string or shifts history by a numeric delta. */
	public navigate(to: string | number, options?: BrNavigateOptions): boolean {
		if (typeof to === 'number') {
			this.#history.go(to)
			return true
		}

		let replace = options?.replace ?? false
		const state = options?.state ?? null
		let nextLoc = resolveUrl(to, this.location.value, state)
		let accepted = false

		// Cap redirects to prevent infinite guard redirect loops
		for (let hop = 0; hop <= 10; hop++) {
			const current = this.location.value
			let decision: boolean | string | void = true

			for (const guard of [...this.#guards]) {
				const res = guard(nextLoc, current)
				if (res === false || typeof res === 'string') {
					decision = res
					break
				}
			}

			if (decision === false) {
				return false
			}

			if (typeof decision === 'string') {
				replace = true
				nextLoc = resolveUrl(decision, current, state)
				continue
			}

			accepted = true
			break
		}

		if (!accepted) {
			return false
		}

		const curr = this.location.value
		const sameUrl = formatUrl(nextLoc) === formatUrl(curr)
		const sameState = Object.is(nextLoc.state, curr.state)
		if (sameUrl && sameState && !options?.force) {
			return false
		}

		if (replace) {
			this.#history.replace(nextLoc)
		}
		else {
			this.#history.push(nextLoc)
		}

		this.#commit(nextLoc)
		this.#applyScroll(nextLoc, replace ? 'replace' : 'push', options?.scroll)
		return true
	}

	/** Updates query parameters on the current path (merging by default) and navigates. */
	public setSearchParams(
		next: Record<string, string | null | undefined> | URLSearchParams,
		options?: BrSearchParamsOptions
	): boolean {
		const current = this.location.value
		const params = options?.merge === false
			? new URLSearchParams()
			: new URLSearchParams(current.search)

		if (next instanceof URLSearchParams) {
			if (options?.merge !== false) {
				const keys = new Set<string>(next.keys())
				for (const key of keys) {
					params.delete(key)
				}
			}

			for (const [key, val] of next.entries()) {
				params.append(key, val)
			}
		}
		else {
			for (const [key, val] of Object.entries(next)) {
				if (val === null || val === undefined) {
					params.delete(key)
				}
				else {
					params.set(key, val)
				}
			}
		}

		const qs = params.toString()
		const target = `${current.pathname}${qs ? `?${qs}` : ''}${current.hash}`
		return this.navigate(target, { replace: options?.replace })
	}

	/** Moves backward one entry in session history. */
	public back(): void {
		this.#history.go(-1)
	}

	/** Moves forward one entry in session history. */
	public forward(): void {
		this.#history.go(1)
	}

	/** Resolves a relative or absolute path `to` into an adapter-formatted `href` string. */
	public resolve(to: string): string {
		const resolved = resolveUrl(to, this.location.value)
		return this.#history.href(resolved)
	}

	/** Returns a lazily evaluated `State<boolean>` indicating whether `condition` matches. */
	public isActive(
		condition: BrViewCondition,
		options?: { exact?: boolean }
	): State<boolean> {
		const compiled = compileCondition(condition, options?.exact)
		const media = compiled.mediaQuery
			? createMediaQuery(compiled.mediaQuery)
			: undefined

		return State.computed(() => (
			compiled.match(this.location.value, media?.value) !== null
		))
	}

	/** Registers a navigation guard callback and returns an unsubscribe function. */
	public beforeNavigate(guard: BrNavigationGuard): () => boolean {
		this.#guards.add(guard)
		return () => this.#guards.delete(guard)
	}

	/** Detaches global history listeners and clears registered guards. */
	public destroy(): void {
		this.#unlistenHistory?.()
		this.#unlistenHistory = undefined
		this.#guards.clear()
	}

	#commit(next: BrLocation): void {
		State.batch(() => {
			this.location.set(next)
			this.pathname.set(next.pathname)
			this.searchParams.set(next.searchParams)
			this.hash.set(next.hash)
		})
	}

	#applyScroll(
		location: BrLocation,
		action: BrHistoryAction,
		override?: BrScrollOption
	): void {
		const mode = override ?? this.#scroll
		if (mode === 'none') {
			return
		}

		if (typeof mode === 'function') {
			mode(location, action)
			return
		}

		if (
			action === 'push'
			&& typeof window !== 'undefined'
			&& typeof window.scrollTo === 'function'
		) {
			window.scrollTo(0, 0)
		}
	}

	/** Supported router history modes. */
	static Mode = {
		Browser: 'browser',
		Hash   : 'hash',
		Memory : 'memory',
	} as const
}

const _activeRouterStack: BrRouter[] = []

/** Internal stack helper returning the enclosing factory's active `BrRouter`, if any. */
export function currentActiveRouter(): BrRouter | undefined {
	return _activeRouterStack[_activeRouterStack.length - 1]
}

/** Internal stack helper pushing `router` for the duration of a view factory call. */
export function pushActiveRouter(router: BrRouter): void {
	_activeRouterStack.push(router)
}

/** Internal stack helper popping the most recent active `BrRouter`. */
export function popActiveRouter(): void {
	_activeRouterStack.pop()
}
