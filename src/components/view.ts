import type { StateData } from "../utils/state"
import type { BrLocation } from "../router/history"
import type {
	BrViewCondition,
	BrViewMatch,
	CompiledCondition,
} from "../router/matcher"
import type { BrRouter } from "../router/router"
import type { BrFragmentOptions } from "./fragment"
import type { SlotGroup } from "./_utils"
import { State } from "../utils/state"
import { formatUrl, resolveUrl } from "../router/history"
import { compileCondition } from "../router/matcher"
import { createMediaQuery } from "../router/media"
import {
	BrRouter as _BrRouter,
	currentActiveRouter,
	popActiveRouter,
	pushActiveRouter,
} from "../router/router"
import { BrComponent, currentDefaultsMap, withDefaultsMap } from "./component"
import {
	clearRange,
	collectSlotNodes,
	mountSlotGroup,
	shallowEqualRecord,
	syncRange,
	unmountSlotGroup,
} from "./_utils"

/** Reactive route context supplied to `BrView` factory functions. */
export type BrViewContext = {
	params      : State<Record<string, string>>
	searchParams: State<URLSearchParams>
	location    : State<BrLocation>
	hash        : State<string>
	router      : BrRouter
	navigate    : BrRouter['navigate']
}

/** View body rendered when matched: static child list or context factory. */
export type BrViewChildren =
	| StateData<BrComponent<any>>[]
	| ((ctx: BrViewContext) => StateData<BrComponent<any>>[])

/** Fallback branch rendered when a `BrView` or `BrViews` group has no match. */
export type BrViewFallback =
	| StateData<BrComponent<any>>[]
	| (() => StateData<BrComponent<any>>[])

/** Configuration options for `BrView`. */
export type BrViewOptions = BrFragmentOptions & {
	router  ?: BrRouter
	fallback?: BrViewFallback
	keyed   ?: boolean
	redirect?: string
	title   ?: string | ((params: Record<string, string>) => string)
}

type _Branch = 'none' | 'matched' | 'fallback'

/**
 * Conditional route/media view anchored between start and end `Comment` markers.
 * Can be mounted standalone for additive conditions (`?query`, `#hash`, `media`, paths)
 * or grouped inside `BrViews` for exclusive specificity-scored routing.
 */
export class BrView extends BrComponent<DocumentFragment> {
	/** Lazy media-query state when this view's condition includes `media`. */
	public readonly mediaState?: State<boolean>

	/** Reactive state when this view's condition includes a `State<boolean>` `when`. */
	public readonly whenState?: State<boolean>

	/** Whether this view remounts whenever matched pathname or params change. */
	public readonly keyed: boolean

	/** Optional redirect target applied when matched. */
	public readonly redirect?: string

	/** Optional document title string or formatter applied when matched. */
	public readonly title?: string | ((params: Record<string, string>) => string)

	#compiled     : CompiledCondition
	#children     : BrViewChildren
	#routerOption?: BrRouter
	#fallback    ?: BrViewFallback
	#label        : string
	#start       ?: Comment
	#end         ?: Comment
	#subscribers  : (() => void)[] = []
	#mounted      = false
	#branch       : _Branch = 'none'
	#lastParams  ?: Record<string, string>
	#lastPathname?: string
	#paramsState ?: State<Record<string, string>>
	#matchedGroup?: SlotGroup
	#fallbackGroup?: SlotGroup

