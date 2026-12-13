import { State, type OptionalStateData } from "../../utils/state.ts"

type _CSSProperty = string
type _CSSValue = string

/** Map of CSS property names to static or `State`-wrapped string values. */
export type StyleRecord = Record<_CSSProperty, OptionalStateData<_CSSValue>>

/** Static or reactive inline style map accepted by `ComponentArgs.style` and `.Default`. */
export type StyleOption = OptionalStateData<StyleRecord>

/** Immutable snapshot of active scoped default option records keyed by scope symbol. */
export type DefaultsMap = ReadonlyMap<symbol, Record<string, unknown>>

const _EMPTY_DEFAULTS: DefaultsMap = new Map()
const _defaultsStack: DefaultsMap[] = []
const _preservedDefaultKeys = new Set<symbol>()
const _defaultTransformers = new WeakMap<
	BrComponent<any>,
	(parent: DefaultsMap) => DefaultsMap
>()

/** Marks a `DefaultsMap` key to survive `withoutDefaults()` calls (used for ambient context such as locale). */
export function preserveDefaultKey(key: symbol): void {
	_preservedDefaultKeys.add(key)
}

/** Returns the currently active `DefaultsMap` during component mounting and updates. */
export function currentDefaultsMap(): DefaultsMap {
	return _defaultsStack[_defaultsStack.length - 1] ?? _EMPTY_DEFAULTS
}

/** Runs `fn` with `map` pushed as the active `DefaultsMap`. */
export function withDefaultsMap<R>(map: DefaultsMap, fn: () => R): R {
	_defaultsStack.push(map)
	try {
		return fn()
	}
	finally {
		_defaultsStack.pop()
	}
}

/** Runs `fn` with an empty `DefaultsMap` (keeping preserved ambient context keys) so internal widget chrome ignores outer defaults. */
export function withoutDefaults<R>(fn: () => R): R {
	const current = currentDefaultsMap()
	if (_preservedDefaultKeys.size === 0 || current.size === 0) {
		return withDefaultsMap(_EMPTY_DEFAULTS, fn)
	}

	let preserved: Map<symbol, Record<string, unknown>> | undefined
	for (const key of _preservedDefaultKeys) {
		const entry = current.get(key)
		if (entry !== undefined) {
			preserved ??= new Map()
			preserved.set(key, entry)
		}
	}

	return withDefaultsMap(preserved ?? _EMPTY_DEFAULTS, fn)
}

/** Registers a `DefaultsMap` transformer applied to children mounted inside `component`. */
export function setComponentDefaultsTransformer(
	component: BrComponent<any>,
	transform: (parent: DefaultsMap) => DefaultsMap
): void {
	_defaultTransformers.set(component, transform)
}

function _mergeStyleRecords(base: StyleRecord, override: StyleRecord): StyleRecord {
	const merged: StyleRecord = { ...base }
	for (const [key, overVal] of Object.entries(override)) {
		if (overVal === undefined) {
			continue
		}

		const baseVal = base[key]
		if (overVal instanceof State && baseVal !== undefined) {
			merged[key] = State.computed<_CSSValue | undefined>(() => {
				const ov = overVal.value
				if (ov !== undefined) {
					return ov
				}

				return baseVal instanceof State ? baseVal.value : baseVal
			})
		}
		else {
			merged[key] = overVal
		}
	}

	return merged
}

/**
 * Merges an inherited default `style` option with an explicit `override` `style` option,
 * preserving per-property reactivity and falling back to `base` when an override unsets.
 */
export function mergeStyleOptions(
	base: StyleOption | undefined,
	override: StyleOption | undefined
): StyleOption | undefined {
	if (base === undefined) {
		return override
	}

	if (override === undefined) {
		return base
	}

	if (base instanceof State || override instanceof State) {
		return State.computed<StyleRecord | undefined>(() => {
			const b = base instanceof State ? base.value : base
			const o = override instanceof State ? override.value : override
			if (b === undefined) {
				return o
			}

			if (o === undefined) {
				return b
			}

			return _mergeStyleRecords(b, o)
		})
	}

	return _mergeStyleRecords(base, override)
}

