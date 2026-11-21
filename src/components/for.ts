import type { OptionalStateData, StateData } from "../utils/state"
import type { BrFragmentOptions } from "./fragment"
import { State } from "../utils/state"
import { BrComponent } from "./component"
import { clearRange, syncRange } from "./_utils"

/** Static or reactive list input accepted by `BrFor`. */
export type BrForEach<T> = OptionalStateData<T[]> | OptionalStateData<readonly T[]>

/** Single component or child list returned by a `BrFor` item renderer. */
export type BrForItem = StateData<BrComponent<any>> | StateData<BrComponent<any>>[]

/** Item renderer receiving reactive `item` and `index` states. */
export type BrForRender<T> = (
	item: State<T>,
	index: State<number>
) => BrForItem

/** Fallback branch rendered when `each` is empty or `undefined`. */
export type BrForFallback =
	| StateData<BrComponent<any>>[]
	| (() => StateData<BrComponent<any>>[])

/** Configuration options for `BrFor`. */
export type BrForOptions<T> = BrFragmentOptions & {
	key     ?: (item: T, index: number) => unknown
	fallback?: BrForFallback
}

type _SlotGroup = {
	components : BrComponent<any>[]
	subscribers: (() => void)[]
}

type _Entry<T> = {
	key  : unknown
	item : State<T>
	index: State<number>
	group: _SlotGroup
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
	#entries        : _Entry<T>[] = []
	#fallbackGroup ?: _SlotGroup

	/** Creates a keyed list primitive iterating `each` with `render` and optional `BrForOptions`. */
	constructor(
		each: BrForEach<T>,
		render: BrForRender<T>,
		options?: BrForOptions<T>
	) {
		super(() => document.createDocumentFragment(), {
			effect: options?.effect,
			onCreate: options?.onCreate,
			onRemove: options?.onRemove,
		})
		this.#each = each
		this.#render = render
		this.#key = options?.key
		this.#fallback = options?.fallback
		this.#label = options?.label?.trim() || 'br:for'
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
		this.#start = document.createComment(this.#label)
		this.#end = document.createComment(`/${this.#label}`)
		ref.append(this.#start, this.#end)
		this.#mounted = true

		if (this.#each instanceof State) {
			this.#eachSubscriber = this.#each.subscribe((list) => this.#reconcile(list), true)
		}
		else {
			this.#reconcile(this.#each)
		}
	}

	#onRemove(): void {
		this.#mounted = false
		this.#eachSubscriber?.()
		this.#eachSubscriber = undefined

		const oldEntries = this.#entries
		this.#entries = []
		for (const entry of oldEntries) {
			this.#unmountGroup(entry.group)
		}

		this.#isEmpty = false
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

	#mountGroup(raw: StateData<BrComponent<any>>[]): _SlotGroup {
		const components: BrComponent<any>[] = []
		const subscribers: (() => void)[] = []

		for (let i = 0; i < raw.length; i++) {
			const slot = raw[i]!
			if (slot instanceof State) {
				components.push(slot.value)
				const sb = slot.subscribe((next) => {
					components[i]?.remove()
					components[i] = next
					if (this.#mounted) {
						this.#syncDOM()
					}
				})
				subscribers.push(sb)
			}
			else {
				components.push(slot)
			}
		}

		return { components, subscribers }
	}

	#unmountGroup(group: _SlotGroup): void {
		group.subscribers.forEach(fn => fn())
		group.subscribers.length = 0
		group.components.forEach(comp => comp.remove())
		group.components.length = 0
	}

	#collectActiveNodes(): Node[] {
		const nodes: Node[] = []
		if (this.#isEmpty) {
			if (this.#fallbackGroup) {
				for (const comp of this.#fallbackGroup.components) {
					nodes.push(...comp.nodes())
				}
			}

			return nodes
		}

		for (const entry of this.#entries) {
			for (const comp of entry.group.components) {
				nodes.push(...comp.nodes())
			}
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

		const list = rawList ?? []
		if (list.length === 0) {
			const oldEntries = this.#entries
			this.#entries = []
			for (const entry of oldEntries) {
				this.#unmountGroup(entry.group)
			}

			if (this.#isEmpty) {
				return
			}

			this.#isEmpty = true
			if (this.#fallback !== undefined) {
				const fb = typeof this.#fallback === 'function'
					? this.#fallback()
					: this.#fallback
				this.#fallbackGroup = this.#mountGroup(fb)
			}

			this.#syncDOM()
			return
		}

		if (this.#isEmpty) {
			this.#isEmpty = false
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
				const rendered = this.#render(itemState, indexState)
				const group = this.#mountGroup(
					Array.isArray(rendered) ? rendered : [rendered]
				)
				nextEntries.push({
					key,
					item: itemState,
					index: indexState,
					group,
				})
			}
		}

		this.#entries = nextEntries

		for (const staleQueue of pool.values()) {
			for (const stale of staleQueue) {
				this.#unmountGroup(stale.group)
			}
		}

		this.#syncDOM()

		if (updates.length > 0) {
			State.batch(() => {
				for (const update of updates) {
					update.entry.item.set(update.item)
					update.entry.index.set(update.index)
				}
			})
		}
	}
}
