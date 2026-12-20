import type {
	ComponentArgs,
	DefaultsMap,
	StyleOption,
	StyleRecord,
} from "../component/component.ts"
import { isState, State } from "../../utils/state.ts"
import {
	BrComponent,
	currentDefaultsMap,
	mergeStyleOptions,
} from "../component/component.ts"
import { manageChildren, renderChildren, type OptionalComponentChildren } from "../_utils.ts"

const _SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

const _SVG_TAGS = new Set<string>([
	'animate', 'animateMotion', 'animateTransform', 'circle', 'clipPath', 'defs', 'desc',
	'ellipse', 'feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite',
	'feConvolveMatrix', 'feDiffuseLighting', 'feDisplacementMap', 'feDistantLight',
	'feDropShadow', 'feFlood', 'feFuncA', 'feFuncB', 'feFuncG', 'feFuncR',
	'feGaussianBlur', 'feImage', 'feMerge', 'feMergeNode', 'feMorphology', 'feOffset',
	'fePointLight', 'feSpecularLighting', 'feSpotLight', 'feTile', 'feTurbulence',
	'filter', 'foreignObject', 'g', 'image', 'line', 'linearGradient', 'marker', 'mask',
	'metadata', 'mpath', 'path', 'pattern', 'polygon', 'polyline', 'radialGradient',
	'rect', 'set', 'stop', 'svg', 'switch', 'symbol', 'text', 'textPath', 'tspan',
	'use', 'view',
])

/** Supported HTML, SVG, or custom element tag name. */
export type BrElementTag =
	| keyof HTMLElementTagNameMap
	| keyof SVGElementTagNameMap
	| (string & {})

/** Static tag name or lazy tag factory resolved when `.element()` creates the node. */
export type BrElementTagInput<K extends BrElementTag> = K | (() => K)

/** Resolves the DOM element interface for tag `K` (HTML takes precedence over overlapping SVG tags). */
export type BrElementTarget<K extends BrElementTag> =
	K extends keyof HTMLElementTagNameMap
		? HTMLElementTagNameMap[K]
		: K extends keyof SVGElementTagNameMap
			? SVGElementTagNameMap[K]
			: HTMLElement

/** Allowed primitive value types for an HTML attribute on `BrElement`. */
export type BrElementAttributeValue = string | number | boolean

/**
 * Covariant read-only view of `State<T>` so narrower `State` types (e.g. `State<string>`,
 * `State<boolean>`, `State<string[]>`, `State<'a' | 'b'>`) assign cleanly without manual casts.
 */
type _ReadableState<T> = Pick<State<T>, 'value' | 'subscribe'>

function _isState<T>(value: unknown): value is _ReadableState<T> {
	return value instanceof State
}

/** Static or reactive value accepted for a single HTML attribute entry. */
export type BrElementAttributeEntry =
	| BrElementAttributeValue
	| undefined
	| _ReadableState<BrElementAttributeValue | undefined>

/** Map of HTML attribute names to static or `State`-wrapped values. */
export type BrElementAttributes = Record<string, BrElementAttributeEntry>

/** Reactive proxy map of CSS property names to `State<string | undefined>` exposed by `BrElement.style`. */
export type BrElementStyleMap = Record<string, State<string | undefined>>

/** Reactive proxy map of HTML attribute names to `State<BrElementAttributeValue | undefined>` exposed by `BrElement.attributes`. */
export type BrElementAttributeMap = Record<string, State<BrElementAttributeValue | undefined>>

/** Static or reactive attribute map accepted by `BrElementOptions.attributes`. */
export type BrElementAttributesOption =
	| BrElementAttributes
	| undefined
	| _ReadableState<BrElementAttributes | undefined>

/** Single class string or list of class tokens (empty/falsy items are ignored). */
export type BrElementClassName = string | readonly (string | undefined | null | false)[]

/** Static or reactive class name option accepted by `BrElementOptions.className`. */
export type BrElementClassNameOption =
	| BrElementClassName
	| undefined
	| _ReadableState<BrElementClassName | undefined>

