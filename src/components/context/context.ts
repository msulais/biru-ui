import type { DefaultsMap } from "../component/component.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import type {
	ComponentChild,
	OptionalComponentChildren,
	ReadableState,
} from "../_utils.ts"
import { State } from "../../utils/state.ts"
import {
	currentDefaultsMap,
	preserveDefaultKey,
	setComponentDefaultsTransformer,
	withDefaultsMap,
} from "../component/component.ts"
import { BrFragment } from "../fragment/fragment.ts"

/**
 * Static, reactive, or lazily evaluated child list accepted by `BrContext`
 * and `<Context>.Provider`.
 */
export type BrContextChildren =
	| OptionalComponentChildren
	| (() => OptionalComponentChildren)

/** Lifecycle and boundary-comment options accepted by `<Context>.Provider`. */
export type BrContextProviderOptions = BrFragmentOptions

/** Lifecycle and boundary-comment options accepted by `<Context>.Consumer`. */
export type BrContextConsumerOptions = BrFragmentOptions

/** Render callback invoked by `<Context>.Consumer` with the resolved context value. */
export type BrContextConsumerRender<T> = (value: T) => OptionalComponentChildren

/** Constructor signature for a context's `.Provider` fragment component. */
export type BrContextProvider<T> = {
	new (
		value: T,
		options?: BrContextProviderOptions,
		children?: BrContextChildren
	): BrContext<T>
}

/** Constructor signature for a context's `.Consumer` fragment component. */
export type BrContextConsumer<T> = {
	new (
		options: BrContextConsumerOptions,
		render: BrContextConsumerRender<T>
	): BrFragment
}

/**
 * Typed context descriptor returned by `createContext()`, pairing a unique
 * `key` and `defaultValue` with its `Provider` and `Consumer` fragments plus
 * `current()`, `has()`, and `with()` helpers.
 */
export type BrContextScope<T> = {
	readonly key: symbol
	readonly defaultValue: T
	readonly Provider: BrContextProvider<T>
	readonly Consumer: BrContextConsumer<T>
	current(): T
	has(): boolean
	with<R>(value: T, fn: () => R): R
}

function _isReadableState<T>(value: unknown): value is ReadableState<T> {
	return value instanceof State
}

function _extendContextMap<T>(
	parent: DefaultsMap,
	key: symbol,
	value: T
): DefaultsMap {
	const next = new Map(parent)
	next.set(key, { value })
	return next
}

/**
 * Comment-anchored fragment propagating an arbitrary typed context `value` for
 * `key` to all descendant components mounted within its subtree (including
 * across `withoutDefaults()` boundaries).
 */
export class BrContext<T = unknown> extends BrFragment {
	#activeMap?: DefaultsMap
	#childFactory?: () => OptionalComponentChildren
	#factoryChildren?: State<readonly ComponentChild[] | undefined>
	#factorySubscriber?: () => void
	#factoryDispose?: () => void
	#mounted = false

