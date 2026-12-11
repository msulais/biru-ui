import type { DefaultsMap } from "../components/component/component.ts"
import type { BrLocale } from "./types.ts"
import { State } from "../utils/state.ts"
import {
	currentDefaultsMap,
	preserveDefaultKey,
} from "../components/component/component.ts"
import {
	findConfigContainer,
	resolveConfigContainer,
} from "../components/_utils.ts"
import { enUS } from "./en-US.ts"

/** Internal `DefaultsMap` key storing the active `BrConfig` reactive locale state. */
export const LOCALE_CONTEXT_KEY = Symbol('br:config:locale')

preserveDefaultKey(LOCALE_CONTEXT_KEY)

const _defaultLocaleState = new State<BrLocale>(enUS)
const _hostLocales = new WeakMap<HTMLElement, State<BrLocale>>()

/** Associates a mounted `BrConfig` host element with its reactive `State<BrLocale>`. */
export function registerConfigLocale(el: HTMLElement, state: State<BrLocale>): void {
	_hostLocales.set(el, state)
}

/** Removes the locale association for a torn-down `BrConfig` host element. */
export function unregisterConfigLocale(el: HTMLElement): void {
	_hostLocales.delete(el)
}

/** Reads the reactive `State<BrLocale>` from `defaults` (or the current render stack), if any. */
export function getLocaleStateFromDefaults(
	defaults: DefaultsMap = currentDefaultsMap()
): State<BrLocale> | undefined {
	const entry = defaults.get(LOCALE_CONTEXT_KEY)
	const state = entry?.state
	return state instanceof State ? (state as State<BrLocale>) : undefined
}

/** Returns a new `DefaultsMap` with `state` bound as the active locale context. */
export function extendLocaleDefaults(
	parent: DefaultsMap,
	state: State<BrLocale>
): DefaultsMap {
	const next = new Map(parent)
	next.set(LOCALE_CONTEXT_KEY, { state })
	return next
}

/**
 * Resolves the active reactive `State<BrLocale>` for a component in priority order:
 * active render-stack `DefaultsMap` -> nearest `.br:config` ancestor of `hint` ->
 * sole connected root `BrConfig` -> built-in `enUS` fallback.
 */
export function resolveLocaleState(hint?: Node | EventTarget | null): State<BrLocale> {
	const fromDefaults = getLocaleStateFromDefaults()
	if (fromDefaults) {
		return fromDefaults
	}

	if (hint) {
		const host = findConfigContainer(hint)
		if (host) {
			const hostLocale = _hostLocales.get(host)
			if (hostLocale) {
				return hostLocale
			}
		}
	}

	const fallbackContainer = resolveConfigContainer(undefined, hint)
	if (fallbackContainer && typeof fallbackContainer === 'object') {
		const hostLocale = _hostLocales.get(fallbackContainer as HTMLElement)
		if (hostLocale) {
			return hostLocale
		}
	}

	return _defaultLocaleState
}
