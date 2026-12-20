import type { OptionalStateData } from "../../utils/state.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import type { ComponentChild, ComponentChildren, SlotGroup } from "../_utils.ts"
import { isForcedNotify, isState, State } from "../../utils/state.ts"
import { BrComponent, currentDefaultsMap, withDefaultsMap } from "../component/component.ts"
import {
	clearRange,
	collectSlotNodes,
	mountSlotGroup,
	syncRange,
	unmountSlotGroup,
} from "../_utils.ts"

/** Static or reactive list input accepted by `BrFor`. */
export type BrForEach<T> = OptionalStateData<T[]> | OptionalStateData<readonly T[]>

/** Single component or child list returned by a `BrFor` item renderer. */
export type BrForItem = ComponentChild | ComponentChildren

/** Item renderer receiving reactive `item` and `index` states. */
export type BrForRender<T> = (
	item: State<T>,
	index: State<number>
) => BrForItem

/** Fallback branch rendered when `each` is empty or `undefined`. */
export type BrForFallback =
	| ComponentChildren
	| (() => ComponentChildren)

/** Configuration options for `BrFor`. */
export type BrForOptions<T> = BrFragmentOptions & {
	key     ?: (item: T, index: number) => unknown
	fallback?: BrForFallback
}

type _Entry<T> = {
	key    : unknown
	item   : State<T>
	index  : State<number>
	group  : SlotGroup
	dispose: () => void
}

/**
 * Keyed reactive list control-flow primitive anchored between start and end
 * `Comment` markers. Reuses existing item subtrees across additions, removals,
 * and reorders while updating each entry's `item` and `index` states in place.
 */
export class BrFor<T = unknown> extends BrComponent<DocumentFragment> {
	#each           : BrForEach<T>
	#render         : BrForRender<T>
	#key           ?: (item: T, index: number) => unknown
	#fallback      ?: BrForFallback
	#label          : string
	#start         ?: Comment
	#end           ?: Comment
	#eachSubscriber?: () => void
	#mounted        = false
	#isEmpty        = false
	#entries         : _Entry<T>[] = []
	#fallbackGroup  ?: SlotGroup
	#fallbackDispose?: () => void

	/** Creates a keyed list primitive iterating `each` with `BrForOptions` and `render`. */
	constructor(
		each: BrForEach<T>,
		options: BrForOptions<T>,
		render: BrForRender<T>
	) {
		super(() => document.createDocumentFragment(), {
			ref: options.ref,
			effect: options.effect,
			onCreate: options.onCreate,
			onRemove: options.onRemove,
		})
		this.#each = each
		this.#render = render
		this.#key = options.key
		this.#fallback = options.fallback
		this.#label = options.label?.trim() || 'br:for'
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
	 * fragment and reconciling the initial list on first call.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return [this.#start, ...this.#collectActiveNodes(), this.#end]
	}

	/**
	 * Tears down list subscriptions, mounted entries, fallback, and boundary
	 * markers so the list can reopen cleanly later.
	 */
	public override remove(): void {
		// Unsubscribe `each` before `super.remove()` so child `onRemove` hooks
		// mutating `each` cannot re-entrantly reconcile mid-teardown.
		this.#mounted = false
		this.#eachSubscriber?.()
		this.#eachSubscriber = undefined
		super.remove()
	}

	#onCreate(ref: DocumentFragment): void {
		const capturedDefaults = currentDefaultsMap()
		const each = this.#each
		this.#start = document.createComment(this.#label)
		this.#end = document.createComment(`/${this.#label}`)
		ref.append(this.#start, this.#end)
		this.#mounted = true

		if (isState(each)) {
			this.#eachSubscriber = each.subscribe(
				(list) => withDefaultsMap(capturedDefaults, () => this.#reconcile(list)),
				true
			)
		}
		else {
			withDefaultsMap(capturedDefaults, () => this.#reconcile(each))
		}
	}

	#onRemove(): void {
		this.#mounted = false
		this.#eachSubscriber?.()
		this.#eachSubscriber = undefined

		const oldEntries = this.#entries
		this.#entries = []
		for (const entry of oldEntries) {
			entry.dispose()
			this.#unmountGroup(entry.group)
		}

		this.#isEmpty = false
		this.#fallbackDispose?.()
		this.#fallbackDispose = undefined
		if (this.#fallbackGroup) {
			const fb = this.#fallbackGroup
			this.#fallbackGroup = undefined
			this.#unmountGroup(fb)
		}

		clearRange(this.#start, this.#end)
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined
	}

	#mountGroup(raw: ComponentChildren): SlotGroup {
		return mountSlotGroup(raw, () => {
			if (this.#mounted) {
				this.#syncDOM()
			}
		})
	}

	#unmountGroup(group: SlotGroup): void {
		unmountSlotGroup(group)
	}