	/** Creates a context provider for `key` with `value`, optional `options`, and `children`. */
	constructor(
		key: symbol,
		value: T,
		options: BrContextProviderOptions = {},
		children?: BrContextChildren
	) {
		preserveDefaultKey(key)
		const isFactory = typeof children === 'function'
		const factoryChildren = isFactory
			? new State<readonly ComponentChild[] | undefined>(undefined)
			: undefined

		super({
			...options,
			label: options.label?.trim() || 'br:context',
		}, isFactory ? factoryChildren : children)

		if (isFactory) {
			this.#childFactory = children
			this.#factoryChildren = factoryChildren
		}

		setComponentDefaultsTransformer(this, (parent) => {
			const next = _extendContextMap(parent, key, value)
			this.#activeMap = next
			return next
		})

		super.onCreate(() => this.#onContextCreate())
		super.onRemove(() => {
			this.#activeMap = undefined
		})
	}

	/**
	 * Returns `[startMarker, ...childNodes, endMarker]` while keeping this
	 * provider's context map active for any nested lazy fragments.
	 */
	public override nodes(): Node[] {
		this.element()
		return this.#activeMap
			? withDefaultsMap(this.#activeMap, () => super.nodes())
			: super.nodes()
	}

	/** Tears down any lazy child factory subscription and unmounts the provider subtree. */
	public override remove(): void {
		this.#mounted = false
		this.#factorySubscriber?.()
		this.#factorySubscriber = undefined
		this.#factoryDispose?.()
		this.#factoryDispose = undefined
		this.#factoryChildren?.set(undefined, false)
		super.remove()
	}

	#onContextCreate(): void {
		if (!this.#childFactory || !this.#factoryChildren) {
			return
		}

		this.#mounted = true
		const captured = this.#activeMap ?? currentDefaultsMap()
		const scope = State.scope(() =>
			withDefaultsMap(captured, () => this.#childFactory!())
		)
		this.#factoryDispose = scope.dispose
		const produced = scope.result
		if (!this.#mounted) {
			this.#factoryDispose?.()
			this.#factoryDispose = undefined
			return
		}

		if (_isReadableState<readonly ComponentChild[] | undefined>(produced)) {
			this.#factorySubscriber = produced.subscribe(
				(next) => {
					if (!this.#mounted) {
						return
					}

					withDefaultsMap(captured, () => this.#factoryChildren!.set(next))
				},
				true
			)
		}
		else {
			withDefaultsMap(captured, () => this.#factoryChildren!.set(produced))
		}
	}
}

class _BrContextConsumer<T> extends BrFragment {
	#read: () => T
	#render: BrContextConsumerRender<T>
	#activeChildren: State<readonly ComponentChild[] | undefined>
	#renderSubscriber?: () => void
	#renderDispose?: () => void
	#mounted = false

	constructor(
		read: () => T,
		defaultLabel: string,
		options: BrContextConsumerOptions,
		render: BrContextConsumerRender<T>
	) {
		const activeChildren = new State<readonly ComponentChild[] | undefined>(undefined)
		super({
			...options,
			label: options.label?.trim() || defaultLabel,
		}, activeChildren)

		this.#read = read
		this.#render = render
		this.#activeChildren = activeChildren
		super.onCreate(() => this.#onConsumerCreate())
	}

	public override remove(): void {
		this.#mounted = false
		this.#renderSubscriber?.()
		this.#renderSubscriber = undefined
		this.#renderDispose?.()
		this.#renderDispose = undefined
		this.#activeChildren.set(undefined, false)
		super.remove()
	}

	#onConsumerCreate(): void {
		this.#mounted = true
		const captured = currentDefaultsMap()
		const value = this.#read()
		const scope = State.scope(() =>
			withDefaultsMap(captured, () => this.#render(value))
		)
		this.#renderDispose = scope.dispose
		const produced = scope.result
		if (!this.#mounted) {
			this.#renderDispose?.()
			this.#renderDispose = undefined
			return
		}

		if (_isReadableState<readonly ComponentChild[] | undefined>(produced)) {
			this.#renderSubscriber = produced.subscribe(
				(next) => {
					if (!this.#mounted) {
						return
					}

					withDefaultsMap(captured, () => this.#activeChildren.set(next))
				},
				true
			)
		}
		else {
			withDefaultsMap(captured, () => this.#activeChildren.set(produced))
		}
	}
}

/**
 * Creates a typed context scope (`{ key, defaultValue, Provider, Consumer, current, has, with }`)
 * for propagating arbitrary values down a component subtree without prop drilling.
 */
export function createContext<T>(
	defaultValue: T,
	label?: string
): BrContextScope<T>
export function createContext<T = undefined>(
	defaultValue?: undefined,
	label?: string
): BrContextScope<T | undefined>
export function createContext<T>(
	defaultValue?: T,
	label?: string
): BrContextScope<T> {
	const defaultLabel = label?.trim() || 'br:context'
	const consumerLabel = `${defaultLabel}:consumer`
	const key = Symbol(defaultLabel)
	preserveDefaultKey(key)

	const current = (): T => {
		const map = currentDefaultsMap()
		if (map.has(key)) {
			return map.get(key)!.value as T
		}

		return defaultValue as T
	}

	const has = (): boolean => currentDefaultsMap().has(key)

	const withValue = <R>(value: T, fn: () => R): R => {
		const next = _extendContextMap(currentDefaultsMap(), key, value)
		return withDefaultsMap(next, fn)
	}

	class ScopedProvider extends BrContext<T> {
		constructor(
			value: T,
			options: BrContextProviderOptions = {},
			children?: BrContextChildren
		) {
			super(key, value, {
				...options,
				label: options.label?.trim() || defaultLabel,
			}, children)
		}
	}

	class ScopedConsumer extends _BrContextConsumer<T> {
		constructor(
			options: BrContextConsumerOptions,
			render: BrContextConsumerRender<T>
		) {
			super(current, consumerLabel, options, render)
		}
	}

	return {
		key,
		defaultValue: defaultValue as T,
		Provider: ScopedProvider,
		Consumer: ScopedConsumer,
		current,
		has,
		with: withValue,
	}
}
