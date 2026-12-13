import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { InputSlot } from "../_input.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { ArrowKeyboardDown } from "../../enums/icons.enum.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { BrIcon } from "../icon/icon.ts"
import { manageSlot } from "../_input.ts"
import { isEditableTarget, manageChildren, renderChildren, syncChildren } from "../_utils.ts"
import './expander.css.ts'

/** Visual style variant preset for `BrExpander`. */
export type BrExpanderVariant =
	(typeof BrExpander.Variant)[keyof typeof BrExpander.Variant]

/** Size preset for `BrExpander`. */
export type BrExpanderSize =
	(typeof BrExpander.Size)[keyof typeof BrExpander.Size]

/** Single child or child list accepted by `BrExpander` header slots. */
export type BrExpanderSlot = InputSlot

/** Internal descendant element options accepted by `BrExpanderOptions.parts`. */
export type BrExpanderParts = {
	summary  ?: BrElementOptions<'summary'>
	leading  ?: BrElementOptions<'div'>
	header   ?: BrElementOptions<'div'>
	title    ?: BrElementOptions<'div'>
	subtitle ?: BrElementOptions<'div'>
	trailing ?: BrElementOptions<'div'>
	indicator?: BrElementOptions<'span'>
	content  ?: BrElementOptions<'div'>
}

/**
 * Configuration options for `BrExpander`, wrapping native `<details>` and `<summary>`
 * with reactive `open`, `name` (native accordion grouping), `title`, `subtitle`,
 * `leading`, `trailing`, `hideIcon`, `disabled`, `variant`, `size`, and `parts`.
 */
export type BrExpanderOptions = BrElementOptions<'details'> & {
	title          ?: BrExpanderSlot
	subtitle       ?: BrExpanderSlot
	leading        ?: BrExpanderSlot
	trailing       ?: BrExpanderSlot
	open           ?: OptionalStateData<boolean>
	name           ?: OptionalStateData<string>
	disabled       ?: OptionalStateData<boolean>
	hideIcon       ?: OptionalStateData<boolean>
	variant        ?: OptionalStateData<BrExpanderVariant>
	size           ?: OptionalStateData<BrExpanderSize>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
	onToggle       ?: (open: boolean, ev: Event) => unknown
	parts          ?: BrExpanderParts
}

/** Scoped default options inherited by descendant `BrExpander` instances via `BrExpander.Default`. */
export type BrExpanderDefaultOptions = Pick<
	BrExpanderOptions,
	'style' | 'variant' | 'size' | 'hideIcon' | 'disabled'
>

const _expanderDefault: BrDefaultScope<BrExpanderDefaultOptions> = createDefaultScope(
	'br:expander:default'
)

function _syncStringAttr(
	el: HTMLElement,
	attr: string,
	value: OptionalStateData<string> | undefined,
	subscribers: (() => void)[]
): void {
	if (value === undefined) {
		return
	}

	const apply = (raw: string | undefined): void => {
		if (raw === undefined || raw === '') {
			el.removeAttribute(attr)
		}
		else {
			el.setAttribute(attr, raw)
		}
	}

	if (value instanceof State) {
		apply(value.value)
		subscribers.push(value.subscribe(apply))
	}
	else {
		apply(value)
	}
}

/**
 * Collapsible disclosure container built on native `<details>` and `<summary>`,
 * supporting `[name]` accordion grouping, `title`, `subtitle`, `leading`, `trailing`,
 * and an optional rotating chevron indicator.
 */
export class BrExpander extends BrElement<'details'> {
	#ref              ?: HTMLDetailsElement
	#options           : BrExpanderOptions
	#resolvedOptions  ?: BrExpanderOptions
	#children         ?: OptionalComponentChildren
	#subscribers       : (() => void)[] = []
	#leadingRefs       : BrComponent<any>[] = []
	#leadingChildSubs  = new Map<number, () => void>()
	#titleRefs         : BrComponent<any>[] = []
	#titleChildSubs    = new Map<number, () => void>()
	#subtitleRefs      : BrComponent<any>[] = []
	#subtitleChildSubs = new Map<number, () => void>()
	#trailingRefs      : BrComponent<any>[] = []
	#trailingChildSubs = new Map<number, () => void>()
	#contentRefs       : BrComponent<any>[] = []
	#contentChildSubs  = new Map<number, () => void>()
	#summaryComp      ?: BrElement<'summary'>
	#leadingComp      ?: BrElement<'div'>
	#headerComp       ?: BrElement<'div'>
	#titleComp        ?: BrElement<'div'>
	#subtitleComp     ?: BrElement<'div'>
	#trailingComp     ?: BrElement<'div'>
	#indicatorComp    ?: BrElement<'span'>
	#indicatorIcon    ?: BrIcon
	#contentComp      ?: BrElement<'div'>
	#hideIcon          = false
	#disabled          = false
	#syncingOpen       = false

