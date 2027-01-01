import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import { manageChildren, renderChildren } from "../_utils.ts"
import './skeleton.css.ts'

/** Shape preset for `BrSkeleton`. */
export type BrSkeletonVariant = (typeof BrSkeleton.Variant)[keyof typeof BrSkeleton.Variant]

/** Loading animation style for `BrSkeleton`. */
export type BrSkeletonAnimation = (typeof BrSkeleton.Animation)[keyof typeof BrSkeleton.Animation]

/**
 * Configuration options for `BrSkeleton`, supporting shape `variant`, `animation`
 * presets, reactive `loading` state, sizing (`width`, `height`, `aspectRatio`, `radius`),
 * multi-line text placeholders (`lines`, `lastLineWidth`), `inline` layout, and ARIA
 * attributes alongside `BrElementOptions<'div'>`.
 */
export type BrSkeletonOptions = BrElementOptions<'div'> & {
	variant        ?: OptionalStateData<BrSkeletonVariant>
	animation      ?: OptionalStateData<BrSkeletonAnimation>
	loading        ?: OptionalStateData<boolean>
	width          ?: OptionalStateData<number | string>
	height         ?: OptionalStateData<number | string>
	aspectRatio    ?: OptionalStateData<string>
	radius         ?: OptionalStateData<number | string>
	lines          ?: OptionalStateData<number>
	lastLineWidth  ?: OptionalStateData<number | string>
	inline         ?: OptionalStateData<boolean>
	ariaLabel      ?: OptionalStateData<string>
	ariaLabelledBy ?: OptionalStateData<string>
	ariaDescribedBy?: OptionalStateData<string>
}

/** Scoped default options inherited by descendant `BrSkeleton` instances via `BrSkeleton.Default`. */
export type BrSkeletonDefaultOptions = Pick<
	BrSkeletonOptions,
	| 'style'
	| 'variant'
	| 'animation'
	| 'loading'
	| 'width'
	| 'height'
	| 'aspectRatio'
	| 'radius'
	| 'lines'
	| 'lastLineWidth'
	| 'inline'
	| 'ariaLabel'
>

const _skeletonDefault: BrDefaultScope<BrSkeletonDefaultOptions> = createDefaultScope(
	'br:skeleton:default'
)

function _readOption<T>(v: OptionalStateData<T> | undefined): T | undefined {
	return isState(v) ? v.value : v
}

function _normalizeCssLength(raw: number | string | undefined): string | undefined {
	if (typeof raw === 'number') {
		return Number.isFinite(raw) && raw >= 0 ? `${raw}px` : undefined
	}

	if (typeof raw === 'string') {
		const trimmed = raw.trim()
		return trimmed.length > 0 ? trimmed : undefined
	}

	return undefined
}

function _normalizeAspectRatio(raw: string | undefined): string | undefined {
	if (typeof raw !== 'string') {
		return undefined
	}

	const trimmed = raw.trim()
	return trimmed.length > 0 ? trimmed : undefined
}

function _normalizeLines(raw: unknown): number {
	if (typeof raw !== 'number' || !Number.isFinite(raw)) {
		return 1
	}

	return Math.max(1, Math.floor(raw))
}

/**
 * Reactive loading placeholder component supporting `text`, `rectangular`,
 * `rounded`, and `circular` variants, `shimmer`/`pulse`/`none` animations,
 * multi-line text stacks (`lines`), and layout-preserving content wrapping
 * (`loading` + `children`).
 */
export class BrSkeleton extends BrElement<'div'> {
	#ref                   ?: HTMLDivElement
	#contentEl             ?: HTMLDivElement
	#lineEls                : HTMLSpanElement[] = []
	#options                : BrSkeletonOptions
	#resolvedOptions       ?: BrSkeletonOptions
	#children              ?: OptionalComponentChildren
	#childRefs              : BrComponent<any>[] = []
	#childSubs              = new Map<number, () => void>()
	#subscribers            : (() => void)[] = []
	#managedCssVars         = new Set<string>()
	#managedRole            = false
	#managedAriaBusy        = false
	#managedAriaHidden      = false
	#managedAriaAttrs       = new Set<string>()