/** Static or reactive id option accepted by `BrElementOptions.id`. */
export type BrElementIdOption =
	| string
	| undefined
	| _ReadableState<string | undefined>

/** Map of DOM event names to listener callbacks accepted by `BrElementOptions.events`. */
export type BrElementEvents = {
	[K in keyof GlobalEventHandlersEventMap]?: (ev: GlobalEventHandlersEventMap[K]) => unknown
}

/**
 * Configuration options for `BrElement`, extending `ComponentArgs` with
 * reactive `id`, `className`, `attributes`, `style`, declarative `events`,
 * and optional XML `namespace`.
 */
export type BrElementOptions<K extends BrElementTag = BrElementTag> =
	ComponentArgs<BrElementTarget<K>> & {
		id        ?: BrElementIdOption
		className ?: BrElementClassNameOption
		attributes?: BrElementAttributesOption
		style     ?: StyleOption
		events    ?: BrElementEvents
		namespace ?: string
	}

function _normalizeStyleProp(prop: string): string {
	if (prop.startsWith('--')) {
		return prop
	}

	return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
}

function _parseClassTokens(value: BrElementClassName | undefined): Set<string> {
	const tokens = new Set<string>()
	if (value === undefined) {
		return tokens
	}

	if (typeof value === 'string') {
		for (const part of value.split(/\s+/)) {
			if (part) {
				tokens.add(part)
			}
		}

		return tokens
	}

	for (const item of value) {
		if (typeof item === 'string') {
			for (const part of item.split(/\s+/)) {
				if (part) {
					tokens.add(part)
				}
			}
		}
	}

	return tokens
}

/**
 * Typed HTML/SVG element component wrapping `document.createElement(tag)` /
 * `document.createElementNS(ns, tag)` with reactive `id`, `className`,
 * `attributes`, `style`, `events`, `children`, and `ComponentArgs`.
 */
export class BrElement<
	K extends BrElementTag = keyof HTMLElementTagNameMap