/**
 * Merges inherited `base` default options with `override` options.
 * Defined `override` properties win; `State` overrides fall back to `base` when `undefined`;
 * `style` records merge per CSS property.
 */
export function mergeDefaultOptions<T extends Record<string, unknown>>(
	base: Record<string, unknown> | undefined,
	override: T | undefined
): T | undefined {
	if (!base) {
		return override
	}

	if (!override) {
		return { ...base } as T
	}

	const merged: Record<string, unknown> = { ...base }
	for (const [key, overVal] of Object.entries(override)) {
		if (key === 'style' || overVal === undefined) {
			continue
		}

		const baseVal = base[key]
		if (overVal instanceof State && baseVal !== undefined) {
			merged[key] = State.computed(() => {
				const ov = overVal.value
				if (ov !== undefined) {
					return ov
				}

				return baseVal instanceof State ? baseVal.value : baseVal
			})
		}
		else {
			merged[key] = overVal
		}
	}

	const style = mergeStyleOptions(
		base.style as StyleOption | undefined,
		override.style as StyleOption | undefined
	)
	if (style !== undefined) {
		merged.style = style
	}

	return merged as T
}

/** Base configuration options for `BrComponent`, supporting reactive inline styles, callback refs, auto-tracked effects, lifecycle hooks, and DOM event listeners. */
export type ComponentArgs<T extends Element | Text | Comment | DocumentFragment = Element> = {
	style?: StyleOption
	ref?: (e: T | undefined) => unknown
	effect?: (ref: T) => unknown
	onCreate?: (ref: T) => unknown
	onRemove?: (ref: T) => unknown
	events?: {
		[K in keyof GlobalEventHandlersEventMap]?: (ev: GlobalEventHandlersEventMap[K]) => unknown
	}
}

/**
 * Base lazy DOM component wrapper.
 * Manages deferred node instantiation, reactive inline `style` bindings,
 * callback `ref` assignment/teardown, auto-tracked `effect` callbacks,
 * declarative `events` listener binding/cleanup, and `onCreate`/`onRemove` lifecycle hooks.
 */
export class BrComponent<T extends Element | Text | Comment | DocumentFragment = Element> {
	#element: () => T
	#args: ComponentArgs<T> | undefined
	#defaultKey: symbol | undefined
	#ref: T | undefined
	#existedStyles = new Set<_CSSProperty>()
	#onCreateListeners = new Set<(v: T) => unknown>()
	#onRemoveListeners = new Set<(v: T) => unknown>()
	#cleanups: (() => void)[] = []
	#styleSubscribers = new Map<_CSSProperty, () => unknown>()

	/** Creates a component wrapping a lazy DOM node `element` factory and optional `ComponentArgs`. */
	constructor(element: () => T, args?: ComponentArgs<T>, defaultKey?: symbol) {
		this.#element = element
		this.#args = args
		this.#defaultKey = defaultKey
		if (args?.onCreate) {
			this.onCreate((ref) => args.onCreate!(ref))
		}

		if (args?.onRemove) {
			this.onRemove((ref) => args.onRemove!(ref))
		}
	}

	#updateStyle(style: StyleRecord) {
		for (const [key, value] of Object.entries(style)) {
			if (value instanceof State) {
				const sb = value.subscribe(v => {
					const ref = this.#ref as HTMLElement | undefined
					if (v === undefined) {
						ref?.style?.removeProperty(key)
						this.#existedStyles.delete(key)
					}
					else {
						ref?.style?.setProperty(key, v)
						this.#existedStyles.add(key)
					}
				}, true)
				this.#styleSubscribers.get(key)?.()
				this.#styleSubscribers.set(key, sb)
			}
			else if (value !== undefined) {
				(this.#ref as HTMLElement)?.style?.setProperty(key, value)
				this.#existedStyles.add(key)
			}
		}
	}

