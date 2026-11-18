import type { OptionalStateData, State, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { BrComponent } from "./component"
import { manageChildren } from "./_utils"
import './paragraph.scss'

/** Configuration options for `BrParagraph`. */
export type BrParagraphOptions = ComponentArgs<HTMLParagraphElement>

/**
 * Reactive `<p>` component supporting static or reactive child component lists.
 */
export class BrParagraph extends BrComponent<HTMLParagraphElement> {
	#ref             ?: HTMLParagraphElement
	#children         : OptionalStateData<StateData<BrComponent<any>>[]>
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers   = new Map<State<BrComponent<any>>, () => void>()

	/** Creates a paragraph component with `children` and optional `BrParagraphOptions`. */
	constructor(
		children: OptionalStateData<StateData<BrComponent<any>>[]>,
		options?: BrParagraphOptions
	) {
		super(() => document.createElement('p'), options)
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLParagraphElement): void {
		this.#ref = ref
		this.#ref.classList.add(BrParagraph.Classes.Paragraph)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateHTMLStructure()
		)

		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		if (this.#ref_children) {
			this.#ref_children.forEach(v => v.remove())
			this.#ref_children.length = 0
		}

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}

		this.#childSubscribers.clear()
	}

	#updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		const children = this.#ref_children.map(v => v.element())
		this.#ref.replaceChildren(...children)
	}

	/** CSS class names applied by `BrParagraph`. */
	static Classes = {
		Paragraph: 'br:paragraph'
	} as const
}
