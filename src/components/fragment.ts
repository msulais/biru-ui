import type { OptionalStateData, State, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { BrComponent } from "./component"
import { clearRange, manageChildren, syncRange } from "./_utils"

/** Configuration options for `BrFragment`. */
export type BrFragmentOptions =
	Omit<ComponentArgs<DocumentFragment>, 'style' | 'events'> & {
		label?: string
	}

/**
 * Multi-node grouping primitive anchored between start and end `Comment` markers.
 * Renders children without introducing a wrapper DOM element, preserving CSS
 * combinators and structural selectors while supporting reactive child lists.
 */
export class BrFragment extends BrComponent<DocumentFragment> {
	#children         ?: OptionalStateData<StateData<BrComponent<any>>[]>
	#label             : string
	#start            ?: Comment
	#end              ?: Comment
	#ref_children      : BrComponent<any>[] = []
	#subscribers       : (() => void)[] = []
	#childSubscribers    = new Map<State<BrComponent<any>>, () => void>()

	/** Creates a fragment wrapping static or reactive `children` and optional `BrFragmentOptions`. */
	constructor(
		children?: OptionalStateData<StateData<BrComponent<any>>[]>,
		options?: BrFragmentOptions
	) {
		super(() => document.createDocumentFragment(), options)
		this.#children = children
		this.#label = options?.label?.trim() || 'br:fragment'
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
	 * Returns `[startMarker, ...childNodes, endMarker]`, creating the fragment
	 * and its child nodes on first call.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		const result: Node[] = [this.#start]
		for (const child of this.#ref_children) {
			result.push(...child.nodes())
		}

		result.push(this.#end)
		return result
	}

	#onCreate(ref: DocumentFragment): void {
		this.#start = document.createComment(this.#label)
		this.#end = document.createComment(`/${this.#label}`)
		ref.append(this.#start, this.#end)

		if (this.#children !== undefined) {
			manageChildren(
				this.#children,
				this.#ref_children,
				this.#subscribers,
				this.#childSubscribers,
				() => this.#updateHTMLStructure()
			)
		}

		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}

		this.#childSubscribers.clear()

		if (this.#ref_children) {
			this.#ref_children.forEach(v => v.remove())
			this.#ref_children.length = 0
		}

		clearRange(this.#start, this.#end)

		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined
	}

	#updateHTMLStructure(): void {
		if (!this.#start || !this.#end) {
			return
		}

		const nextNodes: Node[] = []
		for (const child of this.#ref_children) {
			nextNodes.push(...child.nodes())
		}

		syncRange(this.#start, this.#end, nextNodes)
	}
}
