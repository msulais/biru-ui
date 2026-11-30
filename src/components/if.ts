import type { StateData } from "../utils/state"
import type { BrComponent } from "./component"
import type { BrFragmentOptions } from "./fragment"
import { State } from "../utils/state"
import { currentDefaultsMap, withDefaultsMap } from "./component"
import { BrFragment } from "./fragment"

/** Removes JavaScript falsy types from `T`. */
export type Truthy<T> = Exclude<T, false | 0 | '' | null | undefined>

/**
 * Truthy branch in non-keyed mode: static child list or factory receiving
 * a reactive `State<Truthy<T>>`.
 */
export type BrIfChildren<T> =
	| StateData<BrComponent<any>>[]
	| ((value: State<Truthy<T>>) => StateData<BrComponent<any>>[])

/**
 * Truthy branch in `keyed: true` mode: static child list or factory receiving
 * the raw narrowed `Truthy<T>` value.
 */
export type BrIfKeyedChildren<T> =
	| StateData<BrComponent<any>>[]
	| ((value: Truthy<T>) => StateData<BrComponent<any>>[])

/** Fallback branch rendered when `when` is falsy. */
export type BrIfFallback =
	| StateData<BrComponent<any>>[]
	| (() => StateData<BrComponent<any>>[])

/** Configuration options for `BrIf`. */
export type BrIfOptions = BrFragmentOptions & {
	fallback?: BrIfFallback
	keyed   ?: boolean
}

type _Branch = 'none' | 'truthy' | 'falsy'

/**
 * Conditional control-flow fragment extending `BrFragment`.
 * Lazily renders `children` when `when` is truthy (or `options.fallback` when
 * falsy), narrowing `when` to `Truthy<T>` for factory branches and tearing down
 * unmounted branches cleanly.
 */
export class BrIf<T = unknown> extends BrFragment {
	#when           : StateData<T>
	#children       : BrIfChildren<T> | BrIfKeyedChildren<T>
	#fallback      ?: BrIfFallback
	#keyed          : boolean
	#activeChildren : State<StateData<BrComponent<any>>[] | undefined>
	#whenSubscriber?: () => void
	#mounted        = false
	#branch         : _Branch = 'none'
	#lastTruthy     : unknown = undefined
	#valueState    ?: State<Truthy<T>>

	/**
	 * Creates a keyed conditional fragment that remounts whenever `when`
	 * changes to a different truthy value (`!Object.is(prev, next)`).
	 */
	constructor(
		when: StateData<T>,
		children: BrIfKeyedChildren<T>,
		options: BrIfOptions & { keyed: true }
	)
	/**
	 * Creates a reactive conditional fragment that keeps the truthy branch
	 * mounted across truthy updates and updates the narrowed `State<Truthy<T>>`.
	 */
	constructor(
		when: StateData<T>,
		children: BrIfChildren<T>,
		options?: BrIfOptions & { keyed?: false }
	)
	/**
	 * Creates a conditional fragment with a static child list or zero-argument
	 * branch factory.
	 */
	constructor(
		when: StateData<T>,
		children: StateData<BrComponent<any>>[] | (() => StateData<BrComponent<any>>[]),
		options?: BrIfOptions
	)
	constructor(
		when: StateData<T>,
		children: BrIfChildren<T> | BrIfKeyedChildren<T>,
		options?: BrIfOptions
	) {
		const activeChildren = new State<StateData<BrComponent<any>>[] | undefined>(undefined)
		super(activeChildren, {
			effect: options?.effect,
			onCreate: options?.onCreate,
			onRemove: options?.onRemove,
			label: options?.label?.trim() || 'br:if',
		})

		this.#activeChildren = activeChildren
		this.#when = when
		this.#children = children
		this.#fallback = options?.fallback
		this.#keyed = options?.keyed ?? false
		super.onCreate(() => this.#onIfCreate())
	}

	/**
	 * Tears down condition subscriptions and active branch children, resetting
	 * branch state so the fragment can reopen cleanly later.
	 */
	public override remove(): void {
		// Unsubscribe `when` before `super.remove()` so child `onRemove` hooks
		// mutating `when` cannot re-entrantly mount a branch mid-teardown.
		this.#mounted = false
		this.#whenSubscriber?.()
		this.#whenSubscriber = undefined
		this.#branch = 'none'
		this.#lastTruthy = undefined
		this.#valueState = undefined
		this.#activeChildren.set(undefined, false)
		super.remove()
	}

	#onIfCreate(): void {
		const capturedDefaults = currentDefaultsMap()
		const when = this.#when
		this.#mounted = true
		if (when instanceof State) {
			this.#whenSubscriber = when.subscribe(
				(v) => withDefaultsMap(capturedDefaults, () => this.#sync(v)),
				true
			)
		}
		else {
			withDefaultsMap(capturedDefaults, () => this.#sync(when))
		}
	}

	#sync(raw: T): void {
		if (!this.#mounted) {
			return
		}

		if (Boolean(raw)) {
			if (this.#branch === 'truthy') {
				if (!this.#keyed) {
					this.#lastTruthy = raw
					this.#valueState?.set(raw as Truthy<T>)
					return
				}
				else if (Object.is(this.#lastTruthy, raw)) {
					return
				}
			}

			this.#branch = 'truthy'
			this.#lastTruthy = raw

			if (this.#keyed) {
				this.#valueState = undefined
				const next = typeof this.#children === 'function'
					? (this.#children as (v: Truthy<T>) => StateData<BrComponent<any>>[])(
						raw as Truthy<T>
					)
					: this.#children
				this.#activeChildren.set([...next])
			}
			else {
				const valueState = new State<Truthy<T>>(raw as Truthy<T>)
				this.#valueState = valueState
				const next = typeof this.#children === 'function'
					? (this.#children as (v: State<Truthy<T>>) => StateData<BrComponent<any>>[])(
						valueState
					)
					: this.#children
				this.#activeChildren.set([...next])
			}
		}
		else {
			if (this.#branch === 'falsy') {
				return
			}

			this.#branch = 'falsy'
			this.#lastTruthy = undefined
			this.#valueState = undefined

			if (this.#fallback === undefined) {
				this.#activeChildren.set(undefined)
			}
			else {
				const next = typeof this.#fallback === 'function'
					? this.#fallback()
					: this.#fallback
				this.#activeChildren.set([...next])
			}
		}
	}
}