> extends BrComponent<BrElementTarget<K>> {
	static #idIndex = 0

	/** Generates a unique element ID in the format `ID{++index.toString(32)}`. */
	public static createId(): string {
		return `ID${(++BrElement.#idIndex).toString(32)}`
	}

	#tag             : BrElementTagInput<K>
	#resolvedTag    ?: K
	#options        ?: BrElementOptions<K>
	#children       ?: OptionalComponentChildren
	#defaultKey     ?: symbol
	#parentDefaults ?: DefaultsMap
	#ref            ?: BrElementTarget<K>
	#ref_children    : BrComponent<any>[] = []
	#subscribers     : (() => void)[] = []
	#attrSubscribers      = new Map<string, () => void>()
	#styleSubscribers     = new Map<string, () => unknown>()
	#attrProxySubscribers = new Map<string, () => void>()
	#styleProxySubscribers = new Map<string, () => void>()
	#attrStates          ?: Map<string, State<BrElementAttributeValue | undefined>>
	#styleStates         ?: Map<string, State<string | undefined>>
	#attrProxy           ?: BrElementAttributeMap
	#styleProxy          ?: BrElementStyleMap
	#existedStyles   = new Set<string>()
	#managedAttrs    = new Set<string>()
	#managedClasses  = new Set<string>()
	#childSubscribers = new Map<number, () => void>()

	/** Creates an element component for `tag` with optional `options`, `children`, and `defaultKey`. */
	constructor(
		tag: BrElementTagInput<K>,
		options?: BrElementOptions<K>,
		children?: OptionalComponentChildren,
		defaultKey?: symbol
	) {
		super(
			() => {
				const resolved = typeof tag === 'function' ? tag() : tag
				this.#resolvedTag = resolved
				this.#parentDefaults = currentDefaultsMap()
				const ns = options?.namespace
					?? (_SVG_TAGS.has(resolved) ? _SVG_NAMESPACE : undefined)
				const node = ns
					? document.createElementNS(ns, resolved)
					: document.createElement(resolved)
				return node as BrElementTarget<K>
			},
			options
				? {
					ref: options.ref,
					effect: options.effect,
				}
				: undefined
		)
		this.#tag = tag
		this.#options = options
		this.#children = children
		this.#defaultKey = defaultKey
		super.onCreate((ref) => this.#onCreate(ref))
		if (options?.onCreate) {
			const userOnCreate = options.onCreate
			super.onCreate((ref) => userOnCreate(ref))
		}

		if (options?.onRemove) {
			const userOnRemove = options.onRemove
			super.onRemove((ref) => userOnRemove(ref))
		}

		super.onRemove(() => this.#onRemove())
	}

	/** Tag name passed to `document.createElement`. */
	public get tag(): K {
		if (this.#resolvedTag !== undefined) {
			return this.#resolvedTag
		}

		return typeof this.#tag === 'function' ? this.#tag() : this.#tag
	}

	/**
	 * Lazily allocated reactive map of inline CSS properties (`State<string | undefined>`).
	 * Returns the original `State` instance when passed in `options.style`, or lazily creates
	 * and binds a managed `State` per property (normalizing camelCase to kebab-case).
	 */
	public get style(): BrElementStyleMap {
		if (!this.#styleProxy) {
			this.#styleStates ??= new Map()
			this.#styleProxy = new Proxy<BrElementStyleMap>({}, {
				get: (_target, prop) => {
					if (typeof prop !== 'string') {
						return undefined
					}

					return this.#getOrCreateStyleState(prop)
				},
			})
		}

		return this.#styleProxy
	}

	/**
	 * Lazily allocated reactive map of HTML attributes (`State<BrElementAttributeValue | undefined>`).
	 * Returns the original `State` instance when passed in `options.attributes`, or lazily creates
	 * and binds a managed `State` per attribute name.
	 */
	public get attributes(): BrElementAttributeMap {
		if (!this.#attrProxy) {
			this.#attrStates ??= new Map()
			this.#attrProxy = new Proxy<BrElementAttributeMap>({}, {
				get: (_target, prop) => {
					if (typeof prop !== 'string') {
						return undefined
					}

					return this.#getOrCreateAttributeState(prop)
				},
			})
		}

		return this.#attrProxy
	}

	/** Invoked after child nodes are rendered into the element. */
	protected onChildrenUpdate(): void {}

	#onCreate(ref: BrElementTarget<K>): void {
		this.#ref = ref
		const opt = this.#options

		const scopedDefaults = this.#defaultKey
			? this.#parentDefaults?.get(this.#defaultKey)
			: undefined
		const style = mergeStyleOptions(
			scopedDefaults?.style as StyleOption | undefined,
			opt?.style
		)
		if (isState(style)) {
			const sb = style.subscribe((nextStyle) => {
				this.#clearManagedStyles()
				if (nextStyle !== undefined) {
					this.#updateStyle(nextStyle)
				}
			}, true)
			this.#subscribers.push(sb)
		}
		else if (style !== undefined) {
			this.#updateStyle(style)
		}

		if (this.#styleStates) {
			for (const [key, state] of this.#styleStates) {
				if (!this.#styleSubscribers.has(key)) {
					this.#bindStyleProxyState(key, state, state.value !== undefined)
				}
			}
		}

		for (const [key, value] of Object.entries(opt?.events ?? {})) {
			if (typeof value === 'function') {
				const handler = value as EventListener
				ref.addEventListener(key, handler)
				this.#subscribers.push(() => ref.removeEventListener(key, handler))
			}
		}

		if (opt?.attributes !== undefined) {
			const attributes = opt.attributes
			if (_isState<BrElementAttributes | undefined>(attributes)) {
				const sb = attributes.subscribe((nextAttrs) => {
					this.#clearManagedAttributes()
					if (nextAttrs !== undefined) {
						this.#applyAttributes(nextAttrs)
					}
				}, true)
				this.#subscribers.push(sb)
			}
			else {
				this.#applyAttributes(attributes)
			}
		}

		if (this.#attrStates) {
			for (const [name, state] of this.#attrStates) {
				if (!this.#attrSubscribers.has(name)) {
					this.#bindAttributeProxyState(name, state, state.value !== undefined)
				}
			}
		}

		if (opt?.id !== undefined) {
			const id = opt.id
			if (_isState<string | undefined>(id)) {
				const sb = id.subscribe((v) => this.#applyId(v), true)
				this.#subscribers.push(sb)
			}
			else {
				this.#applyId(id)
			}
		}

		if (opt?.className !== undefined) {
			const className = opt.className
			if (_isState<BrElementClassName | undefined>(className)) {
				const sb = className.subscribe((v) => this.#applyClassName(v), true)
				this.#subscribers.push(sb)
			}
			else {
				this.#applyClassName(className)
			}
		}

		// Only manage children when provided so omitting `children` preserves `onCreate` DOM writes
		if (this.#children !== undefined) {
			manageChildren(
				this.#children,
				this.#ref_children,
				this.#subscribers,
				this.#childSubscribers,
				() => this.#updateHTMLStructure()
			)
			this.#updateHTMLStructure()
		}
	}

	#setAttribute(name: string, value: BrElementAttributeValue | undefined): void {
		if (!this.#ref) {
			return
		}

		if (value === undefined || value === false) {
			this.#ref.removeAttribute(name)
			this.#managedAttrs.delete(name)
		}
		else if (value === true) {
			this.#ref.setAttribute(name, '')
			this.#managedAttrs.add(name)
		}
		else {
			this.#ref.setAttribute(name, String(value))
			this.#managedAttrs.add(name)
		}
	}

	#applyAttributes(attrs: BrElementAttributes): void {
		for (const [name, entry] of Object.entries(attrs)) {
			if (name === 'id' && this.#options?.id !== undefined) {
				continue
			}

			if (_isState<BrElementAttributeValue | undefined>(entry)) {
				const sb = entry.subscribe((v) => this.#setAttribute(name, v), true)
				this.#attrSubscribers.get(name)?.()
				this.#attrSubscribers.set(name, sb)
			}
			else {
				this.#setAttribute(name, entry)
			}
		}
	}

	#clearManagedAttributes(): void {
		if (this.#ref) {
			for (const name of this.#managedAttrs) {
				this.#ref.removeAttribute(name)
			}
		}

		this.#managedAttrs.clear()
		for (const fn of this.#attrSubscribers.values()) {
			fn()
		}

		this.#attrSubscribers.clear()
	}

	#applyId(value: string | undefined): void {
		if (!this.#ref) {
			return
		}

		if (value && value.length > 0) {
			this.#ref.setAttribute('id', value)
		}
		else {
			this.#ref.removeAttribute('id')
		}
	}

	#applyClassName(value: BrElementClassName | undefined): void {
		if (!this.#ref) {
			return
		}

		const next = _parseClassTokens(value)
		for (const cls of this.#managedClasses) {
			if (!next.has(cls)) {
				this.#ref.classList.remove(cls)
			}
		}

		for (const cls of next) {
			if (!this.#managedClasses.has(cls)) {
				this.#ref.classList.add(cls)
			}
		}

		this.#managedClasses = next
	}

	#updateStyle(style: StyleRecord): void {
		for (const [key, value] of Object.entries(style)) {
			if (isState(value)) {
				const sb = value.subscribe((v) => {
					const elStyle = (this.#ref as HTMLElement | SVGElement | undefined)?.style
					if (v === undefined || v === null) {
						elStyle?.removeProperty(key)
						this.#existedStyles.delete(key)
					}
					else {
						elStyle?.setProperty(key, v)
						this.#existedStyles.add(key)
					}
				}, true)
				this.#styleSubscribers.get(key)?.()
				this.#styleSubscribers.set(key, sb)
			}
			else if (value !== undefined && value !== null) {
				const elStyle = (this.#ref as HTMLElement | SVGElement | undefined)?.style
				elStyle?.setProperty(key, value)
				this.#existedStyles.add(key)
			}
		}
	}

	#getOrCreateStyleState(rawProp: string): State<string | undefined> {
		const key = _normalizeStyleProp(rawProp)
		const states = (this.#styleStates ??= new Map())
		const existing = states.get(key)
		if (existing) {
			return existing
		}

		const optStyle = this.#options?.style
		const record = optStyle instanceof State ? optStyle.value : optStyle
		const optEntry = record?.[key] ?? (rawProp !== key ? record?.[rawProp] : undefined)

		let state: State<string | undefined>
		if (optEntry instanceof State) {
			state = optEntry as State<string | undefined>
		}
		else {
			const initial = typeof optEntry === 'string' ? optEntry : undefined
			state = new State<string | undefined>(initial)
		}

		states.set(key, state)
		if (this.#ref && !this.#styleSubscribers.has(key)) {
			this.#bindStyleProxyState(key, state, false)
		}

		return state
	}

	#bindStyleProxyState(
		key: string,
		state: State<string | undefined>,
		immediate: boolean
	): void {
		const sb = state.subscribe((v) => {
			const elStyle = (this.#ref as HTMLElement | SVGElement | undefined)?.style
			if (v === undefined || v === null) {
				elStyle?.removeProperty(key)
				this.#existedStyles.delete(key)
			}
			else {
				elStyle?.setProperty(key, v)
				this.#existedStyles.add(key)
			}
		}, immediate)
		this.#styleProxySubscribers.get(key)?.()
		this.#styleProxySubscribers.set(key, sb)
	}

	#getOrCreateAttributeState(name: string): State<BrElementAttributeValue | undefined> {
		const states = (this.#attrStates ??= new Map())
		const existing = states.get(name)
		if (existing) {
			return existing
		}

		const optAttrs = this.#options?.attributes
		const record = _isState<BrElementAttributes | undefined>(optAttrs)
			? optAttrs.value
			: optAttrs
		const optEntry = record?.[name]

		let state: State<BrElementAttributeValue | undefined>
		if (optEntry instanceof State) {
			state = optEntry as State<BrElementAttributeValue | undefined>
		}
		else {
			state = new State<BrElementAttributeValue | undefined>(
				optEntry as BrElementAttributeValue | undefined
			)
		}

		states.set(name, state)
		if (this.#ref && !this.#attrSubscribers.has(name)) {
			this.#bindAttributeProxyState(name, state, false)
		}

		return state
	}

	#bindAttributeProxyState(
		name: string,
		state: State<BrElementAttributeValue | undefined>,
		immediate: boolean
	): void {
		const sb = state.subscribe((v) => {
			this.#setAttribute(name, v)
		}, immediate)
		this.#attrProxySubscribers.get(name)?.()
		this.#attrProxySubscribers.set(name, sb)
	}

	#clearManagedStyles(): void {
		const elStyle = (this.#ref as HTMLElement | SVGElement | undefined)?.style
		this.#existedStyles.forEach((key) => elStyle?.removeProperty(key))
		this.#existedStyles.clear()
		for (const fn of this.#styleSubscribers.values()) {
			fn()
		}

		this.#styleSubscribers.clear()
	}

	#onRemove(): void {
		for (const fn of this.#styleProxySubscribers.values()) {
			fn()
		}

		this.#styleProxySubscribers.clear()

		for (const fn of this.#attrProxySubscribers.values()) {
			fn()
		}

		this.#attrProxySubscribers.clear()

		this.#clearManagedStyles()
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		for (const fn of this.#attrSubscribers.values()) {
			fn()
		}

		this.#attrSubscribers.clear()
		this.#managedAttrs.clear()
		this.#managedClasses.clear()

		if (this.#ref_children) {
			this.#ref_children.forEach(v => v.remove())
			this.#ref_children.length = 0
		}

		for (const fn of this.#childSubscribers.values()) {
			fn()
		}

		this.#childSubscribers.clear()
		this.#resolvedTag = undefined
		this.#parentDefaults = undefined
		this.#ref = undefined
	}

	#updateHTMLStructure(): void {
		if (!this.#ref) {
			return
		}

		renderChildren(this.#ref, this.#ref_children)
		this.onChildrenUpdate()
	}
}