	/** Creates an expander component with `BrExpanderOptions` and optional body `children`. */
	constructor(options: BrExpanderOptions = {}, children?: OptionalComponentChildren) {
		super('details', options, undefined, _expanderDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Opens the `<details>` disclosure if not disabled. */
	public expand(): void {
		if (this.#ref && !this.#disabled) {
			this.#setDomOpen(true)
			const opt = this.#resolvedOptions ?? this.#options
			if (opt.open instanceof State && opt.open.value !== true) {
				this.#syncingOpen = true
				try {
					opt.open.set(true)
				}
				finally {
					this.#syncingOpen = false
				}
			}
		}
	}

	/** Closes the `<details>` disclosure if not disabled. */
	public collapse(): void {
		if (this.#ref && !this.#disabled) {
			this.#setDomOpen(false)
			const opt = this.#resolvedOptions ?? this.#options
			if (opt.open instanceof State && opt.open.value !== false) {
				this.#syncingOpen = true
				try {
					opt.open.set(false)
				}
				finally {
					this.#syncingOpen = false
				}
			}
		}
	}

	/** Toggles the `<details>` open state if not disabled. */
	public toggle(): void {
		if (!this.#ref || this.#disabled) {
			return
		}

		if (this.#ref.open) {
			this.collapse()
		}
		else {
			this.expand()
		}
	}

	#setDomOpen(next: boolean): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		ref.open = next
		if (next) {
			ref.setAttribute('open', '')
		}
		else {
			ref.removeAttribute('open')
		}
	}

	#renderSummary(): void {
		const summaryEl = this.#summaryComp?.element()
		if (!summaryEl) {
			return
		}

		const parts = (this.#resolvedOptions ?? this.#options).parts
		const nodes: HTMLElement[] = []

		if (this.#leadingRefs.length > 0) {
			const comp = this.#leadingComp ?? new BrElement('div', parts?.leading)
			this.#leadingComp = comp
			const el = comp.element()
			el.setAttribute(BrExpander.Attributes.Leading, '')
			renderChildren(el, this.#leadingRefs)
			nodes.push(el)
		}
		else {
			this.#leadingComp?.remove()
			this.#leadingComp = undefined
		}

		const headerComp = this.#headerComp ?? new BrElement('div', parts?.header)
		this.#headerComp = headerComp
		const headerEl = headerComp.element()
		headerEl.setAttribute(BrExpander.Attributes.Header, '')

		const headerNodes: HTMLElement[] = []

		if (this.#titleRefs.length > 0) {
			const titleComp = this.#titleComp ?? new BrElement('div', parts?.title)
			this.#titleComp = titleComp
			const titleEl = titleComp.element()
			titleEl.setAttribute(BrExpander.Attributes.Title, '')
			renderChildren(titleEl, this.#titleRefs)
			headerNodes.push(titleEl)
		}
		else {
			this.#titleComp?.remove()
			this.#titleComp = undefined
		}

		if (this.#subtitleRefs.length > 0) {
			const subComp = this.#subtitleComp ?? new BrElement('div', parts?.subtitle)
			this.#subtitleComp = subComp
			const subEl = subComp.element()
			subEl.setAttribute(BrExpander.Attributes.Subtitle, '')
			renderChildren(subEl, this.#subtitleRefs)
			headerNodes.push(subEl)
		}
		else {
			this.#subtitleComp?.remove()
			this.#subtitleComp = undefined
		}

		syncChildren(headerEl, headerNodes)
		nodes.push(headerEl)

		if (this.#trailingRefs.length > 0) {
			const comp = this.#trailingComp ?? new BrElement('div', parts?.trailing)
			this.#trailingComp = comp
			const el = comp.element()
			el.setAttribute(BrExpander.Attributes.Trailing, '')
			renderChildren(el, this.#trailingRefs)
			nodes.push(el)
		}
		else {
			this.#trailingComp?.remove()
			this.#trailingComp = undefined
		}

		if (!this.#hideIcon) {
			if (!this.#indicatorComp) {
				this.#indicatorIcon = new BrIcon(ArrowKeyboardDown)
				this.#indicatorComp = new BrElement('span', parts?.indicator, [this.#indicatorIcon])
			}
			const indEl = this.#indicatorComp.element()
			indEl.setAttribute(BrExpander.Attributes.Indicator, '')
			indEl.setAttribute('aria-hidden', 'true')
			nodes.push(indEl)
		}
		else {
			this.#indicatorComp?.remove()
			this.#indicatorComp = undefined
			this.#indicatorIcon = undefined
		}

		syncChildren(summaryEl, nodes)
	}

	#renderContent(): void {
		const contentEl = this.#contentComp?.element()
		if (!contentEl) {
			return
		}

		renderChildren(contentEl, this.#contentRefs)
	}

	#onCreate(ref: HTMLDetailsElement): void {
		const opt = _expanderDefault.resolve(this.#options) ?? {}
		this.#resolvedOptions = opt
		this.#ref = ref
		ref.classList.add(BrExpander.Classes.Expander)

		const summaryComp = new BrElement('summary', opt.parts?.summary)
		this.#summaryComp = summaryComp
		const summaryEl = summaryComp.element()

		const contentComp = new BrElement('div', opt.parts?.content)
		this.#contentComp = contentComp
		const contentEl = contentComp.element()
		contentEl.setAttribute(BrExpander.Attributes.Content, '')

		ref.replaceChildren(summaryEl, contentEl)

		const applyVariant = (raw: BrExpanderVariant | undefined): void => {
			const next = isValidEnumValue(raw, BrExpander.Variant)
				? raw
				: BrExpander.Variant.Elevated
			ref.setAttribute(BrExpander.Attributes.Variant, next)
		}

		if (opt.variant instanceof State) {
			applyVariant(opt.variant.value)
			this.#subscribers.push(opt.variant.subscribe(applyVariant))
		}
		else {
			applyVariant(opt.variant)
		}

		const applySize = (raw: BrExpanderSize | undefined): void => {
			const next = isValidEnumValue(raw, BrExpander.Size)
				? raw
				: BrExpander.Size.Medium
			ref.setAttribute(BrExpander.Attributes.Size, next)
		}

		if (opt.size instanceof State) {
			applySize(opt.size.value)
			this.#subscribers.push(opt.size.subscribe(applySize))
		}
		else {
			applySize(opt.size)
		}

		const applyDisabled = (raw: boolean | undefined): void => {
			this.#disabled = raw ?? false
			if (this.#disabled) {
				ref.setAttribute('aria-disabled', 'true')
				summaryEl.setAttribute('aria-disabled', 'true')
				summaryEl.setAttribute('tabindex', '-1')
			}
			else {
				ref.removeAttribute('aria-disabled')
				summaryEl.removeAttribute('aria-disabled')
				summaryEl.removeAttribute('tabindex')
			}
		}

		if (opt.disabled instanceof State) {
			applyDisabled(opt.disabled.value)
			this.#subscribers.push(opt.disabled.subscribe(applyDisabled))
		}
		else {
			applyDisabled(opt.disabled)
		}

		const applyHideIcon = (raw: boolean | undefined): void => {
			this.#hideIcon = raw ?? false
			this.#renderSummary()
		}

		if (opt.hideIcon instanceof State) {
			this.#hideIcon = opt.hideIcon.value ?? false
			this.#subscribers.push(opt.hideIcon.subscribe(applyHideIcon))
		}
		else {
			this.#hideIcon = opt.hideIcon ?? false
		}

		const applyOpen = (raw: boolean | undefined): void => {
			if (this.#syncingOpen) {
				return
			}

			this.#setDomOpen(raw ?? false)
		}

		if (opt.open instanceof State) {
			applyOpen(opt.open.value)
			this.#subscribers.push(opt.open.subscribe(applyOpen))
		}
		else if (opt.open !== undefined) {
			applyOpen(opt.open)
		}

		_syncStringAttr(ref, 'name', opt.name, this.#subscribers)
		_syncStringAttr(ref, 'aria-label', opt.ariaLabel, this.#subscribers)
		_syncStringAttr(ref, 'aria-labelledby', opt.ariaLabelledBy, this.#subscribers)
		_syncStringAttr(ref, 'aria-describedby', opt.ariaDescribedBy, this.#subscribers)

		const onSummaryClick = (ev: Event): void => {
			if (this.#disabled) {
				ev.preventDefault()
			}
		}

		const onSummaryKeyDown = (ev: Event): void => {
			if (!this.#disabled || isEditableTarget(ev.target)) {
				return
			}

			const key = (ev as KeyboardEvent).key
			if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
				ev.preventDefault()
			}
		}

		const onToggle = (ev: Event): void => {
			const isOpen = Boolean(ref.open || ref.getAttribute('open') !== null)
			if (opt.open instanceof State && opt.open.value !== isOpen) {
				this.#syncingOpen = true
				try {
					opt.open.set(isOpen)
				}
				finally {
					this.#syncingOpen = false
				}
			}

			opt.onToggle?.(isOpen, ev)
		}

		summaryEl.addEventListener('click', onSummaryClick)
		summaryEl.addEventListener('keydown', onSummaryKeyDown)
		ref.addEventListener('toggle', onToggle)
		this.#subscribers.push(() => {
			summaryEl.removeEventListener('click', onSummaryClick)
			summaryEl.removeEventListener('keydown', onSummaryKeyDown)
			ref.removeEventListener('toggle', onToggle)
		})

		manageSlot(
			opt.leading,
			this.#leadingRefs,
			this.#subscribers,
			this.#leadingChildSubs,
			() => this.#renderSummary()
		)

		manageSlot(
			opt.title,
			this.#titleRefs,
			this.#subscribers,
			this.#titleChildSubs,
			() => this.#renderSummary()
		)

		manageSlot(
			opt.subtitle,
			this.#subtitleRefs,
			this.#subscribers,
			this.#subtitleChildSubs,
			() => this.#renderSummary()
		)

		manageSlot(
			opt.trailing,
			this.#trailingRefs,
			this.#subscribers,
			this.#trailingChildSubs,
			() => this.#renderSummary()
		)

		manageChildren(
			this.#children,
			this.#contentRefs,
			this.#subscribers,
			this.#contentChildSubs,
			() => this.#renderContent()
		)

		this.#renderSummary()
		this.#renderContent()
	}

	#onRemove(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers = []

		this.#leadingChildSubs.forEach(fn => fn())
		this.#leadingChildSubs.clear()
		this.#titleChildSubs.forEach(fn => fn())
		this.#titleChildSubs.clear()
		this.#subtitleChildSubs.forEach(fn => fn())
		this.#subtitleChildSubs.clear()
		this.#trailingChildSubs.forEach(fn => fn())
		this.#trailingChildSubs.clear()
		this.#contentChildSubs.forEach(fn => fn())
		this.#contentChildSubs.clear()

		this.#leadingRefs.forEach(v => v.remove())
		this.#leadingRefs = []
		this.#titleRefs.forEach(v => v.remove())
		this.#titleRefs = []
		this.#subtitleRefs.forEach(v => v.remove())
		this.#subtitleRefs = []
		this.#trailingRefs.forEach(v => v.remove())
		this.#trailingRefs = []
		this.#contentRefs.forEach(v => v.remove())
		this.#contentRefs = []

		this.#leadingComp?.remove()
		this.#leadingComp = undefined
		this.#titleComp?.remove()
		this.#titleComp = undefined
		this.#subtitleComp?.remove()
		this.#subtitleComp = undefined
		this.#headerComp?.remove()
		this.#headerComp = undefined
		this.#trailingComp?.remove()
		this.#trailingComp = undefined
		this.#indicatorComp?.remove()
		this.#indicatorComp = undefined
		this.#indicatorIcon = undefined
		this.#summaryComp?.remove()
		this.#summaryComp = undefined
		this.#contentComp?.remove()
		this.#contentComp = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
	}

	/** Scoped default provider propagating `BrExpanderDefaultOptions` to descendant `BrExpander` instances. */
	public static Default: BrDefaultProvider<BrExpanderDefaultOptions> = _expanderDefault.Default

	/** Default CSS class names used by `BrExpander`. */
	public static Classes = {
		Expander: 'br:expander',
	} as const

	/** Custom attributes managed by `BrExpander`. */
	public static Attributes = {
		Variant  : 'br:variant',
		Size     : 'br:size',
		Leading  : 'br:leading',
		Header   : 'br:header',
		Title    : 'br:title',
		Subtitle : 'br:subtitle',
		Trailing : 'br:trailing',
		Indicator: 'br:indicator',
		Content  : 'br:content',
	} as const

	/** Visual style variant presets for `BrExpander`. */
	public static Variant = {
		Elevated   : 'elevated',
		Outlined   : 'outlined',
		Tonal      : 'tonal',
		Transparent: 'transparent',
	} as const

	/** Size presets for `BrExpander`. */
	public static Size = {
		Small : 'small',
		Medium: 'medium',
	} as const
}