	/** Creates a skeleton placeholder with optional `BrSkeletonOptions` and wrapped `children`. */
	constructor(options: BrSkeletonOptions = {}, children?: OptionalComponentChildren) {
		super('div', options, undefined, _skeletonDefault.key)
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Resolved visual shape preset (`'text'`, `'rectangular'`, `'rounded'`, or `'circular'`). */
	public get variant(): BrSkeletonVariant {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.variant)
		return isValidEnumValue(raw, BrSkeleton.Variant)
			? raw
			: BrSkeleton.Variant.Text
	}

	/** Resolved loading animation mode (`'shimmer'`, `'pulse'`, or `'none'`). */
	public get animation(): BrSkeletonAnimation {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.animation)
		return isValidEnumValue(raw, BrSkeleton.Animation)
			? raw
			: BrSkeleton.Animation.Shimmer
	}

	/** Whether the skeleton is currently in its loading state (defaults to `true`). */
	public get loading(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		const raw = _readOption(opt?.loading)
		return raw === undefined ? true : Boolean(raw)
	}

	/** Normalized number of rendered text lines (`>= 1`, defaults to `1`). */
	public get lines(): number {
		const opt = this.#resolvedOptions ?? this.#options
		return _normalizeLines(_readOption(opt?.lines))
	}

	/** Whether the skeleton uses inline layout (`inline`, defaults to `false`). */
	public get inline(): boolean {
		const opt = this.#resolvedOptions ?? this.#options
		return Boolean(_readOption(opt?.inline))
	}

	/** Whether wrapped user children are currently mounted inside this skeleton. */
	public get hasChildren(): boolean {
		return this.#childRefs.length > 0
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = _skeletonDefault.resolve(this.#options)
		this.#resolvedOptions = opt
		this.#ref = ref
		this.#ref.classList.add(BrSkeleton.Classes.Skeleton)

		if (this.#children !== undefined) {
			manageChildren(
				this.#children,
				this.#childRefs,
				this.#subscribers,
				this.#childSubs,
				() => this.#sync()
			)
		}

		const states = [
			opt?.variant,
			opt?.animation,
			opt?.loading,
			opt?.width,
			opt?.height,
			opt?.aspectRatio,
			opt?.radius,
			opt?.lines,
			opt?.lastLineWidth,
			opt?.inline,
			opt?.ariaLabel,
			opt?.ariaLabelledBy,
			opt?.ariaDescribedBy,
		]
		for (const prop of states) {
			if (prop instanceof State) {
				this.#subscribers.push(prop.subscribe(() => this.#sync()))
			}
		}

		this.#sync()
	}

	#setCssVar(name: string, value: string | undefined): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		if (value !== undefined) {
			ref.style.setProperty(name, value)
			this.#managedCssVars.add(name)
		}
		else if (this.#managedCssVars.has(name)) {
			ref.style.removeProperty(name)
			this.#managedCssVars.delete(name)
		}
	}

	#syncStructure(hasChildren: boolean, lines: number, isLoading: boolean): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		if (hasChildren) {
			if (!this.#contentEl) {
				const content = document.createElement('div')
				content.setAttribute('br:content', '')
				this.#contentEl = content
			}

			renderChildren(this.#contentEl, this.#childRefs)

			if (isLoading) {
				this.#contentEl.setAttribute('aria-hidden', 'true')
				this.#contentEl.setAttribute('inert', '')
			}
			else {
				this.#contentEl.removeAttribute('aria-hidden')
				this.#contentEl.removeAttribute('inert')
			}

			if (this.#lineEls.length > 0) {
				this.#lineEls.length = 0
			}

			if (ref.childNodes.length !== 1 || ref.firstChild !== this.#contentEl) {
				ref.replaceChildren(this.#contentEl)
			}

			return
		}

		if (this.#contentEl) {
			this.#contentEl.replaceChildren()
		}

		if (lines > 1) {
			let changed = this.#lineEls.length !== lines
				|| ref.childNodes.length !== lines
			while (this.#lineEls.length < lines) {
				const line = document.createElement('span')
				line.setAttribute('br:line', '')
				line.setAttribute('aria-hidden', 'true')
				this.#lineEls.push(line)
				changed = true
			}

			if (this.#lineEls.length > lines) {
				this.#lineEls.length = lines
				changed = true
			}

			if (!changed) {
				for (let i = 0; i < lines; i++) {
					if (ref.childNodes[i] !== this.#lineEls[i]) {
						changed = true
						break
					}
				}
			}

			if (changed) {
				ref.replaceChildren(...this.#lineEls)
			}

			return
		}

		if (this.#lineEls.length > 0 || ref.childNodes.length > 0) {
			this.#lineEls.length = 0
			ref.replaceChildren()
		}
	}

	#syncAccessibility(hasChildren: boolean, isLoading: boolean): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const ariaEntries: [string, string][] = []
		const optionalAttrs: [string, OptionalStateData<string> | undefined][] = [
			['aria-label', opt?.ariaLabel],
			['aria-labelledby', opt?.ariaLabelledBy],
			['aria-describedby', opt?.ariaDescribedBy],
		]

		for (const [name, prop] of optionalAttrs) {
			const val = prop !== undefined ? (_readOption<string>(prop) ?? '').trim() : ''
			if (val !== '') {
				ariaEntries.push([name, val])
			}
		}

		const hasAnnouncement = ariaEntries.length > 0

		if (isLoading) {
			for (const [name, val] of ariaEntries) {
				ref.setAttribute(name, val)
				this.#managedAriaAttrs.add(name)
			}

			for (const prev of [...this.#managedAriaAttrs]) {
				if (!ariaEntries.some(([name]) => name === prev)) {
					ref.removeAttribute(prev)
					this.#managedAriaAttrs.delete(prev)
				}
			}

			if (hasAnnouncement) {
				if (ref.getAttribute('role') === null) {
					ref.setAttribute('role', 'status')
					this.#managedRole = true
				}

				ref.setAttribute('aria-busy', 'true')
				this.#managedAriaBusy = true

				if (this.#managedAriaHidden) {
					ref.removeAttribute('aria-hidden')
					this.#managedAriaHidden = false
				}
			}
			else if (hasChildren) {
				if (this.#managedRole) {
					ref.removeAttribute('role')
					this.#managedRole = false
				}

				ref.setAttribute('aria-busy', 'true')
				this.#managedAriaBusy = true

				if (this.#managedAriaHidden) {
					ref.removeAttribute('aria-hidden')
					this.#managedAriaHidden = false
				}
			}
			else {
				if (this.#managedRole) {
					ref.removeAttribute('role')
					this.#managedRole = false
				}

				if (this.#managedAriaBusy) {
					ref.removeAttribute('aria-busy')
					this.#managedAriaBusy = false
				}

				if (ref.getAttribute('aria-hidden') === null || this.#managedAriaHidden) {
					ref.setAttribute('aria-hidden', 'true')
					this.#managedAriaHidden = true
				}
			}
		}
		else {
			if (this.#managedRole) {
				ref.removeAttribute('role')
				this.#managedRole = false
			}

			if (this.#managedAriaBusy) {
				ref.removeAttribute('aria-busy')
				this.#managedAriaBusy = false
			}

			if (this.#managedAriaHidden) {
				ref.removeAttribute('aria-hidden')
				this.#managedAriaHidden = false
			}

			for (const name of this.#managedAriaAttrs) {
				ref.removeAttribute(name)
			}

			this.#managedAriaAttrs.clear()
		}
	}

	#sync(): void {
		const ref = this.#ref
		if (!ref) {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const hasChildren = this.#childRefs.length > 0
		const isLoading = this.loading
		const lines = this.lines
		const isMultiLine = !hasChildren && lines > 1

		ref.setAttribute(BrSkeleton.Attributes.Variant, this.variant)
		ref.setAttribute(BrSkeleton.Attributes.Animation, this.animation)

		if (isLoading) {
			ref.setAttribute(BrSkeleton.Attributes.Loading, '')
		}
		else {
			ref.removeAttribute(BrSkeleton.Attributes.Loading)
		}

		if (hasChildren) {
			ref.setAttribute(BrSkeleton.Attributes.HasChildren, '')
		}
		else {
			ref.removeAttribute(BrSkeleton.Attributes.HasChildren)
		}

		if (isMultiLine) {
			ref.setAttribute(BrSkeleton.Attributes.Lines, String(lines))
		}
		else {
			ref.removeAttribute(BrSkeleton.Attributes.Lines)
		}

		if (this.inline) {
			ref.setAttribute(BrSkeleton.Attributes.Inline, '')
		}
		else {
			ref.removeAttribute(BrSkeleton.Attributes.Inline)
		}

		const aspectRatio = _normalizeAspectRatio(_readOption(opt?.aspectRatio))
		if (aspectRatio !== undefined) {
			ref.setAttribute(BrSkeleton.Attributes.AspectRatio, '')
		}
		else {
			ref.removeAttribute(BrSkeleton.Attributes.AspectRatio)
		}

		this.#setCssVar(
			BrSkeleton.CSSVars.Width,
			_normalizeCssLength(_readOption(opt?.width))
		)
		this.#setCssVar(
			BrSkeleton.CSSVars.Height,
			_normalizeCssLength(_readOption(opt?.height))
		)
		this.#setCssVar(
			BrSkeleton.CSSVars.AspectRatio,
			aspectRatio
		)
		this.#setCssVar(
			BrSkeleton.CSSVars.BorderRadius,
			_normalizeCssLength(_readOption(opt?.radius))
		)
		this.#setCssVar(
			BrSkeleton.CSSVars.LastLineWidth,
			_normalizeCssLength(_readOption(opt?.lastLineWidth))
		)

		this.#syncStructure(hasChildren, lines, isLoading)
		this.#syncAccessibility(hasChildren, isLoading)
	}

	#onRemove(): void {
		for (const unsub of this.#childSubs.values()) {
			unsub()
		}

		this.#childSubs.clear()
		this.#childRefs.forEach(c => c.remove())
		this.#childRefs.length = 0
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
		this.#lineEls.length = 0
		this.#contentEl = undefined
		this.#ref = undefined
		this.#resolvedOptions = undefined
		this.#managedCssVars.clear()
		this.#managedRole = false
		this.#managedAriaBusy = false
		this.#managedAriaHidden = false
		this.#managedAriaAttrs.clear()
	}

	/** Scoped default provider propagating `BrSkeletonDefaultOptions` to descendant skeletons. */
	static Default: BrDefaultProvider<BrSkeletonDefaultOptions> = _skeletonDefault.Default

	/** CSS class names applied by `BrSkeleton`. */
	static Classes = {
		Skeleton: 'br:skeleton',
	} as const

	/** Custom `br:*` attributes managed by `BrSkeleton`. */
	static Attributes = {
		Variant    : 'br:variant',
		Animation  : 'br:animation',
		Loading    : 'br:loading',
		Lines      : 'br:lines',
		Inline     : 'br:inline',
		HasChildren: 'br:has-children',
		AspectRatio: 'br:aspect-ratio',
	} as const

	/** CSS custom properties controlled or consumed by `BrSkeleton`. */
	static CSSVars = {
		Width         : '--br-skeleton-width',
		Height        : '--br-skeleton-height',
		AspectRatio   : '--br-skeleton-aspect-ratio',
		BorderRadius  : '--br-skeleton-border-radius',
		LineGap       : '--br-skeleton-line-gap',
		LastLineWidth : '--br-skeleton-last-line-width',
		BaseColor     : '--br-skeleton-color',
		HighlightColor: '--br-skeleton-highlight-color',
	} as const

	/** Shape presets for `variant` and `br:variant`. */
	static Variant = {
		Text       : 'text',
		Rectangular: 'rectangular',
		Rounded    : 'rounded',
		Circular   : 'circular',
	} as const

	/** Animation presets for `animation` and `br:animation`. */
	static Animation = {
		Shimmer: 'shimmer',
		Pulse  : 'pulse',
		None   : 'none',
	} as const
}
