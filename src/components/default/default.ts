import type { DefaultsMap, StyleOption } from "../component/component.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import type { OptionalComponentChildren } from "../_utils.ts"
import {
	currentDefaultsMap,
	mergeDefaultOptions,
	setComponentDefaultsTransformer,
	withDefaultsMap,
} from "../component/component.ts"
import { BrFragment } from "../fragment/fragment.ts"

/** Static or reactive child component list accepted by `.Default` providers. */
export type BrDefaultChildren = OptionalComponentChildren

/** Lifecycle and boundary-comment options accepted by `.Default` providers. */
export type BrDefaultProviderOptions = BrFragmentOptions

/** Constructor signature for a component's static `.Default` scope provider. */
export type BrDefaultProvider<T extends { style?: StyleOption }> = {
	new (
		defaults: T,
		options: BrDefaultProviderOptions,
		children?: BrDefaultChildren
	): BrDefault<T>
}

/**
 * Typed scoped-defaults descriptor pairing a unique context `key` with its
 * `Default` fragment class and `resolve()` option merger.
 */
export type BrDefaultScope<T extends { style?: StyleOption }> = {
	readonly key: symbol
	readonly Default: BrDefaultProvider<T>
	current(): Partial<T> | undefined
	resolve<TOptions extends { style?: StyleOption }>(
		options?: TOptions
	): TOptions | undefined
}

function _extendDefaultsMap<T extends { style?: StyleOption }>(
	parent: DefaultsMap,
	key: symbol,
	defaults: T
): DefaultsMap {
	const next = new Map(parent)
	const existing = parent.get(key)
	const merged = mergeDefaultOptions(
		existing,
		defaults as Record<string, unknown>
	)
	if (merged) {
		next.set(key, merged)
	}

	return next
}

/**
 * Comment-anchored fragment propagating scoped default options for `key` to all
 * descendant components mounted within its static or reactive subtree.
 */
export class BrDefault<T extends { style?: StyleOption }> extends BrFragment {
	#activeMap?: DefaultsMap

	/** Creates a scoped default provider for `key` with `defaults`, `options`, and `children`. */
	constructor(
		key: symbol,
		defaults: T,
		options: BrDefaultProviderOptions,
		children?: BrDefaultChildren
	) {
		super({
			...options,
			label: options.label?.trim() || 'br:default',
		}, children)
		setComponentDefaultsTransformer(this, (parent) => {
			const next = _extendDefaultsMap(parent, key, defaults)
			this.#activeMap = next
			return next
		})
		super.onRemove(() => {
			this.#activeMap = undefined
		})
	}

	/**
	 * Returns `[startMarker, ...childNodes, endMarker]` while keeping this
	 * provider's merged `DefaultsMap` active for any nested lazy fragments.
	 */
	public override nodes(): Node[] {
		this.element()
		return this.#activeMap
			? withDefaultsMap(this.#activeMap, () => super.nodes())
			: super.nodes()
	}
}

/**
 * Creates an isolated scoped-defaults descriptor (`{ key, Default, current, resolve }`)
 * for a component class, using `defaultLabel` as the default comment marker name.
 */
export function createDefaultScope<T extends { style?: StyleOption }>(
	defaultLabel = 'br:default'
): BrDefaultScope<T> {
	const key = Symbol(defaultLabel)

	class ScopedDefault extends BrDefault<T> {
		constructor(
			defaults: T,
			options: BrDefaultProviderOptions,
			children?: BrDefaultChildren
		) {
			super(key, defaults, {
				...options,
				label: options.label?.trim() || defaultLabel,
			}, children)
		}
	}

	return {
		key,
		Default: ScopedDefault,
		current(): Partial<T> | undefined {
			return currentDefaultsMap().get(key) as Partial<T> | undefined
		},
		resolve<TOptions extends { style?: StyleOption }>(
			options?: TOptions
		): TOptions | undefined {
			const inherited = currentDefaultsMap().get(key)
			return mergeDefaultOptions(
				inherited,
				options as Record<string, unknown> | undefined
			) as TOptions | undefined
		},
	}
}
