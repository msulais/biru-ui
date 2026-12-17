import type { OptionalStateData } from "../../utils/state.ts"
import type { RouterLinkBinding } from "../../router/link.ts"
import type { BrButtonSize, BrButtonVariant } from "../button/button.ts"
import type { BrLinkOptions, BrLinkTarget } from "../link/link.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { bindRouterLink } from "../../router/link.ts"
import { BrButton } from "../button/button.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import type { OptionalComponentChildren } from "../_utils.ts"

/** Visual style variant token accepted by `BrLinkButton` (`BrButton.Variant`). */
export type BrLinkButtonVariant = BrButtonVariant

/** Size preset token accepted by `BrLinkButton` (`BrButton.Size`). */
export type BrLinkButtonSize = BrButtonSize

/** HTML anchor `target` value accepted by `BrLinkButton` (`BrLinkButton.Target`). */
export type BrLinkButtonTarget = BrLinkTarget

/**
 * Configuration options for `BrLinkButton`, combining `BrLinkOptions` with
 * reactive `variant`, `size`, and `disabled` options.
 */
export type BrLinkButtonOptions = BrLinkOptions & {
	size    ?: OptionalStateData<BrLinkButtonSize>
	variant ?: OptionalStateData<BrLinkButtonVariant[]>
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

const _linkButtonDefault: BrDefaultScope<BrLinkButtonDefaultOptions> = createDefaultScope(
	'br:link-button:default'
)

/**
 * Reactive `<a>` component styled as a `BrButton` via the shared `.br:button`
 * stylesheet, supporting link attributes, visual variants, sizes, and `disabled`.
 */
export class BrLinkButton extends BrElement<'a'> {
	#ref             ?: HTMLAnchorElement
	#options          : BrLinkButtonOptions
	#resolvedOptions ?: BrLinkButtonOptions
	#subscribers      : (() => void)[] = []
	#routerBinding   ?: RouterLinkBinding

	/** Creates a button-styled anchor component with `BrLinkButtonOptions` and `children`. */
	constructor(
		options: BrLinkButtonOptions,
		children: OptionalComponentChildren
	) {
		super('a', options, children, _linkButtonDefault.key)
		this.#options = options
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

	/** Scoped default provider propagating `BrLinkButtonDefaultOptions` to descendant `BrLinkButton` components. */
	static Default: BrDefaultProvider<BrLinkButtonDefaultOptions> = _linkButtonDefault.Default

	/** Attribute names managed by `BrLinkButton`. */
	static Attributes: typeof BrButton.Attributes = BrButton.Attributes

	/** CSS class names applied by `BrLinkButton`. */
	static Classes: typeof BrButton.Classes = BrButton.Classes

	/** Available button style variants. */
	static Variant: typeof BrButton.Variant = BrButton.Variant

	/** Available button size presets. */
	static Size: typeof BrButton.Size = BrButton.Size

	/** Standard HTML anchor `target` values. */
	static Target = {
		Self  : '_self',
		Blank : '_blank',
		Parent: '_parent',
		Top   : '_top',
	} as const
}
