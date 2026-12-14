import type { OptionalStateData } from "../../utils/state.ts"
import type { RouterLinkOptions, RouterLinkBinding } from "../../router/link.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { bindRouterLink } from "../../router/link.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import './link.css.ts'
import type { OptionalComponentChildren } from "../_utils.ts"

/** HTML anchor `target` value from `BrLink.Target` or a custom browsing context name. */
export type BrLinkTarget = (typeof BrLink.Target)[keyof typeof BrLink.Target] | (string & {})

/**
 * Configuration options for `BrLink`, supporting reactive `href`,
 * `target`, `rel`, and `download` attributes alongside `BrElementOptions`
 * and optional router integration (`RouterLinkOptions`).
 */
export type BrLinkOptions = BrElementOptions<'a'> & RouterLinkOptions & {
	href    ?: OptionalStateData<string>
	target  ?: OptionalStateData<BrLinkTarget>
	rel     ?: OptionalStateData<string>
	download?: OptionalStateData<boolean | string>
}

/** Scoped default options inherited by descendant `BrLink` instances via `BrLink.Default`. */
export type BrLinkDefaultOptions = Pick<
	BrLinkOptions,
	'style' | 'target' | 'rel' | 'download' | 'router' | 'replace' | 'exact' | 'ariaCurrent'
>

const _linkDefault: BrDefaultScope<BrLinkDefaultOptions> = createDefaultScope('br:link:default')

/**
 * Reactive `<a>` anchor component supporting static or reactive child
 * component lists and reactive link attributes.
 */
export class BrLink extends BrElement<'a'> {
	#ref             ?: HTMLAnchorElement
	#options          : BrLinkOptions
	#resolvedOptions ?: BrLinkOptions
	#subscribers      : (() => void)[] = []
	#routerBinding   ?: RouterLinkBinding

	/** Creates an anchor component with `BrLinkOptions` and `children`. */
	constructor(
		options: BrLinkOptions,
		children: OptionalComponentChildren
	) {
		super('a', options, children, _linkDefault.key)
		this.#options = options
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLAnchorElement): void {
		const opt = _linkDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrLink.Classes.Link)

		this.#routerBinding = bindRouterLink(
			ref,
			opt,
			() => this.#readOpt('href'),
			() => this.#readOpt('target'),
			() => this.#readOpt('download')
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
	}

	#readOpt<K extends 'href' | 'target' | 'rel' | 'download'>(
		key: K
	): (BrLinkOptions[K] extends OptionalStateData<infer V> ? V | undefined : never) {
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

		{ // href
			const href = opt?.href
			const raw = href instanceof State ? href.value : href
			const value = this.#routerBinding?.resolveHref(raw) ?? raw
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

		this.#routerBinding?.syncActive()
	}

	/** Scoped default provider propagating `BrLinkDefaultOptions` to descendant `BrLink` components. */
	static Default: BrDefaultProvider<BrLinkDefaultOptions> = _linkDefault.Default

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
