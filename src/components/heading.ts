import type { OptionalStateData, State, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { isValidEnumValue } from "../utils/enums"
import { BrComponent } from "./component"
import { createDefaultScope } from "./default"
import { manageChildren, renderChildren } from "./_utils"
import './heading.scss'

type _Level = (typeof BrHeading.Level)[keyof typeof BrHeading.Level]

/**
 * Configuration options for `BrHeading`, supporting heading `level` (`1`–`6`)
 * alongside `ComponentArgs`.
 */
export type BrHeadingOptions = ComponentArgs<HTMLHeadingElement> & {
	level?: _Level
}

/** Scoped default options inherited by descendant `BrHeading` instances via `BrHeading.Default`. */
export type BrHeadingDefaultOptions = Pick<BrHeadingOptions, 'style' | 'level'>

const _headingDefault = createDefaultScope<BrHeadingDefaultOptions>('br:heading:default')

/**
 * Reactive `<h1>`–`<h6>` heading component supporting static or reactive child
 * component lists and semantic heading level selection.
 */
export class BrHeading extends BrComponent<HTMLHeadingElement> {
	#ref             ?: HTMLHeadingElement
	#children         : OptionalStateData<StateData<BrComponent<any>>[]>
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers   = new Map<State<BrComponent<any>>, () => void>()

	/** Creates a heading component with `children` and optional `BrHeadingOptions`. */
	constructor(
		children: OptionalStateData<StateData<BrComponent<any>>[]>,
		options?: BrHeadingOptions
	) {
		super(() => {
			const opt = _headingDefault.resolve(options)
			const raw = opt?.level
			const level = isValidEnumValue(raw, BrHeading.Level)
				? raw
				: BrHeading.Level.H1
			return document.createElement(`h${level}`)
		}, options, _headingDefault.key)
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLHeadingElement): void {
		this.#ref = ref
		this.#ref.classList.add(BrHeading.Classes.Heading)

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

		renderChildren(this.#ref, this.#ref_children)
	}

	/** Scoped default provider propagating `BrHeadingDefaultOptions` to descendant `BrHeading` components. */
	static Default = _headingDefault.Default

	/** CSS class names applied by `BrHeading`. */
	static Classes = {
		Heading: 'br:heading'
	} as const

	/** Available heading levels (`<h1>` through `<h6>`). */
	static Level = {
		H1: 1,
		H2: 2,
		H3: 3,
		H4: 4,
		H5: 5,
		H6: 6,
	} as const
}
