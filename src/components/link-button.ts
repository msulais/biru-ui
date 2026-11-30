import type { OptionalStateData, StateData } from "../utils/state"
import type { BrRouterLinkBinding } from "../router/link"
import type { BrLinkOptions } from "./link"
import { State } from "../utils/state"
import { bindRouterLink } from "../router/link"
import { BrComponent } from "./component"
import { BrButton } from "./button"
import { createDefaultScope } from "./default"
import { manageChildren, renderChildren } from "./_utils"

type _Variant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
type _Size = (typeof BrButton.Size)[keyof typeof BrButton.Size]

/**
 * Configuration options for `BrLinkButton`, combining `BrLinkOptions` with
 * reactive `variant`, `size`, and `disabled` options.
 */
export type BrLinkButtonOptions = BrLinkOptions & {
	size    ?: OptionalStateData<_Size>
	variant ?: OptionalStateData<_Variant[]>
	disabled?: OptionalStateData<boolean>
}

/** Scoped default options inherited by descendant `BrLinkButton` instances via `BrLinkButton.Default`. */
export type BrLinkButtonDefaultOptions = Pick<
	BrLinkButtonOptions,
	| 'style'
	| 'size'
	| 'variant'
	| 'disabled'
	| 'target'
	| 'rel'
	| 'download'
	| 'router'
	| 'replace'
	| 'exact'
	| 'ariaCurrent'
>

const _linkButtonDefault = createDefaultScope<BrLinkButtonDefaultOptions>(
	'br:link-button:default'
)

/**
 * Reactive `<a>` component styled as a `BrButton` via the shared `.br:button`
 * stylesheet, supporting link attributes, visual variants, sizes, and `disabled`.
 */
export class BrLinkButton extends BrComponent<HTMLAnchorElement> {
	#ref             ?: HTMLAnchorElement
	#options          : BrLinkButtonOptions
	#resolvedOptions ?: BrLinkButtonOptions
	#children         : OptionalStateData<StateData<BrComponent<any>>[]>
	#ref_children     : BrComponent<any>[] = []
	#subscribers      : (() => void)[] = []
	#childSubscribers   = new Map<State<BrComponent<any>>, () => void>()
	#routerBinding   ?: BrRouterLinkBinding

	/** Creates a button-styled anchor component with `BrLinkButtonOptions` and `children`. */
	constructor(
		options: BrLinkButtonOptions,
		children: OptionalStateData<StateData<BrComponent<any>>[]>
	) {
		super(() => document.createElement('a'), options, _linkButtonDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLAnchorElement): void {
		const opt = _linkButtonDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrLinkButton.Classes.Button)

		this.#routerBinding = bindRouterLink(
			ref,
			opt,
			() => this.#readOpt('href'),
			() => this.#readOpt('target'),
			() => this.#readOpt('download'),
			() => Boolean(this.#readOpt('disabled'))
		)

		manageChildren(
			this.#children,
			this.#ref_children,
			this.#subscribers,
			this.#childSubscribers,
			() => this.#updateHTMLStructure()
		)

		{ // href, target, rel, download, variant, size, & disabled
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
			if (opt?.variant instanceof State) {
				const sb = opt.variant.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.size instanceof State) {
				const sb = opt.size.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
			if (opt?.disabled instanceof State) {
				const sb = opt.disabled.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		this.#updateAttributes()
		this.#updateHTMLStructure()
	}

	#readOpt<K extends 'href' | 'target' | 'download' | 'disabled'>(
		key: K
	): (BrLinkButtonOptions[K] extends OptionalStateData<infer V> ? V | undefined : never) {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = opt?.[key]
		return (raw instanceof State ? raw.value : raw) as any
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#routerBinding?.cleanup()
		this.#routerBinding = undefined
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

		const opt = this.#resolvedOptions ?? this.#options
		let isDisabled = false

		{ // disabled
			const disabled = opt?.disabled
			isDisabled = (disabled instanceof State ? disabled.value : disabled) ?? false
			if (isDisabled) {
				this.#ref.setAttribute('aria-disabled', 'true')
			}
			else {
				this.#ref.removeAttribute('aria-disabled')
			}
		}

		{ // href
			const href = opt?.href
			const raw = href instanceof State ? href.value : href
			const value = this.#routerBinding?.resolveHref(raw) ?? raw
			if (isDisabled || value === undefined) {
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

		{ // variant
			const variant = opt?.variant
			const raw = variant instanceof State ? variant.value : variant
			const value = (raw ?? [BrButton.Variant.Colored]).join(' ')
			if (value === '') {
				this.#ref.removeAttribute(BrLinkButton.Attributes.Variant)
			}
			else {
				this.#ref.setAttribute(BrLinkButton.Attributes.Variant, value)
			}
		}

		{ // size
			const size = opt?.size
			const value = (size instanceof State ? size.value : size) ?? ''
			if (value === '') {
				this.#ref.removeAttribute(BrLinkButton.Attributes.Size)
			}
			else {
				this.#ref.setAttribute(BrLinkButton.Attributes.Size, value)
			}
		}

		this.#routerBinding?.syncActive()
	}

	#updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		renderChildren(this.#ref, this.#ref_children)
	}

	/** Scoped default provider propagating `BrLinkButtonDefaultOptions` to descendant `BrLinkButton` components. */
	static Default = _linkButtonDefault.Default

	/** Attribute names managed by `BrLinkButton`. */
	static Attributes = BrButton.Attributes

	/** CSS class names applied by `BrLinkButton`. */
	static Classes = BrButton.Classes

	/** Available button style variants. */
	static Variant = BrButton.Variant

	/** Available button size presets. */
	static Size = BrButton.Size

	/** Standard HTML anchor `target` values. */
	static Target = {
		Self  : '_self',
		Blank : '_blank',
		Parent: '_parent',
		Top   : '_top',
	} as const
}
