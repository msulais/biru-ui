import type { OptionalStateData, ReadableState } from "../../utils/state.ts"
import type { DefaultsMap } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { BrFragmentOptions } from "../fragment/fragment.ts"
import type {
	ComponentChild,
	ComponentChildren,
	OptionalComponentChildren,
	SlotGroup,
} from "../_utils.ts"
import { isState, State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { BrComponent, currentDefaultsMap, withDefaultsMap } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import {
	afterAnimations,
	clearRange,
	collectSlotNodes,
	mountSlotGroup,
	syncRange,
	unmountSlotGroup,
} from "../_utils.ts"
import './transition.css.ts'

/** Built-in visual preset accepted by `BrTransitionOptions.preset`. */
export type BrTransitionPreset =
	(typeof BrTransition.Preset)[keyof typeof BrTransition.Preset]

/** Switch coordination mode accepted by `BrTransitionOptions.mode`. */
export type BrTransitionMode =
	(typeof BrTransition.Mode)[keyof typeof BrTransition.Mode]

/** Axis used by the `collapse` preset (`'vertical'` or `'horizontal'`). */
export type BrTransitionAxis =
	(typeof BrTransition.Axis)[keyof typeof BrTransition.Axis]

/** Lifecycle phase value applied to `[br:transition-phase]`. */
export type BrTransitionPhase =
	(typeof BrTransition.Phase)[keyof typeof BrTransition.Phase]

/** Optional return value from `onEnter` / `onLeave` hooks (sync, Promise, or Web Animation). */
export type BrTransitionHookResult = void | Promise<unknown> | Animation

/** Lifecycle hook invoked for each transitioning DOM element. */
export type BrTransitionHook = (el: Element) => BrTransitionHookResult

/**
 * Children accepted by `BrTransition`: static or reactive child arrays, a lazy
 * factory `() => ComponentChildren`, or a reactive single `ComponentChild` state.
 */
export type BrTransitionChildren =
	| OptionalComponentChildren
	| (() => ComponentChildren)
	| ReadableState<ComponentChild>

/** Fallback branch rendered when `when` is falsy. */
export type BrTransitionFallback =
	| ComponentChildren
	| (() => ComponentChildren)

/**
 * Configuration options for `BrTransition`, supporting conditional (`when` / `fallback`),
 * keyed (`key`), and reactive child transitions with built-in CSS presets, `collapse`
 * size measurement, `mode`, `appear`, `keepMounted`, and custom CSS/WAAPI hooks.
 */
export type BrTransitionOptions = BrFragmentOptions & {
	when         ?: OptionalStateData<unknown>
	key          ?: OptionalStateData<unknown>
	fallback     ?: BrTransitionFallback
	preset       ?: OptionalStateData<BrTransitionPreset>
	mode         ?: OptionalStateData<BrTransitionMode>
	axis         ?: OptionalStateData<BrTransitionAxis>
	appear       ?: OptionalStateData<boolean>
	keepMounted  ?: OptionalStateData<boolean>
	duration     ?: OptionalStateData<number | string>
	easing       ?: OptionalStateData<string>
	delay        ?: OptionalStateData<number | string>
	distance     ?: OptionalStateData<string>
	scale        ?: OptionalStateData<number | string>
	onBeforeEnter?: (el: Element) => unknown
	onEnter      ?: BrTransitionHook
	onAfterEnter ?: (el: Element) => unknown
	onBeforeLeave?: (el: Element) => unknown
	onLeave      ?: BrTransitionHook
	onAfterLeave ?: (el: Element) => unknown
}

/** Scoped default options inherited by descendant `BrTransition` instances via `BrTransition.Default`. */
export type BrTransitionDefaultOptions = Pick<
	BrTransitionOptions,
	| 'preset'
	| 'mode'
	| 'axis'
	| 'appear'
	| 'keepMounted'
	| 'duration'
	| 'easing'
	| 'delay'
	| 'distance'
	| 'scale'
>

const _transitionDefault: BrDefaultScope<BrTransitionDefaultOptions> = createDefaultScope(
	'br:transition:default'
)

type _BranchKind = 'main' | 'fallback' | 'none'

type _SavedStyles = {
	overflow      : string
	size          : string
	sizeProp      : 'height' | 'width'
	easing        : string
	hadEasing     : boolean
	durationVar   : string
	delayVar      : string
	distanceVar   : string
	scaleVar      : string
}

type _TransitionBranch = {
	id         : number
	kind       : _BranchKind
	key        : unknown
	group      : SlotGroup
	scopeDispose?: () => void
	status     : 'entering' | 'entered' | 'leaving' | 'hidden'
	cancelAnim?: () => void
	savedStyles: Map<Element, _SavedStyles>
}

type _TargetSpec = {
	kind     : _BranchKind
	key      : unknown
	raw      : ComponentChildren | undefined
	isFactory: boolean
	factory  ?: () => ComponentChildren
}

function _readOpt<T>(value: OptionalStateData<T> | undefined): T | undefined {
	return isState(value) ? value.value : value
}

function _formatTime(value: number | string | undefined): string | undefined {
	if (value === undefined) {
		return undefined
	}

	return typeof value === 'number' ? `${value}ms` : value
}

function _isElement(node: Node): node is Element {
	return node.nodeType === 1
}

function _collectElements(nodes: Node[]): Element[] {
	const result: Element[] = []
	for (const node of nodes) {
		if (_isElement(node)) {
			result.push(node)
		}
	}

	return result
}

function _isAnimationLike(value: unknown): value is Animation {
	return typeof value === 'object'
		&& value !== null
		&& 'finished' in value
		&& typeof (value as { finished?: unknown }).finished === 'object'
}

function _isPromiseLike(value: unknown): value is PromiseLike<unknown> {
	return typeof value === 'object'
		&& value !== null
		&& typeof (value as { then?: unknown }).then === 'function'
}

function _normalizeChildrenValue(value: unknown): ComponentChildren | undefined {
	if (value === undefined || value === null) {
		return undefined
	}

	if (Array.isArray(value)) {
		return value.length > 0 ? [...value] : undefined
	}

	return [value as ComponentChild]
}

/**
 * Comment-anchored transition primitive animating enter, leave, and branch switches
 * without adding wrapper DOM elements. Supports conditional (`when` / `fallback`),
 * keyed (`key`), and reactive child transitions, built-in CSS presets including
 * JS-measured `collapse`, switch `mode` (`simultaneous`, `out-in`, `in-out`),
 * `appear`, `keepMounted`, custom CSS/WAAPI lifecycle hooks, and `BrTransition.Default`.
 */
export class BrTransition extends BrComponent<DocumentFragment> {
	#options         : BrTransitionOptions
	#resolvedOptions?: BrTransitionOptions
	#children       ?: BrTransitionChildren
	#label           : string
	#start          ?: Comment
	#end            ?: Comment
	#capturedDefaults: DefaultsMap = currentDefaultsMap()
	#subscribers     : (() => void)[] = []
	#mounted         = false
	#branchSeq       = 0
	#current        ?: _TransitionBranch
	#leaving         : _TransitionBranch[] = []
	#pendingOutIn   ?: { spec: _TargetSpec, animate: boolean }
	#lastWhen        : boolean | undefined = undefined
	#lastKey         : unknown = undefined
	#hasKey          = false
	#hasWhen         = false

	/** Creates a transition component with `BrTransitionOptions` and optional `children`. */
	constructor(
		options: BrTransitionOptions = {},
		children?: BrTransitionChildren
	) {
		super(() => document.createDocumentFragment(), {
			ref: options.ref,
			effect: options.effect,
			onCreate: options.onCreate,
			onRemove: options.onRemove,
		})

		this.#options = options
		this.#children = children
		this.#label = options.label?.trim() || 'br:transition'
		this.#hasWhen = 'when' in options && options.when !== undefined
		this.#hasKey = 'key' in options && options.key !== undefined

		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/** Opening `Comment` boundary marker when created, or `undefined` when unmounted. */
	public get startMarker(): Comment | undefined {
		return this.#start
	}

	/** Closing `Comment` boundary marker when created, or `undefined` when unmounted. */
	public get endMarker(): Comment | undefined {
		return this.#end
	}

	/**
	 * Returns `[startMarker, ...renderedChildNodes, endMarker]`, creating the
	 * fragment and evaluating initial children on first call.
	 */
	public override nodes(): Node[] {
		this.element()
		if (!this.#start || !this.#end) {
			return []
		}

		return [this.#start, ...this.#collectAllNodes(), this.#end]
	}

	/**
	 * Unsubscribes reactive triggers and tears down active/leaving branches
	 * cleanly so the transition can reopen later.
	 */
	public override remove(): void {
		this.#mounted = false
		this.#unsubscribeAll()
		super.remove()
	}

	#unsubscribeAll(): void {
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	#resolvePreset(): BrTransitionPreset {
		const raw = _readOpt((this.#resolvedOptions ?? this.#options).preset)
		return isValidEnumValue(raw, BrTransition.Preset)
			? raw
			: BrTransition.Preset.Fade
	}

	#resolveMode(): BrTransitionMode {
		const raw = _readOpt((this.#resolvedOptions ?? this.#options).mode)
		return isValidEnumValue(raw, BrTransition.Mode)
			? raw
			: BrTransition.Mode.Simultaneous
	}

	#resolveAxis(): BrTransitionAxis {
		const raw = _readOpt((this.#resolvedOptions ?? this.#options).axis)
		return isValidEnumValue(raw, BrTransition.Axis)
			? raw
			: BrTransition.Axis.Vertical
	}

	#resolveAppear(): boolean {
		return _readOpt((this.#resolvedOptions ?? this.#options).appear) ?? false
	}

	#resolveKeepMounted(): boolean {
		return _readOpt((this.#resolvedOptions ?? this.#options).keepMounted) ?? false
	}

	#onCreate(ref: DocumentFragment): void {
		this.#capturedDefaults = currentDefaultsMap()
		this.#resolvedOptions = _transitionDefault.resolve(this.#options) ?? this.#options
		this.#start = document.createComment(this.#label)
		this.#end = document.createComment(`/${this.#label}`)
		ref.append(this.#start, this.#end)
		this.#mounted = true

		const opt = this.#options
		const resync = (forceChange = false) => {
			if (!this.#mounted) {
				return
			}

			withDefaultsMap(this.#capturedDefaults, () => this.#sync(false, forceChange))
		}

		if (isState(opt.when)) {
			this.#subscribers.push(opt.when.subscribe(() => resync(false)))
		}

		if (isState(opt.key)) {
			this.#subscribers.push(opt.key.subscribe(() => resync(false)))
		}

		if (isState(this.#children)) {
			this.#subscribers.push(this.#children.subscribe(() => resync(true)))
		}

		withDefaultsMap(this.#capturedDefaults, () => this.#sync(true, false))
	}

	#onRemove(): void {
		this.#mounted = false
		this.#unsubscribeAll()
		this.#pendingOutIn = undefined
		this.#lastWhen = undefined
		this.#lastKey = undefined

		if (this.#current) {
			const branch = this.#current
			this.#current = undefined
			this.#destroyBranch(branch)
		}

		while (this.#leaving.length > 0) {
			const branch = this.#leaving.pop()!
			this.#destroyBranch(branch)
		}

		clearRange(this.#start, this.#end)
		this.#start?.remove()
		this.#end?.remove()
		this.#start = undefined
		this.#end = undefined
		this.#resolvedOptions = undefined
	}

	#collectAllNodes(): Node[] {
		const nodes: Node[] = []
		for (const branch of this.#leaving) {
			nodes.push(...collectSlotNodes(branch.group))
		}

		if (this.#current) {
			nodes.push(...collectSlotNodes(this.#current.group))
		}

		return nodes
	}

	#syncDOM(): void {
		if (!this.#start || !this.#end) {
			return
		}

		syncRange(this.#start, this.#end, this.#collectAllNodes())
	}

	#computeTarget(): _TargetSpec {
		const opt = this.#options
		const whenVal = this.#hasWhen ? Boolean(_readOpt(opt.when)) : true
		const keyVal = this.#hasKey ? _readOpt(opt.key) : undefined

		if (!whenVal) {
			if (opt.fallback === undefined) {
				return { kind: 'none', key: keyVal, raw: undefined, isFactory: false }
			}

			if (typeof opt.fallback === 'function') {
				return {
					kind: 'fallback',
					key: keyVal,
					raw: undefined,
					isFactory: true,
					factory: opt.fallback,
				}
			}

			return {
				kind: 'fallback',
				key: keyVal,
				raw: [...opt.fallback],
				isFactory: false,
			}
		}

		if (typeof this.#children === 'function') {
			return {
				kind: 'main',
				key: keyVal,
				raw: undefined,
				isFactory: true,
				factory: this.#children,
			}
		}

		if (isState(this.#children)) {
			const normalized = _normalizeChildrenValue(this.#children.value)
			if (!normalized) {
				return { kind: 'none', key: keyVal, raw: undefined, isFactory: false }
			}

			return { kind: 'main', key: keyVal, raw: normalized, isFactory: false }
		}

		const normalized = _normalizeChildrenValue(this.#children)
		if (!normalized) {
			return { kind: 'none', key: keyVal, raw: undefined, isFactory: false }
		}

		return { kind: 'main', key: keyVal, raw: normalized, isFactory: false }
	}

	#canKeepMounted(spec: _TargetSpec): boolean {
		return this.#resolveKeepMounted()
			&& this.#options.fallback === undefined
			&& !this.#hasKey
			&& !isState(this.#children)
			&& (spec.kind === 'main' || spec.kind === 'none')
	}

	#sync(isInitial: boolean, forceChildSwap: boolean): void {
		const nextWhen = this.#hasWhen ? Boolean(_readOpt(this.#options.when)) : true
		const nextKey = this.#hasKey ? _readOpt(this.#options.key) : undefined

		if (!isInitial && !forceChildSwap) {
			const whenUnchanged = !this.#hasWhen || nextWhen === this.#lastWhen
			const keyUnchanged = !this.#hasKey || Object.is(nextKey, this.#lastKey)
			if (whenUnchanged && keyUnchanged) {
				return
			}
		}

		this.#lastWhen = nextWhen
		this.#lastKey = nextKey

		const spec = this.#computeTarget()

		if (isInitial) {
			if (spec.kind === 'none') {
				this.#syncDOM()
				return
			}

			const branch = this.#mountBranch(spec)
			this.#current = branch
			this.#syncDOM()

			if (this.#resolveAppear()) {
				this.#startEnter(branch, true)
			}
			else {
				branch.status = 'entered'
			}

			return
		}

		// Handle keepMounted toggle (hide instead of unmount)
		if (this.#canKeepMounted(spec)) {
			if (spec.kind === 'none') {
				const curr = this.#current
				if (!curr || curr.status === 'hidden' || curr.status === 'leaving') {
					return
				}

				this.#startLeave(curr, true)
				return
			}

			// spec.kind === 'main'
			const curr = this.#current
			if (curr && curr.kind === 'main') {
				if (curr.status === 'entering' || curr.status === 'entered') {
					return
				}

				// Cancel in-flight leave or unhide hidden branch
				curr.cancelAnim?.()
				curr.cancelAnim = undefined
				for (const el of _collectElements(collectSlotNodes(curr.group))) {
					el.removeAttribute('hidden')
				}
				this.#startEnter(curr, false)
				return
			}

			// Lazy first mount for keepMounted when initial `when` was falsy
			const branch = this.#mountBranch(spec)
			this.#current = branch
			this.#syncDOM()
			this.#startEnter(branch, false)
			return
		}

		// Standard mount/unmount transitions
		const prev = this.#current
		const mode = this.#resolveMode()

		// Transitioning to empty (`none`)
		if (spec.kind === 'none') {
			this.#pendingOutIn = undefined
			if (prev) {
				this.#current = undefined
				this.#beginLeavingBranch(prev)
			}
			else {
				this.#syncDOM()
			}

			return
		}

		// Transitioning from empty -> new branch
		if (!prev) {
			if (mode === BrTransition.Mode.OutIn && this.#leaving.length > 0) {
				this.#pendingOutIn = { spec, animate: true }
				return
			}

			const next = this.#mountBranch(spec)
			this.#current = next
			this.#syncDOM()
			this.#startEnter(next, false)
			return
		}

		// Replacing an active branch (`prev` -> `next`)
		if (mode === BrTransition.Mode.OutIn) {
			this.#current = undefined
			this.#pendingOutIn = { spec, animate: true }
			this.#beginLeavingBranch(prev)
			return
		}

		if (mode === BrTransition.Mode.InOut) {
			// Keep `prev` visible while `next` enters; once `next` finishes entering, leave `prev`
			const next = this.#mountBranch(spec)
			this.#leaving.push(prev)
			this.#current = next
			this.#syncDOM()
			this.#startEnter(next, false, () => {
				if (!this.#mounted) {
					return
				}

				if (this.#leaving.includes(prev) && prev.status !== 'leaving') {
					this.#startLeave(prev, false)
				}
			})
			return
		}

		// Default: `simultaneous`
		this.#current = undefined
		this.#beginLeavingBranch(prev)
		const next = this.#mountBranch(spec)
		this.#current = next
		this.#syncDOM()
		this.#startEnter(next, false)
	}

	#mountBranch(spec: _TargetSpec): _TransitionBranch {
		let raw: ComponentChildren = []
		let scopeDispose: (() => void) | undefined

		if (spec.isFactory && spec.factory) {
			const scope = State.scope(() => spec.factory!())
			scopeDispose = scope.dispose
			raw = [...scope.result]
		}
		else if (spec.raw) {
			raw = [...spec.raw]
		}

		const group = mountSlotGroup(raw, () => {
			if (this.#mounted) {
				this.#syncDOM()
			}
		})

		return {
			id: ++this.#branchSeq,
			kind: spec.kind,
			key: spec.key,
			group,
			scopeDispose,
			status: 'entering',
			savedStyles: new Map(),
		}
	}

	#destroyBranch(branch: _TransitionBranch): void {
		branch.cancelAnim?.()
		branch.cancelAnim = undefined
		this.#cleanupBranchElements(branch)
		branch.scopeDispose?.()
		branch.scopeDispose = undefined
		unmountSlotGroup(branch.group)
	}

	#beginLeavingBranch(branch: _TransitionBranch): void {
		if (!this.#leaving.includes(branch)) {
			this.#leaving.push(branch)
		}

		this.#startLeave(branch, false)
	}

	#finishLeavingBranch(branch: _TransitionBranch): void {
		const idx = this.#leaving.indexOf(branch)
		if (idx !== -1) {
			this.#leaving.splice(idx, 1)
		}

		this.#destroyBranch(branch)
		this.#syncDOM()

		if (this.#mounted && this.#leaving.length === 0 && this.#pendingOutIn) {
			const pending = this.#pendingOutIn
			this.#pendingOutIn = undefined
			withDefaultsMap(this.#capturedDefaults, () => {
				const next = this.#mountBranch(pending.spec)
				this.#current = next
				this.#syncDOM()
				if (pending.animate) {
					this.#startEnter(next, false)
				}
				else {
					next.status = 'entered'
				}
			})
		}
	}

	#applyCustomVars(el: Element, saved: _SavedStyles): void {
		const style = (el as HTMLElement).style
		if (!style || typeof style.setProperty !== 'function') {
			return
		}

		const opt = this.#resolvedOptions ?? this.#options
		const duration = _formatTime(_readOpt(opt.duration))
		const delay = _formatTime(_readOpt(opt.delay))
		const easing = _readOpt(opt.easing)
		const distance = _readOpt(opt.distance)
		const scaleVal = _readOpt(opt.scale)
		const scale = scaleVal !== undefined ? String(scaleVal) : undefined

		if (duration !== undefined) {
			style.setProperty('--br-transition-duration', duration)
		}

		if (delay !== undefined) {
			style.setProperty('--br-transition-delay', delay)
		}

		if (distance !== undefined) {
			style.setProperty('--br-transition-distance', distance)
		}

		if (scale !== undefined) {
			style.setProperty('--br-transition-scale', scale)
		}

		if (easing !== undefined) {
			saved.hadEasing = true
			style.setProperty('transition-timing-function', easing)
		}
	}

	#captureSavedStyles(branch: _TransitionBranch, el: Element, axis: BrTransitionAxis): _SavedStyles {
		const existing = branch.savedStyles.get(el)
		if (existing) {
			return existing
		}

		const style = (el as HTMLElement).style
		const sizeProp: 'height' | 'width' = axis === BrTransition.Axis.Horizontal
			? 'width'
			: 'height'
		const saved: _SavedStyles = {
			overflow: style?.getPropertyValue('overflow') ?? '',
			size: style?.getPropertyValue(sizeProp) ?? '',
			sizeProp,
			easing: style?.getPropertyValue('transition-timing-function') ?? '',
			hadEasing: false,
			durationVar: style?.getPropertyValue('--br-transition-duration') ?? '',
			delayVar: style?.getPropertyValue('--br-transition-delay') ?? '',
			distanceVar: style?.getPropertyValue('--br-transition-distance') ?? '',
			scaleVar: style?.getPropertyValue('--br-transition-scale') ?? '',
		}
		branch.savedStyles.set(el, saved)
		return saved
	}

	#restoreElementStyles(el: Element, saved: _SavedStyles, isCollapse: boolean): void {
		const style = (el as HTMLElement).style
		if (!style || typeof style.removeProperty !== 'function') {
			return
		}

		const restore = (prop: string, prev: string) => {
			if (prev) {
				style.setProperty(prop, prev)
			}
			else {
				style.removeProperty(prop)
			}
		}

		if (isCollapse) {
			restore('overflow', saved.overflow)
			restore(saved.sizeProp, saved.size)
		}

		if (saved.hadEasing) {
			restore('transition-timing-function', saved.easing)
		}

		restore('--br-transition-duration', saved.durationVar)
		restore('--br-transition-delay', saved.delayVar)
		restore('--br-transition-distance', saved.distanceVar)
		restore('--br-transition-scale', saved.scaleVar)
	}

	#cleanupBranchElements(branch: _TransitionBranch): void {
		const nodes = collectSlotNodes(branch.group)
		const elements = _collectElements(nodes)
		for (const el of elements) {
			const isCollapse = el.getAttribute(BrTransition.Attributes.Transition)
				=== BrTransition.Preset.Collapse
			el.removeAttribute(BrTransition.Attributes.Transition)
			el.removeAttribute(BrTransition.Attributes.Phase)
			el.removeAttribute(BrTransition.Attributes.Axis)
			const saved = branch.savedStyles.get(el)
			if (saved) {
				this.#restoreElementStyles(el, saved, isCollapse)
				branch.savedStyles.delete(el)
			}
		}
	}

	#startEnter(
		branch: _TransitionBranch,
		deferIfDisconnected: boolean,
		onDone?: () => void
	): void {
		branch.cancelAnim?.()
		branch.cancelAnim = undefined
		branch.status = 'entering'

		const elements = _collectElements(collectSlotNodes(branch.group))
		if (elements.length === 0) {
			branch.status = 'entered'
			onDone?.()
			return
		}

		let cancelled = false
		const activeAnims: Animation[] = []
		branch.cancelAnim = () => {
			cancelled = true
			for (const anim of activeAnims) {
				if (typeof anim.cancel === 'function') {
					anim.cancel()
				}
			}
			activeAnims.length = 0
		}

		const run = () => {
			if (cancelled || !this.#mounted) {
				return
			}

			const preset = this.#resolvePreset()
			const axis = this.#resolveAxis()
			const isCollapse = preset === BrTransition.Preset.Collapse
			const opt = this.#options

			let remaining = elements.length
			const markElementDone = (el: Element) => {
				if (cancelled || !this.#mounted) {
					return
				}

				el.removeAttribute(BrTransition.Attributes.Transition)
				el.removeAttribute(BrTransition.Attributes.Phase)
				el.removeAttribute(BrTransition.Attributes.Axis)
				const saved = branch.savedStyles.get(el)
				if (saved) {
					this.#restoreElementStyles(el, saved, isCollapse)
					branch.savedStyles.delete(el)
				}

				opt.onAfterEnter?.(el)

				remaining -= 1
				if (remaining <= 0) {
					branch.cancelAnim = undefined
					branch.status = 'entered'
					onDone?.()
				}
			}

			for (const el of elements) {
				const htmlEl = el as HTMLElement
				const saved = this.#captureSavedStyles(branch, el, axis)
				this.#applyCustomVars(el, saved)

				if (preset !== BrTransition.Preset.None) {
					el.setAttribute(BrTransition.Attributes.Transition, preset)
					if (isCollapse) {
						el.setAttribute(BrTransition.Attributes.Axis, axis)
					}
				}

				opt.onBeforeEnter?.(el)

				let targetSize = 0
				if (isCollapse && htmlEl.style) {
					// Measure natural size before collapsing to 0
					htmlEl.style.removeProperty(saved.sizeProp)
					targetSize = axis === BrTransition.Axis.Horizontal
						? (htmlEl.scrollWidth || htmlEl.offsetWidth || 0)
						: (htmlEl.scrollHeight || htmlEl.offsetHeight || 0)
					htmlEl.style.setProperty('overflow', 'hidden')
					htmlEl.style.setProperty(saved.sizeProp, '0px')
				}

				el.setAttribute(BrTransition.Attributes.Phase, BrTransition.Phase.EnterFrom)
				// Force synchronous layout so initial styles commit before transitioning
				void htmlEl.offsetHeight

				el.setAttribute(BrTransition.Attributes.Phase, BrTransition.Phase.EnterActive)
				if (isCollapse && htmlEl.style) {
					htmlEl.style.setProperty(saved.sizeProp, `${targetSize}px`)
				}

				const hookResult = opt.onEnter?.(el)
				this.#awaitElementTransition(el, hookResult, activeAnims, () => markElementDone(el))
			}
		}

		if (deferIfDisconnected && !elements[0]!.isConnected) {
			queueMicrotask(run)
		}
		else {
			run()
		}
	}

	#startLeave(branch: _TransitionBranch, keepMounted: boolean): void {
		branch.cancelAnim?.()
		branch.cancelAnim = undefined
		branch.status = 'leaving'

		const elements = _collectElements(collectSlotNodes(branch.group))
		if (elements.length === 0) {
			if (keepMounted) {
				branch.status = 'hidden'
			}
			else {
				this.#finishLeavingBranch(branch)
			}

			return
		}

		let cancelled = false
		const activeAnims: Animation[] = []
		branch.cancelAnim = () => {
			cancelled = true
			for (const anim of activeAnims) {
				if (typeof anim.cancel === 'function') {
					anim.cancel()
				}
			}
			activeAnims.length = 0
		}

		const preset = this.#resolvePreset()
		const axis = this.#resolveAxis()
		const isCollapse = preset === BrTransition.Preset.Collapse
		const opt = this.#options

		let remaining = elements.length
		const markElementDone = (el: Element) => {
			if (cancelled || !this.#mounted) {
				return
			}

			el.removeAttribute(BrTransition.Attributes.Transition)
			el.removeAttribute(BrTransition.Attributes.Phase)
			el.removeAttribute(BrTransition.Attributes.Axis)
			const saved = branch.savedStyles.get(el)
			if (saved) {
				this.#restoreElementStyles(el, saved, isCollapse)
				branch.savedStyles.delete(el)
			}

			if (keepMounted) {
				el.setAttribute('hidden', '')
			}

			opt.onAfterLeave?.(el)

			remaining -= 1
			if (remaining <= 0) {
				branch.cancelAnim = undefined
				if (keepMounted) {
					branch.status = 'hidden'
				}
				else {
					this.#finishLeavingBranch(branch)
				}
			}
		}

		for (const el of elements) {
			const htmlEl = el as HTMLElement
			const saved = this.#captureSavedStyles(branch, el, axis)
			this.#applyCustomVars(el, saved)

			if (preset !== BrTransition.Preset.None) {
				el.setAttribute(BrTransition.Attributes.Transition, preset)
				if (isCollapse) {
					el.setAttribute(BrTransition.Attributes.Axis, axis)
				}
			}

			opt.onBeforeLeave?.(el)

			if (isCollapse && htmlEl.style) {
				const startSize = axis === BrTransition.Axis.Horizontal
					? (htmlEl.offsetWidth || htmlEl.scrollWidth || 0)
					: (htmlEl.offsetHeight || htmlEl.scrollHeight || 0)
				htmlEl.style.setProperty('overflow', 'hidden')
				htmlEl.style.setProperty(saved.sizeProp, `${startSize}px`)
			}

			el.setAttribute(BrTransition.Attributes.Phase, BrTransition.Phase.LeaveFrom)
			void htmlEl.offsetHeight

			el.setAttribute(BrTransition.Attributes.Phase, BrTransition.Phase.LeaveActive)
			if (isCollapse && htmlEl.style) {
				htmlEl.style.setProperty(saved.sizeProp, '0px')
			}

			const hookResult = opt.onLeave?.(el)
			this.#awaitElementTransition(el, hookResult, activeAnims, () => markElementDone(el))
		}
	}

	#awaitElementTransition(
		el: Element,
		hookResult: BrTransitionHookResult,
		activeAnims: Animation[],
		onDone: () => void
	): void {
		let hookPromise: Promise<unknown> | undefined
		if (_isAnimationLike(hookResult)) {
			activeAnims.push(hookResult)
			hookPromise = Promise.resolve(hookResult.finished).catch(() => {})
		}
		else if (_isPromiseLike(hookResult)) {
			hookPromise = Promise.resolve(hookResult).catch(() => {})
		}

		if (hookPromise) {
			hookPromise.then(() => {
				afterAnimations(el, onDone)
			})
		}
		else {
			afterAnimations(el, onDone)
		}
	}

	/** Scoped default provider propagating `BrTransitionDefaultOptions` to descendant `BrTransition` instances. */
	public static Default: BrDefaultProvider<BrTransitionDefaultOptions> = _transitionDefault.Default

	/** Built-in visual transition presets. */
	public static Preset = {
		Fade      : 'fade',
		Scale     : 'scale',
		SlideUp   : 'slide-up',
		SlideDown : 'slide-down',
		SlideLeft : 'slide-left',
		SlideRight: 'slide-right',
		Collapse  : 'collapse',
		None      : 'none',
	} as const

	/** Switch coordination modes when replacing an active branch. */
	public static Mode = {
		Simultaneous: 'simultaneous',
		OutIn       : 'out-in',
		InOut       : 'in-out',
	} as const

	/** Collapse transition axes. */
	public static Axis = {
		Vertical  : 'vertical',
		Horizontal: 'horizontal',
	} as const

	/** Transition lifecycle phases applied to `[br:transition-phase]`. */
	public static Phase = {
		EnterFrom  : 'enter-from',
		EnterActive: 'enter-active',
		LeaveFrom  : 'leave-from',
		LeaveActive: 'leave-active',
	} as const

	/** Custom DOM attributes managed by `BrTransition`. */
	public static Attributes = {
		Transition: 'br:transition',
		Phase     : 'br:transition-phase',
		Axis      : 'br:transition-axis',
	} as const
}