	#collectActiveNodes(): Node[] {
		if (this.#isEmpty) {
			return collectSlotNodes(this.#fallbackGroup)
		}

		const nodes: Node[] = []
		for (const entry of this.#entries) {
			nodes.push(...collectSlotNodes(entry.group))
		}

		return nodes
	}

	#syncDOM(): void {
		if (!this.#start || !this.#end) {
			return
		}

		syncRange(this.#start, this.#end, this.#collectActiveNodes())
	}

	#reconcile(rawList: readonly T[] | undefined): void {
		if (!this.#mounted) {
			return
		}

		const forced = isForcedNotify()
		const list = rawList ?? []
		if (list.length === 0) {
			const oldEntries = this.#entries
			this.#entries = []
			for (const entry of oldEntries) {
				entry.dispose()
				this.#unmountGroup(entry.group)
			}

			if (this.#isEmpty) {
				return
			}

			this.#isEmpty = true
			if (this.#fallback !== undefined) {
				let fb: ComponentChildren
				if (typeof this.#fallback === 'function') {
					const scope = State.scope(() => (this.#fallback as () => ComponentChildren)())
					this.#fallbackDispose = scope.dispose
					fb = scope.result
				}
				else {
					fb = this.#fallback
				}

				this.#fallbackGroup = this.#mountGroup(fb)
			}

			this.#syncDOM()
			return
		}

		if (this.#isEmpty) {
			this.#isEmpty = false
			this.#fallbackDispose?.()
			this.#fallbackDispose = undefined
			if (this.#fallbackGroup) {
				const fb = this.#fallbackGroup
				this.#fallbackGroup = undefined
				this.#unmountGroup(fb)
			}
		}

		// Store existing entries in per-key FIFO queues so duplicate keys reuse in order
		const pool = new Map<unknown, _Entry<T>[]>()
		for (const entry of this.#entries) {
			let queue = pool.get(entry.key)
			if (!queue) {
				queue = []
				pool.set(entry.key, queue)
			}

			queue.push(entry)
		}

		const nextEntries: _Entry<T>[] = []
		const updates: { entry: _Entry<T>, item: T, index: number }[] = []

		for (let i = 0; i < list.length; i++) {
			const item = list[i] as T
			const key = this.#key ? this.#key(item, i) : item
			const queue = pool.get(key)
			const reused = queue?.shift()

			if (reused) {
				if (queue && queue.length === 0) {
					pool.delete(key)
				}

				updates.push({ entry: reused, item, index: i })
				nextEntries.push(reused)
			}
			else {
				const itemState = new State(item)
				const indexState = new State(i)
				const scope = State.scope(() => this.#render(itemState, indexState))
				const rendered = scope.result
				const group = this.#mountGroup(
					Array.isArray(rendered) ? rendered : [rendered]
				)
				nextEntries.push({
					key,
					item: itemState,
					index: indexState,
					group,
					dispose: scope.dispose,
				})
			}
		}

		this.#entries = nextEntries

		for (const staleQueue of pool.values()) {
			for (const stale of staleQueue) {
				stale.dispose()
				this.#unmountGroup(stale.group)
			}
		}

		this.#syncDOM()

		if (updates.length > 0) {
			State.batch(() => {
				for (const update of updates) {
					if (forced && typeof update.item === 'object' && update.item !== null) {
						update.entry.item.set(update.item, false)
						update.entry.item.notify()
					}
					else {
						update.entry.item.set(update.item)
					}

					update.entry.index.set(update.index)
				}
			})
		}
	}
}
