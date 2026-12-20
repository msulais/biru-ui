import type { DefaultsMap, StyleOption, StyleRecord } from "../component/component.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import type { OptionalComponentChildren, ReadableState } from "../_utils.ts"
import { isState, State } from "../../utils/state.ts"
import {
	currentDefaultsMap,
	mergeDefaultOptions,
	mergeStyleOptions,
	preserveDefaultKey,
	setComponentDefaultsTransformer,
	withDefaultsMap,
} from "../component/component.ts"
import { BrFragment } from "../fragment/fragment.ts"

/** Active density preset key used for scoped default overrides. */
export type BrDefaultDensity = 'compact' | 'comfortable'

/**
 * Default options accepted by `.Default` providers, with optional non-recursive
 * `compact` and `comfortable` overrides tied to the enclosing `BrConfig.currentDensity`.
 */
export type ScopedDefaultOptions<T> = T & {
	compact    ?: Partial<T>
	comfortable?: Partial<T>
}

/** Static or reactive child component list accepted by `.Default` providers. */
export type BrDefaultChildren = OptionalComponentChildren

/** Lifecycle and boundary-comment options accepted by `.Default` providers. */
export type BrDefaultProviderOptions = BrFragmentOptions

/** Constructor signature for a component's static `.Default` scope provider. */
export type BrDefaultProvider<T extends { style?: StyleOption }> = {
	new (
		defaults: ScopedDefaultOptions<T>,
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

const _DENSITY_CONTEXT_KEY = Symbol('br:config:density')
preserveDefaultKey(_DENSITY_CONTEXT_KEY)

/**
 * Attaches the enclosing `BrConfig`'s reactive resolved density state to a
 * `DefaultsMap` snapshot so descendant `.Default` providers can resolve
 * `compact` / `comfortable` overrides reactively.
 */
export function extendDensityDefaults(
	parent: DefaultsMap,
	density: ReadableState<BrDefaultDensity>
): DefaultsMap {
	const next = new Map(parent)
	next.set(_DENSITY_CONTEXT_KEY, { density })
	return next
}

function _isPlainObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return false
	}

	const proto = Object.getPrototypeOf(value)
	return proto === Object.prototype || proto === null
}

function _buildDensityScopedDefaults<T extends { style?: StyleOption }>(
	parent: DefaultsMap,
	defaults: ScopedDefaultOptions<T>
): Record<string, unknown> {
	const { compact, comfortable, ...rest } = defaults as Record<string, unknown> & {
		compact    ?: Record<string, unknown>
		comfortable?: Record<string, unknown>
	}
	if (compact === undefined && comfortable === undefined) {
		return rest
	}

	const densityEntry = parent.get(_DENSITY_CONTEXT_KEY)
	const densityState = densityEntry?.density as ReadableState<BrDefaultDensity> | undefined
	if (!densityState) {
		return rest
	}

	const resolved: Record<string, unknown> = { ...rest }
	const overrideKeys = new Set<string>()
	if (compact) {
		for (const k of Object.keys(compact)) {
			overrideKeys.add(k)
		}
	}

	if (comfortable) {
		for (const k of Object.keys(comfortable)) {
			overrideKeys.add(k)
		}
	}

	for (const k of overrideKeys) {
		if (k === 'compact' || k === 'comfortable') {
			continue
		}

		if (k === 'style') {
			resolved.style = State.computed<StyleRecord | undefined>(() => {
				const d = densityState.value
				const active = d === 'compact' ? compact : comfortable
				const mergedStyle = mergeStyleOptions(
					rest.style as StyleOption | undefined,
					active?.style as StyleOption | undefined
				)
				return isState(mergedStyle) ? mergedStyle.value : mergedStyle
			})
			continue
		}

		const baseVal = rest[k]
		resolved[k] = State.computed(() => {
			const d = densityState.value
			const active = d === 'compact' ? compact : comfortable
			const hasOverride = active !== undefined
				&& Object.prototype.hasOwnProperty.call(active, k)
				&& active[k] !== undefined
			const resolvedBase = isState(baseVal) ? baseVal.value : baseVal
			if (!hasOverride) {
				return resolvedBase
			}

			const overVal = active[k]
			const resolvedOver = isState(overVal) ? overVal.value : overVal
			if (resolvedOver === undefined) {
				return resolvedBase
			}

			if (_isPlainObject(resolvedBase) && _isPlainObject(resolvedOver)) {
				return { ...resolvedBase, ...resolvedOver }
			}

			return resolvedOver
		})
	}

	return resolved
}

function _extendDefaultsMap<T extends { style?: StyleOption }>(
	parent: DefaultsMap,
	key: symbol,
	defaults: ScopedDefaultOptions<T>
): DefaultsMap {
	const next = new Map(parent)
	const existing = parent.get(key)
	const scoped = _buildDensityScopedDefaults(parent, defaults)
	const merged = mergeDefaultOptions(existing, scoped)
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
		defaults: ScopedDefaultOptions<T>,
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
			defaults: ScopedDefaultOptions<T>,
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
