import type { OptionalStateData, StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { State } from "../utils/state"
import { BrComponent } from "./component"
import { manageChildren } from "./_utils"
import './link.scss'

type _Target = (typeof BrLink.Target)[keyof typeof BrLink.Target] | (string & {})

/**
 * Configuration options for `BrLink`, supporting reactive `href`,
 * `target`, `rel`, and `download` attributes alongside `ComponentArgs`.
 */
export type BrLinkOptions = ComponentArgs<HTMLAnchorElement> & {
	href    ?: OptionalStateData<string>
	target  ?: OptionalStateData<_Target>
	rel     ?: OptionalStateData<string>
	download?: OptionalStateData<boolean | string>
}

/**
 * Reactive `<a>` anchor component supporting static or reactive child
 * component lists and reactive link attributes.
 */
export class BrLink extends BrComponent<HTMLAnchorElement> {
	#ref             ?: HTMLAnchorElement
	#options         ?: BrLinkOptions
	#children         : OptionalStateData<StateData<BrComponent<any>>[]>
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers   = new Map<State<BrComponent<any>>, () => void>()

	/** Creates an anchor component with `children` and optional `BrLinkOptions`. */
	constructor(
		children: OptionalStateData<StateData<BrComponent<any>>[]>,
		options?: BrLinkOptions
	) {
		super(() => document.createElement('a'), options)
		this.#children = children
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLAnchorElement): void {
		const opt = this.#options
		this.#ref = ref
		this.#ref.classList.add(BrLink.Classes.Link)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateHTMLStructure()
		)

		{ // href, target, rel, & download
			if (opt?.href instanceof State) {
				const sb = opt.href.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.target instanceof State) {
				const sb = opt.target.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.rel instanceof State) {
				const sb = opt.rel.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.download instanceof State) {
				const sb = opt.download.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		this.#updateAttributes()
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

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#options

		{ // href
			const href = opt?.href
			const value = href instanceof State ? href.value : href
			if (value === undefined) {
				this.#ref.removeAttribute('href')
			}
			else {
				this.#ref.setAttribute('href', value)
			}
		}

		{ // target
			const target = opt?.target
			const value = (target instanceof State ? target.value : target) ?? ''
			if (value === '') {
				this.#ref.removeAttribute('target')
			}
			else {
				this.#ref.setAttribute('target', value)
			}
		}

		{ // rel
			const rel = opt?.rel
			const value = (rel instanceof State ? rel.value : rel) ?? ''
			if (value === '') {
				this.#ref.removeAttribute('rel')
			}
			else {
				this.#ref.setAttribute('rel', value)
			}
		}

		{ // download
			const download = opt?.download
			const value = download instanceof State ? download.value : download
			if (value === true) {
				this.#ref.setAttribute('download', '')
			}
			else if (typeof value === 'string') {
				this.#ref.setAttribute('download', value)
			}
			else {
				this.#ref.removeAttribute('download')
			}
		}
	}

	#updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		const children = this.#ref_children.map(v => v.element())
		this.#ref.replaceChildren(...children)
	}

	/** CSS class names applied by `BrLink`. */
	static Classes = {
		Link: 'br:link'
	} as const

	/** Standard HTML anchor `target` values. */
	static Target = {
		Self  : '_self',
		Blank : '_blank',
		Parent: '_parent',
		Top   : '_top',
	} as const
}
