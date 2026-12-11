import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { manageSlot } from "../_input.ts"
import { manageChildren, renderChildren } from "../_utils.ts"
import './toolbar.css.ts'

/** Single child or child list accepted by `BrToolBar` `leading` and `trailing` slots. */
export type BrToolBarSlot = InputSlot

/** Orientation preset for `BrToolBar`. */
export type BrToolBarOrientation =
	(typeof BrToolBar.Orientation)[keyof typeof BrToolBar.Orientation]

/** Internal slot element options accepted by `BrToolBarOptions.parts`. */
export type BrToolBarParts = {
	leading ?: BrElementOptions<'div'>
	content ?: BrElementOptions<'div'>
	trailing?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrToolBar`, supporting `orientation`, `leading`
 * and `trailing` slots, ARIA attributes, and `parts` alongside `BrElementOptions<'div'>`.
 */
export type BrToolBarOptions = BrElementOptions<'div'> & {
	orientation    ?: OptionalStateData<BrToolBarOrientation>
	leading        ?: BrToolBarSlot
	trailing       ?: BrToolBarSlot
	role           ?: OptionalStateData<string>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	parts          ?: BrToolBarParts
}

/** Scoped default options inherited by descendant `BrToolBar` instances via `BrToolBar.Default`. */
export type BrToolBarDefaultOptions = Pick<
	BrToolBarOptions,
	'style' | 'orientation' | 'role'
>

const _toolBarDefault: BrDefaultScope<BrToolBarDefaultOptions> = createDefaultScope(
	'br:toolbar:default'
)

/**
 * Multipurpose flexbox toolbar and app-bar layout container (`<div>`) with
 * `leading`, middle (`children`), and `trailing` slots and optional
 * `horizontal` or `vertical` orientation.
 */
export class BrToolBar extends BrElement<'div'> {
	#ref                ?: HTMLDivElement
	#ref_leading_comp   ?: BrElement<'div'>
	#ref_content_comp   ?: BrElement<'div'>
	#ref_trailing_comp  ?: BrElement<'div'>
	#options             : BrToolBarOptions
	#resolvedOptions    ?: BrToolBarOptions
	#children            : OptionalComponentChildren
	#ref_leading         : BrComponent<any>[] = []
	#ref_children        : BrComponent<any>[] = []
	#ref_trailing        : BrComponent<any>[] = []
	#subscribers         : (() => void)[] = []
	#leadingSubscribers  = new Map<number, () => void>()
	#childSubscribers    = new Map<number, () => void>()
	#trailingSubscribers = new Map<number, () => void>()

	/** Creates a toolbar component with optional `BrToolBarOptions` and middle `children`. */
	constructor(options: BrToolBarOptions = {}, children?: OptionalComponentChildren) {
		super('div', options, undefined, _toolBarDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Resolved toolbar orientation (`'horizontal'` or `'vertical'`). */
	public get orientation(): BrToolBarOrientation {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.orientation
		const value = raw instanceof State ? raw.value : raw
		return isValidEnumValue(value, BrToolBar.Orientation)
			? value
			: BrToolBar.Orientation.Horizontal
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _toolBarDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrToolBar.Classes.ToolBar)

		const onUpdate = () => this.#updateHTMLStructure()
		manageSlot(
			opt?.leading,
			this.#ref_leading,
			this.#subscribers,
			this.#leadingSubscribers,
			onUpdate
		)
		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			onUpdate
		)
		manageSlot(
			opt?.trailing,
			this.#ref_trailing,
			this.#subscribers,
			this.#trailingSubscribers,
			onUpdate
		)

		const attrStates = [
			opt?.orientation,
			opt?.role,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		this.#updateAttributes()
		this.#updateHTMLStructure()
	}

	#onRemove(): void {
		const leadingComp = this.#ref_leading_comp
		const contentComp = this.#ref_content_comp
		const trailingComp = this.#ref_trailing_comp
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#ref_leading_comp = undefined
		this.#ref_content_comp = undefined
		this.#ref_trailing_comp = undefined

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		leadingComp?.remove()
		contentComp?.remove()
		trailingComp?.remove()

		for (const refs of [this.#ref_leading, this.#ref_children, this.#ref_trailing]) {
			refs.forEach(v => v.remove())
			refs.length = 0
		}

		for (const subs of [
			this.#leadingSubscribers,
			this.#childSubscribers,
			this.#trailingSubscribers,
		]) {
			for (const fn of subs.values()) {
				fn()
			}
			subs.clear()
		}
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		this.#ref.setAttribute('aria-orientation', this.orientation)

		if (opt?.role !== undefined) {
			const role = opt.role
			const rawRole = (role instanceof State ? role.value : role)?.trim() ?? ''
			if (rawRole !== '') {
				this.#ref.setAttribute('role', rawRole)
			}
			else {
				this.#ref.removeAttribute('role')
			}
		}
		else if (this.#ref.getAttribute('role') === null) {
			this.#ref.setAttribute('role', 'toolbar')
		}

		const attrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]
		for (const [name, attr] of attrs) {
			if (attr === undefined) {
				continue
			}

			const value = (attr instanceof State ? attr.value : attr) ?? ''
			if (value === '') {
				this.#ref.removeAttribute(name)
			}
			else {
				this.#ref.setAttribute(name, value)
			}
		}
	}

	#syncSlot(
		attrName: string,
		existing: BrElement<'div'> | undefined,
		partOpts: BrElementOptions<'div'> | undefined,
		refs: BrComponent<any>[],
		sections: Node[]
	): BrElement<'div'> | undefined {
		if (refs.length === 0) {
			existing?.remove()
			return undefined
		}

		const comp = existing ?? new BrElement('div', partOpts)
		const el = comp.element()
		el.setAttribute(attrName, '')
		renderChildren(el, refs)
		sections.push(el)
		return comp
	}

	#updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const sections: Node[] = []

		this.#ref_leading_comp = this.#syncSlot(
			BrToolBar.Attributes.Leading,
			this.#ref_leading_comp,
			opt?.parts?.leading,
			this.#ref_leading,
			sections
		)
		this.#ref_content_comp = this.#syncSlot(
			BrToolBar.Attributes.Content,
			this.#ref_content_comp,
			opt?.parts?.content,
			this.#ref_children,
			sections
		)
		this.#ref_trailing_comp = this.#syncSlot(
			BrToolBar.Attributes.Trailing,
			this.#ref_trailing_comp,
			opt?.parts?.trailing,
			this.#ref_trailing,
			sections
		)

		// Reconcile slot elements in place so unchanged slots preserve focus
		let cursor: Node | null = this.#ref.firstChild
		for (const section of sections) {
			if (cursor === section) {
				cursor = cursor.nextSibling
				continue
			}

			this.#ref.insertBefore(section, cursor)
		}

		while (cursor) {
			const next = cursor.nextSibling
			this.#ref.removeChild(cursor)
			cursor = next
		}
	}

	/** Scoped default provider propagating `BrToolBarDefaultOptions` to descendant `BrToolBar`s. */
	static Default: BrDefaultProvider<BrToolBarDefaultOptions> = _toolBarDefault.Default

	/** CSS class names applied by `BrToolBar`. */
	static Classes = {
		ToolBar: 'br:toolbar',
	} as const

	/** Attribute names managed by `BrToolBar`. */
	static Attributes = {
		Leading : 'br:leading',
		Content : 'br:content',
		Trailing: 'br:trailing',
	} as const

	/** CSS custom property names controlled by `BrToolBar`. */
	static CSSVars = {
		Gap: '--br-toolbar-gap',
	} as const

	/** Available toolbar orientations. */
	static Orientation = {
		Horizontal: 'horizontal',
		Vertical  : 'vertical',
	} as const
}
