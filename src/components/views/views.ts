import type { ViewMatch } from "../../router/matcher.ts"
import type { Router } from "../../router/router.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import type { BrView, BrViewContext, BrViewFallback } from "../view/view.ts"
import type { ComponentChildren, SlotGroup } from "../_utils.ts"
import { State } from "../../utils/state.ts"
import { formatUrl, resolveUrl } from "../../router/history.ts"
import { Router as _BrRouter, currentActiveRouter } from "../../router/router.ts"
import { BrComponent, currentDefaultsMap, withDefaultsMap } from "../component/component.ts"
import {
	clearRange,
	collectSlotNodes,
	mountSlotGroup,
	shallowEqualRecord,
	syncRange,
	unmountSlotGroup,
} from "../_utils.ts"

/** Configuration options for `BrViews`. */
export type BrViewsOptions = BrFragmentOptions & {
	router  ?: Router
	fallback?: BrViewFallback
}

/**
 * Exclusive specificity-scored route switch anchored between start and end
 * `Comment` markers. Evaluates child `BrView` descriptors on location, media,
 * and `when` changes and mounts only the highest-scoring match (or `fallback`).
 */
export class BrViews extends BrComponent<DocumentFragment> {
	#views         : BrView[]
	#routerOption ?: Router
	#fallback     ?: BrViewFallback
	#label         : string
	#start        ?: Comment
	#end          ?: Comment
	#subscribers   : (() => void)[] = []
	#mounted       = false
	#activeView   ?: BrView
	#activeParams ?: Record<string, string>
	#activePath   ?: string
	#paramsState  ?: State<Record<string, string>>
	#activeGroup  ?: SlotGroup
	#isFallback    = false
	#fallbackGroup?: SlotGroup

	/** Creates an exclusive view switch with `BrViewsOptions` over `views`. */
	constructor(options: BrViewsOptions, views: BrView[]) {
		super(() => document.createDocumentFragment(), {
			ref: options.ref,
			effect: options.effect,
			onCreate: options.onCreate,
			onRemove: options.onRemove,
		})

		this.#views = views
		this.#routerOption = options.router ?? currentActiveRouter()
		this.#fallback = options.fallback
		this.#label = options.label?.trim() || 'br:views'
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

	/**
	 * Returns `[startMarker, ...activeChildNodes, endMarker]`, creating the
	 * fragment and resolving the initial winning view on first call.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return [this.#start, ...this.#collectActiveNodes(), this.#end]
	}

	/**
	 * Unsubscribes router/media/when listeners and tears down the mounted view,
	 * fallback, and boundary markers so the switch can reopen cleanly later.
	 */
	public override remove(): void {
		// Unsubscribe before `super.remove()` so child `onRemove` hooks cannot
		// re-entrantly remount views mid-teardown.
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
		for (const view of this.#views) {
			if (view.mediaState) {
				this.#subscribers.push(view.mediaState.subscribe(resync))
			}

			if (view.whenState) {
				this.#subscribers.push(view.whenState.subscribe(resync))
			}
		}

		resync()
	}

	#onRemove(): void {
		this.#mounted = false
		this.#unsubscribeAll()
		this.#clearActive()
		clearRange(this.#start, this.#end)
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined
	}

	#clearActive(): void {
		this.#activeView = undefined
		this.#activeParams = undefined
		this.#activePath = undefined
		this.#paramsState = undefined
		this.#isFallback = false

		if (this.#activeGroup) {
			const group = this.#activeGroup
			this.#activeGroup = undefined
			unmountSlotGroup(group)
		}

		if (this.#fallbackGroup) {
			const group = this.#fallbackGroup
			this.#fallbackGroup = undefined
			unmountSlotGroup(group)
		}
	}

	#collectActiveNodes(): Node[] {
		if (this.#isFallback) {
			return collectSlotNodes(this.#fallbackGroup)
		}

		return collectSlotNodes(this.#activeGroup)
	}

	#syncDOM(): void {
		if (!this.#start || !this.#end) {
			return
		}

		syncRange(this.#start, this.#end, this.#collectActiveNodes())
	}

	#mountSlot(raw: ComponentChildren): SlotGroup {
		return mountSlotGroup(raw, () => {
			if (this.#mounted) {
				this.#syncDOM()
			}
		})
	}

	#applyTitle(view: BrView, params: Record<string, string>): void {
		if (view.title === undefined || typeof document === 'undefined') {
			return
		}

		document.title = typeof view.title === 'function'
			? view.title(params)
			: view.title
	}

	#sync(router: Router): void {
		if (!this.#mounted) {
			return
		}

		const location = router.location.value
		let winner: BrView | undefined
		let bestMatch: ViewMatch | null = null

		for (const view of this.#views) {
			const m = view.match(location)
			if (m && (!bestMatch || m.score > bestMatch.score)) {
				winner = view
				bestMatch = m
			}
		}

		if (winner && bestMatch) {
			if (winner.redirect !== undefined) {
				const targetUrl = formatUrl(resolveUrl(winner.redirect, location))
				if (targetUrl !== formatUrl(location)) {
					this.#clearActive()
					this.#syncDOM()
					router.navigate(winner.redirect, { replace: true })
				}

				return
			}

			this.#applyTitle(winner, bestMatch.params)

			if (winner === this.#activeView) {
				const paramsChanged = !shallowEqualRecord(this.#activeParams, bestMatch.params)
				const pathChanged = this.#activePath !== location.pathname

				if (!winner.keyed) {
					if (paramsChanged) {
						this.#activeParams = bestMatch.params
						this.#paramsState?.set(bestMatch.params)
					}

					this.#activePath = location.pathname
					return
				}
				else if (!paramsChanged && !pathChanged) {
					return
				}
			}

			this.#clearActive()
			this.#activeView = winner
			this.#activeParams = bestMatch.params
			this.#activePath = location.pathname

			const paramsState = new State(bestMatch.params)
			this.#paramsState = paramsState
			const ctx: BrViewContext = {
				params: paramsState,
				searchParams: router.searchParams,
				location: router.location,
				hash: router.hash,
				router,
				navigate: (to, opts) => router.navigate(to, opts),
			}

			this.#activeGroup = this.#mountSlot(winner.renderMatched(ctx))
			this.#syncDOM()
			return
		}

		if (this.#isFallback) {
			return
		}

		this.#clearActive()
		this.#isFallback = true
		if (this.#fallback !== undefined) {
			const raw = typeof this.#fallback === 'function'
				? this.#fallback()
				: this.#fallback
			this.#fallbackGroup = this.#mountSlot(raw)
		}

		this.#syncDOM()
	}
}
