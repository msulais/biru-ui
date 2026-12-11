import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import './card.css.ts'

/** Visual style variant preset for `BrCard`. */
export type BrCardVariant = (typeof BrCard.Variant)[keyof typeof BrCard.Variant]

/**
 * Configuration options for `BrCard`, supporting `variant`, `interactive`
 * hover/focus/keyboard activation, and ARIA attributes alongside `BrElementOptions<'div'>`.
 */
export type BrCardOptions = BrElementOptions<'div'> & {
	variant        ?: OptionalStateData<BrCardVariant>
	interactive    ?: OptionalStateData<boolean>
	role           ?: OptionalStateData<string>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
}

/** Scoped default options inherited by descendant `BrCard` instances via `BrCard.Default`. */
export type BrCardDefaultOptions = Pick<
	BrCardOptions,
	'style' | 'variant' | 'interactive' | 'role'
>

const _cardDefault: BrDefaultScope<BrCardDefaultOptions> = createDefaultScope('br:card:default')

const _INTERACTIVE_TAGS = new Set([
	'BUTTON',
	'A',
	'INPUT',
	'TEXTAREA',
	'SELECT',
	'LABEL',
	'SUMMARY',
])

const _INTERACTIVE_ROLES = new Set([
	'button',
	'link',
	'menuitem',
	'switch',
	'checkbox',
	'radio',
	'option',
	'tab',
])

function _isInteractiveTarget(target: EventTarget | null, boundary: Element): boolean {
	let node: Element | null = target instanceof Element
		? target
		: (target && typeof target === 'object' && 'parentNode' in target
			&& (target as { parentNode: unknown }).parentNode instanceof Element
			? (target as { parentNode: Element }).parentNode
			: null)

	while (node && node !== boundary) {
		if (_INTERACTIVE_TAGS.has(node.tagName)) {
			return true
		}

		const role = node.getAttribute('role')
		if (role && _INTERACTIVE_ROLES.has(role)) {
			return true
		}

		if (node.getAttribute('tabindex') !== null) {
			return true
		}

		const contentEditable = node.getAttribute('contenteditable')
		if (contentEditable !== null && contentEditable !== 'false') {
			return true
		}

		node = node.parentNode instanceof Element ? node.parentNode : null
	}

	return false
}

/**
 * Simple box card container (`<div>`) supporting `elevated` and `outlined`
 * variants and optional `interactive` background-color hover and keyboard activation.
 */
export class BrCard extends BrElement<'div'> {
	#ref             ?: HTMLDivElement
	#options          : BrCardOptions
	#resolvedOptions ?: BrCardOptions
	#subscribers      : (() => void)[] = []
	#managedTabIndex  = false
	#managedRole      = false

	/** Creates a card component with `BrCardOptions` and optional `children`. */
	constructor(options: BrCardOptions = {}, children?: OptionalComponentChildren) {
		super('div', options, children, _cardDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#isInteractive(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const interactive = opt?.interactive
		return (interactive instanceof State ? interactive.value : interactive) ?? false
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _cardDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrCard.Classes.Card)

		const attrStates = [
			opt?.variant,
			opt?.interactive,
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

		const onKeyDown = (ev: Event) => {
			if (!this.#isInteractive() || ev.defaultPrevented) {
				return
			}

			const keyEv = ev as KeyboardEvent
			if (keyEv.ctrlKey || keyEv.metaKey || keyEv.altKey) {
				return
			}

			if (keyEv.key === 'Enter' || keyEv.key === ' ') {
				if (_isInteractiveTarget(ev.target, ref)) {
					return
				}

				keyEv.preventDefault()
				ref.click()
			}
		}

		ref.addEventListener('keydown', onKeyDown)
		this.#subscribers.push(() => ref.removeEventListener('keydown', onKeyDown))

		this.#updateAttributes()
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#managedTabIndex = false
		this.#managedRole = false
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options

		const variantOpt = opt?.variant
		const rawVariant = variantOpt instanceof State ? variantOpt.value : variantOpt
		const variant = isValidEnumValue(rawVariant, BrCard.Variant)
			? rawVariant
			: BrCard.Variant.Elevated
		this.#ref.setAttribute(BrCard.Attributes.Variant, variant)

		const interactive = this.#isInteractive()
		if (interactive) {
			this.#ref.setAttribute(BrCard.Attributes.Interactive, '')
			if (this.#ref.getAttribute('tabindex') === null) {
				this.#ref.setAttribute('tabindex', '0')
				this.#managedTabIndex = true
			}
		}
		else {
			this.#ref.removeAttribute(BrCard.Attributes.Interactive)
			if (this.#managedTabIndex) {
				this.#ref.removeAttribute('tabindex')
				this.#managedTabIndex = false
			}
		}

		if (opt?.role !== undefined) {
			const role = opt.role
			const rawRole = (role instanceof State ? role.value : role)?.trim() ?? ''
			if (rawRole !== '') {
				this.#ref.setAttribute('role', rawRole)
				this.#managedRole = true
			}
			else if (interactive) {
				this.#ref.setAttribute('role', 'button')
				this.#managedRole = true
			}
			else {
				this.#ref.removeAttribute('role')
				this.#managedRole = false
			}
		}
		else if (interactive) {
			if (this.#ref.getAttribute('role') === null) {
				this.#ref.setAttribute('role', 'button')
				this.#managedRole = true
			}
		}
		else if (this.#managedRole) {
			this.#ref.removeAttribute('role')
			this.#managedRole = false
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

	/** Scoped default provider propagating `BrCardDefaultOptions` to descendant `BrCard` components. */
	static Default: BrDefaultProvider<BrCardDefaultOptions> = _cardDefault.Default

	/** CSS class names applied by `BrCard`. */
	static Classes = {
		Card: 'br:card'
	} as const

	/** Attribute names managed by `BrCard`. */
	static Attributes = {
		Variant    : 'br:variant',
		Interactive: 'br:interactive',
	} as const

	/** Available card surface variants. */
	static Variant = {
		Elevated: 'elevated',
		Outlined: 'outlined',
	} as const
}
