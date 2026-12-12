import type { ComponentArgs } from "../component/component.ts"
import { State } from "../../utils/state.ts"
import { BrComponent } from "../component/component.ts"
import { manageChildren, renderChildren, type OptionalComponentChildren } from "../_utils.ts"

/** Supported HTML tag name (standard `HTMLElementTagNameMap` keys or custom element tags). */
export type BrElementTag = keyof HTMLElementTagNameMap | (string & {})

/** Static tag name or lazy tag factory resolved when `.element()` creates the node. */
export type BrElementTagInput<K extends BrElementTag> = K | (() => K)

/** Resolves the DOM element interface for tag `K`. */
export type BrElementTarget<K extends BrElementTag> =
	K extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[K] : HTMLElement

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

/**
 * Configuration options for `BrElement`, extending `ComponentArgs` with
 * reactive `id`, `className`, and `attributes` bindings.
 */
export type BrElementOptions<K extends BrElementTag = BrElementTag> =
	ComponentArgs<BrElementTarget<K>> & {
		id        ?: BrElementIdOption
		className ?: BrElementClassNameOption
		attributes?: BrElementAttributesOption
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
 * Typed HTML element component wrapping `document.createElement(tag)` with
 * reactive `id`, `className`, `attributes`, `children`, and `ComponentArgs`.
 */
export class BrElement<
	K extends BrElementTag = keyof HTMLElementTagNameMap
> extends BrComponent<BrElementTarget<K>> {
	static #idIndex = 0

	/** Generates a unique element ID in the format `ID{++index.toString(32)}`. */
	public static createId(): string {
		return `ID${(++BrElement.#idIndex).toString(32)}`
	}

	#tag            : BrElementTagInput<K>
	#resolvedTag   ?: K
	#options       ?: BrElementOptions<K>
	#children      ?: OptionalComponentChildren
	#ref           ?: BrElementTarget<K>
	#ref_children   : BrComponent<any>[] = []
	#subscribers    : (() => void)[] = []
	#attrSubscribers = new Map<string, () => void>()
	#managedAttrs   = new Set<string>()
	#managedClasses = new Set<string>()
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
				return document.createElement(resolved) as BrElementTarget<K>
			},
			options,
			defaultKey
		)
		this.#tag = tag
		this.#options = options
		this.#children = children
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Tag name passed to `document.createElement`. */
	public get tag(): K {
		if (this.#resolvedTag !== undefined) {
			return this.#resolvedTag
		}

		return typeof this.#tag === 'function' ? this.#tag() : this.#tag
	}

	/** Invoked after child nodes are rendered into the element. */
	protected onChildrenUpdate(): void {}

	#onCreate(ref: BrElementTarget<K>): void {
		this.#ref = ref
		const opt = this.#options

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

	#onRemove(): void {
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
