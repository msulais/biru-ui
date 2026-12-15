import type { StateData } from "../../utils/state.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import { State } from "../../utils/state.ts"
import { currentDefaultsMap, withDefaultsMap } from "../component/component.ts"
import { BrFragment } from "../fragment/fragment.ts"
import type { ComponentChildren } from "../_utils.ts"

/** Removes JavaScript falsy types from `T`. */
export type Truthy<T> = Exclude<T, false | 0 | '' | null | undefined>

/**
 * Truthy branch in non-keyed mode: static child list or factory receiving
 * a reactive `State<Truthy<T>>`.
 */
export type BrIfChildren<T> =
	| ComponentChildren
	| ((value: State<Truthy<T>>) => ComponentChildren)

/**
 * Truthy branch in `keyed: true` mode: static child list or factory receiving
 * the raw narrowed `Truthy<T>` value.
 */
export type BrIfKeyedChildren<T> =
	| ComponentChildren
	| ((value: Truthy<T>) => ComponentChildren)

/** Fallback branch rendered when `when` is falsy. */
export type BrIfFallback =
	| ComponentChildren
	| (() => ComponentChildren)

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
	#activeChildren : State<ComponentChildren | undefined>
	#whenSubscriber?: () => void
	#mounted        = false
	#branch         : _Branch = 'none'
	#lastTruthy     : unknown = undefined
	#valueState    ?: State<Truthy<T>>
	#branchDispose ?: () => void

	/**
	 * Creates a keyed conditional fragment that remounts whenever `when`
	 * changes to a different truthy value (`!Object.is(prev, next)`).
	 */
	constructor(
		when: StateData<T>,
		options: BrIfOptions & { keyed: true },
		children: BrIfKeyedChildren<T>
	)
	/**
	 * Creates a reactive conditional fragment that keeps the truthy branch
	 * mounted across truthy updates and updates the narrowed `State<Truthy<T>>`.
	 */
	constructor(
		when: StateData<T>,
		options: BrIfOptions & { keyed?: false },
		children: BrIfChildren<T>
	)
	/**
	 * Creates a conditional fragment with a static child list or zero-argument
	 * branch factory.
	 */
	constructor(
		when: StateData<T>,
		options: BrIfOptions,
		children: ComponentChildren | (() => ComponentChildren)
	)
	constructor(
		when: StateData<T>,
		options: BrIfOptions,
		children: BrIfChildren<T> | BrIfKeyedChildren<T>
	) {
		const activeChildren = new State<ComponentChildren | undefined>(undefined)
		super({
			ref: options.ref,
			effect: options.effect,
			onCreate: options.onCreate,
			onRemove: options.onRemove,
			label: options.label?.trim() || 'br:if',
		}, activeChildren)

		this.#activeChildren = activeChildren
		this.#when = when
		this.#children = children
		this.#fallback = options.fallback
		this.#keyed = options.keyed ?? false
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
		this.#branchDispose?.()
		this.#branchDispose = undefined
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
			this.#branchDispose?.()
			this.#branchDispose = undefined

			if (this.#keyed) {
				this.#valueState = undefined
				let next: ComponentChildren
				if (typeof this.#children === 'function') {
					const scope = State.scope(() =>
						(this.#children as (v: Truthy<T>) => ComponentChildren)(
							raw as Truthy<T>
						)
					)
					this.#branchDispose = scope.dispose
					next = scope.result
				}
				else {
					next = this.#children
				}

				this.#activeChildren.set([...next])
			}
			else {
				const valueState = new State<Truthy<T>>(raw as Truthy<T>)
				this.#valueState = valueState
				let next: ComponentChildren
				if (typeof this.#children === 'function') {
					const scope = State.scope(() =>
						(this.#children as (v: State<Truthy<T>>) => ComponentChildren)(
							valueState
						)
					)
					this.#branchDispose = scope.dispose
					next = scope.result
				}
				else {
					next = this.#children
				}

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
			this.#branchDispose?.()
			this.#branchDispose = undefined

			if (this.#fallback === undefined) {
				this.#activeChildren.set(undefined)
			}
			else {
				let next: ComponentChildren
				if (typeof this.#fallback === 'function') {
					const scope = State.scope(() => (this.#fallback as () => ComponentChildren)())
					this.#branchDispose = scope.dispose
					next = scope.result
				}
				else {
					next = this.#fallback
				}

				this.#activeChildren.set([...next])
			}
		}
	}
}
