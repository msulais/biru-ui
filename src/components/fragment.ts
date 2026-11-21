import type { OptionalStateData, State, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { BrComponent } from "./component"
import { manageChildren } from "./_utils"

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

		const parent = this.#end?.parentNode
		if (parent && this.#start && this.#start.parentNode === parent) {
			let curr = this.#start.nextSibling
			while (curr && curr !== this.#end) {
				const next = curr.nextSibling
				parent.removeChild(curr)
				curr = next
			}
		}

		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined
	}

	#updateHTMLStructure(): void {
		if (!this.#start || !this.#end) {
			return
		}

		const parent = this.#end.parentNode
		if (!parent || this.#start.parentNode !== parent) {
			return
		}

		const nextNodes: Node[] = []
		for (const child of this.#ref_children) {
			nextNodes.push(...child.nodes())
		}

		const nextSet = new Set<Node>(nextNodes)
		let curr = this.#start.nextSibling
		while (curr && curr !== this.#end) {
			const next = curr.nextSibling
			if (!nextSet.has(curr)) {
				parent.removeChild(curr)
			}

			curr = next
		}

		// Insert backwards from `#end` so unchanged nodes keep their exact DOM position
		let anchor: Node = this.#end
		for (let i = nextNodes.length - 1; i >= 0; i--) {
			const node = nextNodes[i]!
			if (node.parentNode !== parent || node.nextSibling !== anchor) {
				parent.insertBefore(node, anchor)
			}

			anchor = node
		}
	}
}