	/** Creates a route/condition view matching `condition` with `BrViewOptions` and `children`. */
	constructor(
		condition: BrViewCondition,
		options: BrViewOptions,
		children: BrViewChildren = []
	) {
		super(() => document.createDocumentFragment(), {
			effect: options.effect,
			onCreate: options.onCreate,
			onRemove: options.onRemove,
		})

		this.#compiled = compileCondition(condition)
		this.#children = children
		this.#routerOption = options.router ?? currentActiveRouter()
		this.#fallback = options.fallback
		this.keyed = options.keyed ?? false
		this.redirect = options.redirect
		this.title = options.title
		this.#label = options.label?.trim() || 'br:view'

		if (this.#compiled.mediaQuery) {
			this.mediaState = createMediaQuery(this.#compiled.mediaQuery)
		}

		if (this.#compiled.when instanceof State) {
			this.whenState = this.#compiled.when
		}

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Opening `Comment` boundary marker when created, or `undefined` when unmounted. */
	public get startMarker(): Comment | undefined {
		return this.#start
	}

	/** Closing `Comment` boundary marker when created, or `undefined` when unmounted. */
	public get endMarker(): Comment | undefined {
		return this.#end
	}

	/** Evaluates this view's condition against `location` and current media/when state. */
	public match(location: BrLocation): BrViewMatch | null {
		return this.#compiled.match(location, this.mediaState?.value)
	}

	/** Evaluates `children` with `ctx`, propagating `ctx.router` to nested factory `BrView`s. */
	public renderMatched(ctx: BrViewContext): StateData<BrComponent<any>>[] {
		if (typeof this.#children === 'function') {
			pushActiveRouter(ctx.router)
			try {
				return this.#children(ctx)
			}
			finally {
				popActiveRouter()
			}
		}

		return this.#children
	}

	/**
	 * Returns `[startMarker, ...activeChildNodes, endMarker]`, creating the
	 * fragment and evaluating the initial condition on first call.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return [this.#start, ...this.#collectActiveNodes(), this.#end]
	}

	/**
	 * Unsubscribes router/media/when listeners and tears down active children
	 * and boundary markers so the view can reopen cleanly later.
	 */
	public override remove(): void {
		// Unsubscribe before `super.remove()` so child `onRemove` hooks mutating
		// router or `when` state cannot re-entrantly remount mid-teardown.
		this.#mounted = false
		this.#unsubscribeAll()
		super.remove()
	}

	#unsubscribeAll(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	#onCreate(ref: DocumentFragment): void {
		const capturedDefaults = currentDefaultsMap()
		this.#start = document.createComment(this.#label)
		this.#end = document.createComment(`/${this.#label}`)
		ref.append(this.#start, this.#end)
		this.#mounted = true

		const router = this.#routerOption ?? _BrRouter.default
		const resync = () => withDefaultsMap(capturedDefaults, () => this.#sync(router))

		this.#subscribers.push(router.location.subscribe(resync))
		if (this.mediaState) {
			this.#subscribers.push(this.mediaState.subscribe(resync))
		}

		if (this.whenState) {
			this.#subscribers.push(this.whenState.subscribe(resync))
		}

		resync()
	}

	#onRemove(): void {
		this.#mounted = false
		this.#unsubscribeAll()
		this.#clearActiveBranches()
		clearRange(this.#start, this.#end)
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined
	}

	#clearActiveBranches(): void {
		this.#branch = 'none'
		this.#lastParams = undefined
		this.#lastPathname = undefined
		this.#paramsState = undefined

		if (this.#matchedGroup) {
			const group = this.#matchedGroup
			this.#matchedGroup = undefined
			unmountSlotGroup(group)
		}

		if (this.#fallbackGroup) {
			const group = this.#fallbackGroup
			this.#fallbackGroup = undefined
			unmountSlotGroup(group)
		}
	}

	#collectActiveNodes(): Node[] {
		if (this.#branch === 'matched') {
			return collectSlotNodes(this.#matchedGroup)
		}

		if (this.#branch === 'fallback') {
			return collectSlotNodes(this.#fallbackGroup)
		}

		return []
	}

	#syncDOM(): void {
		if (!this.#start || !this.#end) {
			return
		}

		syncRange(this.#start, this.#end, this.#collectActiveNodes())
	}

	#applyTitle(params: Record<string, string>): void {
		if (this.title === undefined || typeof document === 'undefined') {
			return
		}

		document.title = typeof this.title === 'function'
			? this.title(params)
			: this.title
	}

	#mountSlot(raw: StateData<BrComponent<any>>[]): SlotGroup {
		return mountSlotGroup(raw, () => {
			if (this.#mounted) {
				this.#syncDOM()
			}
		})
	}

	#sync(router: BrRouter): void {
		if (!this.#mounted) {
			return
		}

		const location = router.location.value
		const match = this.match(location)

		if (match) {
			if (this.redirect !== undefined) {
				const targetUrl = formatUrl(resolveUrl(this.redirect, location))
				if (targetUrl !== formatUrl(location)) {
					this.#clearActiveBranches()
					this.#syncDOM()
					router.navigate(this.redirect, { replace: true })
				}

				return
			}

			this.#applyTitle(match.params)

			if (this.#branch === 'matched') {
				const paramsChanged = !shallowEqualRecord(this.#lastParams, match.params)
				const pathChanged = this.#lastPathname !== location.pathname

				if (!this.keyed) {
					if (paramsChanged) {
						this.#lastParams = match.params
						this.#paramsState?.set(match.params)
					}

					this.#lastPathname = location.pathname
					return
				}
				else if (!paramsChanged && !pathChanged) {
					return
				}
			}

			this.#clearActiveBranches()
			this.#branch = 'matched'
			this.#lastParams = match.params
			this.#lastPathname = location.pathname

			const paramsState = new State(match.params)
			this.#paramsState = paramsState
			const ctx: BrViewContext = {
				params: paramsState,
				searchParams: router.searchParams,
				location: router.location,
				hash: router.hash,
				router,
				navigate: (to, opts) => router.navigate(to, opts),
			}

			this.#matchedGroup = this.#mountSlot(this.renderMatched(ctx))
			this.#syncDOM()
			return
		}

		if (this.#branch === 'fallback') {
			return
		}

		this.#clearActiveBranches()
		this.#branch = 'fallback'
		if (this.#fallback !== undefined) {
			const raw = typeof this.#fallback === 'function'
				? this.#fallback()
				: this.#fallback
			this.#fallbackGroup = this.#mountSlot(raw)
		}

		this.#syncDOM()
	}
}