	/** Registers a callback invoked after `.element()` creates the DOM node, returning an unsubscribe function. */
	public onCreate(fn: (ref: T) => unknown): () => ReturnType<Set<any>['delete']> {
		this.#onCreateListeners.add(fn)
		return () => this.#onCreateListeners.delete(fn)
	}

	/** Registers a callback invoked when `.remove()` tears down the component, returning an unsubscribe function. */
	public onRemove(fn: (ref: T) => unknown): () => ReturnType<Set<any>['delete']> {
		this.#onRemoveListeners.add(fn)
		return () => this.#onRemoveListeners.delete(fn)
	}

	/**
	 * Returns the underlying DOM node, creating it on first call.
	 * Applies inline `style` bindings, binds `events` listeners, triggers `onCreate` hooks, invokes `ref`, and starts `effect`.
	 */
	public element(): T {
		if (this.#ref) {
			return this.#ref
		}

		const parentDefaults = currentDefaultsMap()
		const transform = _defaultTransformers.get(this)
		const childDefaults = transform ? transform(parentDefaults) : parentDefaults

		this.#ref = withDefaultsMap(parentDefaults, () => this.#element())

		if (this.#ref instanceof Element) {
			const scopedDefaults = this.#defaultKey
				? parentDefaults.get(this.#defaultKey)
				: undefined
			const style = mergeStyleOptions(
				scopedDefaults?.style as StyleOption | undefined,
				this.#args?.style
			)
			if (style instanceof State) {
				const sb = style.subscribe((nextStyle) => {
					this.#existedStyles.forEach(key =>
						(this.#ref as HTMLElement)?.style?.removeProperty(key)
					)
					this.#styleSubscribers.forEach((fn) => fn())
					this.#existedStyles.clear()
					this.#styleSubscribers.clear()
					if (nextStyle !== undefined) {
						this.#updateStyle(nextStyle)
					}
				}, true)
				this.#cleanups.push(sb)
			}
			else if (style !== undefined) {
				this.#updateStyle(style)
			}
		}

		for (const [key, value] of Object.entries(this.#args?.events ?? {})) {
			if (typeof value === 'function') {
				const handler = value as EventListener
				const ref = this.#ref
				ref.addEventListener(key, handler)
				this.#cleanups.push(() => ref.removeEventListener(key, handler))
			}
		}

		withDefaultsMap(childDefaults, () => {
			for (const listener of this.#onCreateListeners) {
				listener(this.#ref!)
			}
		})

		if (this.#args?.ref) {
			const ref = this.#ref
			const refCallback = this.#args.ref
			withDefaultsMap(childDefaults, () => refCallback(ref))
		}

		if (this.#args?.effect) {
			const ref = this.#ref
			const effect = this.#args.effect
			this.#cleanups.push(
				State.effect(() => withDefaultsMap(childDefaults, () => effect(ref)))
			)
		}

		return this.#ref
	}

	/** Returns all DOM nodes owned by this component, creating them on first call. */
	public nodes(): Node[] {
		return [this.element()]
	}

	/** Invokes `onRemove` hooks, clears inline styles and subscriptions (including `effect`), detaches the DOM node, clears `#ref`, and calls `ref(undefined)`. */
	public remove(): void {
		const hadRef = this.#ref !== undefined
		if (this.#ref) {
			for (const listener of this.#onRemoveListeners) {
				listener(this.#ref)
			}
		}

		if (this.#ref instanceof Element) {
			this.#existedStyles.forEach(key =>
				(this.#ref as HTMLElement)?.style?.removeProperty(key)
			)
			this.#existedStyles.clear()
		}

		this.#styleSubscribers.forEach(fn => fn())
		this.#styleSubscribers.clear()
		if (this.#ref && 'remove' in this.#ref && typeof this.#ref.remove === 'function') {
			this.#ref.remove()
		}
		this.#ref = undefined
		this.#cleanups.forEach(fn => fn())
		this.#cleanups.length = 0
		if (hadRef) {
			this.#args?.ref?.(undefined)
		}
	}
}