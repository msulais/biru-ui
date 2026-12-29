import type { OptionalStateData } from "../../utils/state.ts"
import type { BrComponent, DefaultsMap } from "../component/component.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren, ReadableState } from "../_utils.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { Locale, LocaleDirection, LocaleInput } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createMediaQuery } from "../../router/media.ts"
import { generateAccentPalette, parseColor, type RgbColor } from "../_color.ts"
import { createDefaultScope, extendDensityDefaults } from "../default/default.ts"
import {
	currentDefaultsMap,
	mergeDefaultOptions,
	preserveDefaultKey,
	setComponentDefaultsTransformer,
	withDefaultsMap,
} from "../component/component.ts"
import { BrElement } from "../element/element.ts"
import {
	findConfigContainer,
	registerConfigHost,
	registerConfigOverlayMounter,
	resolveConfigContainer,
	unregisterConfigHost,
} from "../_utils.ts"
import { enUS } from "../../locales/en-US.ts"
import { mergeLocale, resolveLocaleDirection } from "../../locales/types.ts"
import {
	extendLocaleDefaults,
	getLocaleStateFromDefaults,
	registerConfigLocale,
	unregisterConfigLocale,
} from "../../locales/context.ts"
import './config.css.ts'

/** Active color scheme mode preset for `BrConfig`. */
export type BrConfigTheme = (typeof BrConfig.Theme)[keyof typeof BrConfig.Theme]

/** Active motion mode preset for `BrConfig`. */
export type BrConfigAnimation = (typeof BrConfig.Animation)[keyof typeof BrConfig.Animation]

/** Active UI density mode preset for `BrConfig`. */
export type BrConfigDensity = (typeof BrConfig.Density)[keyof typeof BrConfig.Density]

/** Active text direction mode preset for `BrConfig`. */
export type BrConfigDirection = (typeof BrConfig.Direction)[keyof typeof BrConfig.Direction]

/** CSS color string (`#hex`, `rgb(...)`, `hsl(...)`) or `RgbColor` accepted by `BrConfig`. */
export type BrConfigColor = string | RgbColor

/** Effective resolved color scheme (`'light'` or `'dark'`). */
export type BrConfigResolvedTheme = Exclude<BrConfigTheme, typeof BrConfig.Theme.System>

/** Effective resolved motion mode (`'on'` or `'off'`). */
export type BrConfigResolvedAnimation = Exclude<
	BrConfigAnimation,
	typeof BrConfig.Animation.System
>

/** Effective resolved UI density (`'compact'` or `'comfortable'`). */
export type BrConfigResolvedDensity = Exclude<BrConfigDensity, typeof BrConfig.Density.Auto>

/** Snapshot of all effective resolved configuration values for a `BrConfig` scope. */
export type BrConfigSnapshot = {
	theme     : BrConfigResolvedTheme
	animation : BrConfigResolvedAnimation
	density   : BrConfigResolvedDensity
	direction : LocaleDirection
	background: boolean
	accent    : RgbColor | undefined
	locale    : Locale
}

/**
 * Configuration options for `BrConfig`, scoping design tokens, base resets,
 * `theme`, `animation`, `density`, `direction`, `background`, auto-contrasted
 * `accent`, reactive `locale`, and change listeners to its `<div>` subtree.
 */
export type BrConfigOptions = BrElementOptions<'div'> & {
	theme             ?: OptionalStateData<BrConfigTheme>
	animation         ?: OptionalStateData<BrConfigAnimation>
	density           ?: OptionalStateData<BrConfigDensity>
	direction         ?: OptionalStateData<BrConfigDirection>
	background        ?: OptionalStateData<boolean>
	accent            ?: BrConfigColor | ReadableState<BrConfigColor | undefined>
	locale            ?: LocaleInput | ReadableState<LocaleInput | undefined>
	onThemeChange     ?: (theme: BrConfigResolvedTheme) => unknown
	onAnimationChange ?: (animation: BrConfigResolvedAnimation) => unknown
	onDensityChange   ?: (density: BrConfigResolvedDensity) => unknown
	onDirectionChange ?: (direction: LocaleDirection) => unknown
	onBackgroundChange?: (background: boolean) => unknown
	onAccentChange    ?: (accent: RgbColor | undefined) => unknown
	onLocaleChange    ?: (locale: Locale) => unknown
	onChange          ?: (snapshot: BrConfigSnapshot) => unknown
}

/** Scoped default options inherited by descendant `BrConfig` instances via `BrConfig.Default`. */
export type BrConfigDefaultOptions = Pick<
	BrConfigOptions,
	'style' | 'theme' | 'animation' | 'density' | 'direction' | 'background' | 'accent' | 'locale'
>

const _configDefault: BrDefaultScope<BrConfigDefaultOptions> = createDefaultScope(
	'br:config:default'
)
const _CONFIG_CONTEXT_KEY = Symbol('br:config:instance')
preserveDefaultKey(_CONFIG_CONTEXT_KEY)
const _hostConfigs = new WeakMap<HTMLElement, BrConfig>()
const _systemDarkQuery = createMediaQuery('(prefers-color-scheme: dark)')
const _systemReducedMotionQuery = createMediaQuery('(prefers-reduced-motion: reduce)')
const _coarsePointerQuery = createMediaQuery('(pointer: coarse)')

function _sameRgb(a: RgbColor | undefined, b: RgbColor | undefined): boolean {
	if (a === b) {
		return true
	}

	if (!a || !b) {
		return false
	}

	return Math.round(a.r) === Math.round(b.r)
		&& Math.round(a.g) === Math.round(b.g)
		&& Math.round(a.b) === Math.round(b.b)
}

function _resolveColorInput(value: BrConfigColor | undefined): RgbColor | undefined {
	if (value === undefined) {
		return undefined
	}

	if (typeof value === 'string') {
		return parseColor(value)
	}

	if (
		typeof value === 'object'
		&& value !== null
		&& Number.isFinite(value.r)
		&& Number.isFinite(value.g)
		&& Number.isFinite(value.b)
	) {
		return {
			r: value.r,
			g: value.g,
			b: value.b,
			a: 1,
		}
	}

	return undefined
}

function _formatRgbTriplet(rgb: RgbColor): string {
	return `${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}`
}

/**
 * Scoped configuration provider (`<div class="br:config">`) isolating Biru UI
 * design tokens, base resets, color scheme, motion preferences, and Top Layer
 * overlay mounting to its subtree.
 */
export class BrConfig extends BrElement<'div'> {
	#ref                ?: HTMLDivElement
	#options             : BrConfigOptions
	#resolvedOptions     = new State<BrConfigOptions | undefined>(undefined)
	#localeState         = new State<State<Locale> | undefined>(undefined)
	#themeState          : State<BrConfigResolvedTheme>
	#animationState      : State<BrConfigResolvedAnimation>
	#densityState        : State<BrConfigResolvedDensity>
	#directionState      : State<LocaleDirection>
	#backgroundState     : State<boolean>
	#accentState         : State<RgbColor | undefined>
	#resolvedLocaleState : State<Locale>
	#snapshotState       : State<BrConfigSnapshot>
	#subscribers         : (() => void)[] = []
	#managedAccent       = false
	#activeDefaults     ?: DefaultsMap
	#overlayHostComp     : BrElement<'div'>
	#overlayHostEl      ?: HTMLDivElement
	#mountedOverlays     = new Map<BrComponent<any>, () => void>()

	/** Creates a config scope component with optional `BrConfigOptions` and `children`. */
	constructor(options: BrConfigOptions = {}, children?: OptionalComponentChildren) {
		super('div', options, children, _configDefault.key)
		this.#overlayHostComp = new BrElement('div', { className: BrConfig.Classes.OverlayHost })
		this.#options = options
		this.#themeState = State.computed<BrConfigResolvedTheme>(() => this.currentTheme)
		this.#animationState = State.computed<BrConfigResolvedAnimation>(
			() => this.currentAnimation
		)
		this.#densityState = State.computed<BrConfigResolvedDensity>(() => this.currentDensity)
		this.#directionState = State.computed<LocaleDirection>(() => this.currentDirection)
		this.#backgroundState = State.computed<boolean>(() => this.currentBackground)
		let prevAccent: RgbColor | undefined
		this.#accentState = State.computed<RgbColor | undefined>(() => {
			const next = this.currentAccent
			if (_sameRgb(prevAccent, next)) {
				return prevAccent
			}

			prevAccent = next
			return next
		})
		this.#resolvedLocaleState = State.computed<Locale>(() => this.currentLocale)
		let prevSnapshot: BrConfigSnapshot | undefined
		this.#snapshotState = State.computed<BrConfigSnapshot>(() => {
			const next: BrConfigSnapshot = {
				theme     : this.currentTheme,
				animation : this.currentAnimation,
				density   : this.currentDensity,
				direction : this.currentDirection,
				background: this.currentBackground,
				accent    : this.currentAccent,
				locale    : this.currentLocale,
			}
			if (
				prevSnapshot
				&& prevSnapshot.theme === next.theme
				&& prevSnapshot.animation === next.animation
				&& prevSnapshot.density === next.density
				&& prevSnapshot.direction === next.direction
				&& prevSnapshot.background === next.background
				&& _sameRgb(prevSnapshot.accent, next.accent)
				&& prevSnapshot.locale === next.locale
			) {
				return prevSnapshot
			}

			prevSnapshot = next
			return next
		})
		setComponentDefaultsTransformer(this, (parent) => {
			const parentLocale = getLocaleStateFromDefaults(parent)
			const scopedDefaults = parent.get(_configDefault.key)
			const mergedOpt = mergeDefaultOptions(
				scopedDefaults,
				this.#options as Record<string, unknown>
			) as BrConfigOptions | undefined
			this.#resolvedOptions.set(mergedOpt)
			const localeOpt = mergedOpt?.locale
			const localeState = State.computed<Locale>(() => {
				const base = parentLocale ? parentLocale.value : enUS
				const override = localeOpt instanceof State
					? (localeOpt.value as LocaleInput | undefined)
					: (localeOpt as LocaleInput | undefined)
				return mergeLocale(base, override)
			})
			this.#localeState.set(localeState)
			const withLocale = extendLocaleDefaults(parent, localeState)
			const next = new Map(extendDensityDefaults(withLocale, this.#densityState))
			next.set(_CONFIG_CONTEXT_KEY, { config: this })
			this.#activeDefaults = next
			return next
		})
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/**
	 * Effective resolved `Locale` for this config scope (auto-tracks inside
	 * `State.computed()` / `State.effect()`).
	 */
	public get currentLocale(): Locale {
		const mountedLocale = this.#localeState.value
		if (mountedLocale) {
			return mountedLocale.value
		}

		const opt = this.#resolvedOptions.value ?? this.#options
		const localeOpt = opt?.locale
		const override = localeOpt instanceof State
			? (localeOpt.value as LocaleInput | undefined)
			: (localeOpt as LocaleInput | undefined)
		return mergeLocale(enUS, override)
	}

	/**
	 * Effective resolved color scheme (`'light'` or `'dark'`) for this config scope
	 * (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public get currentTheme(): BrConfigResolvedTheme {
		return this.isCurrentThemeLight ? BrConfig.Theme.Light : BrConfig.Theme.Dark
	}

	/**
	 * Effective resolved motion mode (`'on'` or `'off'`) for this config scope
	 * (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public get currentAnimation(): BrConfigResolvedAnimation {
		return this.isCurrentAnimationOn ? BrConfig.Animation.On : BrConfig.Animation.Off
	}

	/**
	 * Effective resolved UI density (`'compact'` or `'comfortable'`) for this config scope
	 * (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public get currentDensity(): BrConfigResolvedDensity {
		return this.isCurrentDensityComfortable
			? BrConfig.Density.Comfortable
			: BrConfig.Density.Compact
	}

	/**
	 * Effective painted-background flag (`true` by default) for this config scope
	 * (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public get currentBackground(): boolean {
		const opt = this.#resolvedOptions.value ?? this.#options
		const bgOpt = opt?.background
		return (bgOpt instanceof State ? bgOpt.value : bgOpt) ?? true
	}

	/**
	 * Effective resolved accent seed color (`RgbColor | undefined`) for this config scope
	 * (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public get currentAccent(): RgbColor | undefined {
		const opt = this.#resolvedOptions.value ?? this.#options
		const accentOpt = opt?.accent
		const rawAccent = accentOpt instanceof State ? accentOpt.value : accentOpt
		return _resolveColorInput(rawAccent)
	}

	/**
	 * Effective resolved snapshot of all `BrConfig` values (auto-tracks inside
	 * `State.computed()` / `State.effect()`).
	 */
	public get snapshot(): BrConfigSnapshot {
		return {
			theme     : this.currentTheme,
			animation : this.currentAnimation,
			density   : this.currentDensity,
			direction : this.currentDirection,
			background: this.currentBackground,
			accent    : this.currentAccent,
			locale    : this.currentLocale,
		}
	}

	/**
	 * Effective light-theme state for this config scope.
	 * Returns `true` for `'light'`, `false` for `'dark'`, and evaluates
	 * `prefers-color-scheme` when `theme` is `'system'` (auto-tracks inside
	 * `State.computed()` / `State.effect()`).
	 */
	public get isCurrentThemeLight(): boolean {
		const theme = this.#resolveTheme()
		if (theme === BrConfig.Theme.Light) {
			return true
		}

		if (theme === BrConfig.Theme.Dark) {
			return false
		}

		return !_systemDarkQuery.value
	}

	/**
	 * Effective motion state for this config scope.
	 * Returns `true` for `'on'`, `false` for `'off'`, and evaluates
	 * `prefers-reduced-motion` when `animation` is `'system'` (auto-tracks inside
	 * `State.computed()` / `State.effect()`).
	 */
	public get isCurrentAnimationOn(): boolean {
		const animation = this.#resolveAnimation()
		if (animation === BrConfig.Animation.On) {
			return true
		}

		if (animation === BrConfig.Animation.Off) {
			return false
		}

		return !_systemReducedMotionQuery.value
	}

	/**
	 * Effective comfortable density state for this config scope.
	 * Returns `true` for `'comfortable'`, `false` for `'compact'`, and evaluates
	 * `(pointer: coarse)` when `density` is `'auto'` (auto-tracks inside
	 * `State.computed()` / `State.effect()`).
	 */
	public get isCurrentDensityComfortable(): boolean {
		const density = this.#resolveDensity()
		if (density === BrConfig.Density.Comfortable) {
			return true
		}

		if (density === BrConfig.Density.Compact) {
			return false
		}

		return _coarsePointerQuery.value
	}

	/**
	 * Effective resolved text direction (`'ltr'` or `'rtl'`) for this config scope.
	 * Evaluates `locale` (`Locale.dir` or BCP 47 RTL detection) when `direction`
	 * is `'auto'` (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public get currentDirection(): LocaleDirection {
		const direction = this.#resolveDirection()
		if (direction === BrConfig.Direction.Rtl) {
			return 'rtl'
		}

		if (direction === BrConfig.Direction.Ltr) {
			return 'ltr'
		}

		return resolveLocaleDirection(this.currentLocale)
	}

	/**
	 * Effective RTL text direction state for this config scope.
	 * Returns `true` when `currentDirection` resolves to `'rtl'`
	 * (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public get isCurrentDirectionRtl(): boolean {
		return this.currentDirection === 'rtl'
	}

	/**
	 * Effective transition duration in milliseconds for this config scope.
	 * Returns `duration` (default `200`) when `isCurrentAnimationOn` is `true`,
	 * or `0` when motion is disabled (auto-tracks inside `State.computed()` / `State.effect()`).
	 */
	public transitionDuration(duration = 200): number {
		if (!this.isCurrentAnimationOn) {
			return 0
		}

		return Number.isFinite(duration) && duration > 0 ? duration : 0
	}

	/**
	 * Subscribes to effective color scheme (`'light' | 'dark'`) changes,
	 * including OS `prefers-color-scheme` changes when `theme` is `'system'`.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onThemeChange(
		fn: (theme: BrConfigResolvedTheme) => unknown,
		immediate = false
	): () => void {
		return this.#themeState.subscribe(fn, immediate)
	}

	/**
	 * Subscribes to effective motion mode (`'on' | 'off'`) changes,
	 * including OS `prefers-reduced-motion` changes when `animation` is `'system'`.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onAnimationChange(
		fn: (animation: BrConfigResolvedAnimation) => unknown,
		immediate = false
	): () => void {
		return this.#animationState.subscribe(fn, immediate)
	}

	/**
	 * Subscribes to effective UI density (`'compact' | 'comfortable'`) changes,
	 * including `(pointer: coarse)` changes when `density` is `'auto'`.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onDensityChange(
		fn: (density: BrConfigResolvedDensity) => unknown,
		immediate = false
	): () => void {
		return this.#densityState.subscribe(fn, immediate)
	}

	/**
	 * Subscribes to effective text direction (`'ltr' | 'rtl'`) changes,
	 * including locale-derived changes when `direction` is `'auto'`.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onDirectionChange(
		fn: (direction: LocaleDirection) => unknown,
		immediate = false
	): () => void {
		return this.#directionState.subscribe(fn, immediate)
	}

	/**
	 * Subscribes to effective painted-background (`boolean`) changes.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onBackgroundChange(
		fn: (background: boolean) => unknown,
		immediate = false
	): () => void {
		return this.#backgroundState.subscribe(fn, immediate)
	}

	/**
	 * Subscribes to effective resolved accent color (`RgbColor | undefined`) changes.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onAccentChange(
		fn: (accent: RgbColor | undefined) => unknown,
		immediate = false
	): () => void {
		return this.#accentState.subscribe(fn, immediate)
	}

	/**
	 * Subscribes to effective resolved `Locale` changes, including inherited parent locale updates.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onLocaleChange(
		fn: (locale: Locale) => unknown,
		immediate = false
	): () => void {
		return this.#resolvedLocaleState.subscribe(fn, immediate)
	}

	/**
	 * Subscribes to any effective resolved `BrConfigSnapshot` change.
	 * Pass `immediate = true` to invoke `fn` right away. Returns an unsubscribe function.
	 */
	public onChange(
		fn: (snapshot: BrConfigSnapshot) => unknown,
		immediate = false
	): () => void {
		return this.#snapshotState.subscribe(fn, immediate)
	}

	#resolveTheme(): BrConfigTheme {
		const opt = this.#resolvedOptions.value ?? this.#options
		const themeOpt = opt?.theme
		const rawTheme = themeOpt instanceof State ? themeOpt.value : themeOpt
		return isValidEnumValue(rawTheme, BrConfig.Theme)
			? rawTheme
			: BrConfig.Theme.System
	}

	#resolveAnimation(): BrConfigAnimation {
		const opt = this.#resolvedOptions.value ?? this.#options
		const animOpt = opt?.animation
		const rawAnim = animOpt instanceof State ? animOpt.value : animOpt
		return isValidEnumValue(rawAnim, BrConfig.Animation)
			? rawAnim
			: BrConfig.Animation.System
	}

	#resolveDensity(): BrConfigDensity {
		const opt = this.#resolvedOptions.value ?? this.#options
		const densityOpt = opt?.density
		const rawDensity = densityOpt instanceof State ? densityOpt.value : densityOpt
		return isValidEnumValue(rawDensity, BrConfig.Density)
			? rawDensity
			: BrConfig.Density.Auto
	}

	#resolveDirection(): BrConfigDirection {
		const opt = this.#resolvedOptions.value ?? this.#options
		const dirOpt = opt?.direction
		const rawDir = dirOpt instanceof State ? dirOpt.value : dirOpt
		return isValidEnumValue(rawDir, BrConfig.Direction)
			? rawDir
			: BrConfig.Direction.Auto
	}

	protected override onChildrenUpdate(): void {
		if (this.#ref && this.#overlayHostEl && this.#overlayHostEl.parentNode !== this.#ref) {
			this.#ref.appendChild(this.#overlayHostEl)
		}
	}

	/** Built-in overlay host element inside this `BrConfig` scope, if mounted. */
	public get overlayHost(): HTMLDivElement | undefined {
		return this.#overlayHostEl
	}

	/**
	 * Mounts an imperative overlay component (`BrDialog`, `BrDrawer`, `BrPopover`, `BrMenu`,
	 * etc.) into this `BrConfig`'s built-in overlay host so it inherits theme, accent, density,
	 * locale, and `DefaultsMap`. Returns an idempotent teardown callback.
	 */
	public mountOverlay(
		overlay: BrComponent<any>,
		defaults?: DefaultsMap,
		target?: HTMLElement
	): () => void {
		const existing = this.#mountedOverlays.get(overlay)
		if (existing) {
			return existing
		}

		let host: HTMLElement
		if (target) {
			host = target
		}
		else {
			const overlayHost = this.#overlayHostEl ?? this.#overlayHostComp.element()
			this.#overlayHostEl = overlayHost
			if (this.#ref && overlayHost.parentNode !== this.#ref) {
				this.#ref.appendChild(overlayHost)
			}

			host = overlayHost
		}

		const baseDefaults = this.#activeDefaults ?? currentDefaultsMap()
		let resolvedDefaults: DefaultsMap
		if (defaults && defaults.size > 0) {
			const merged = new Map(baseDefaults)
			for (const [k, v] of defaults) {
				merged.set(k, v)
			}
			resolvedDefaults = merged
		}
		else {
			resolvedDefaults = baseDefaults
		}

		const nodes = withDefaultsMap(resolvedDefaults, () => overlay.nodes())
		for (const node of nodes) {
			host.appendChild(node)
		}

		let cleaned = false
		const unmount = (): void => {
			if (cleaned) {
				return
			}

			cleaned = true
			this.#mountedOverlays.delete(overlay)
			for (const node of nodes) {
				if (node.parentNode === host) {
					host.removeChild(node)
				}
			}

			overlay.remove()
		}

		this.#mountedOverlays.set(overlay, unmount)
		return unmount
	}

	#onCreate(ref: HTMLDivElement): void {
		const opt = this.#resolvedOptions.value ?? _configDefault.resolve(this.#options)
		this.#resolvedOptions.set(opt)
		this.#ref = ref
		this.#ref.classList.add(BrConfig.Classes.Config)
		registerConfigHost(ref)
		registerConfigOverlayMounter(
			ref,
			(overlay, defaults, target) => this.mountOverlay(overlay, defaults, target)
		)
		_hostConfigs.set(ref, this)
		const localeState = this.#localeState.value
		if (localeState) {
			registerConfigLocale(ref, localeState)
			const sb = localeState.subscribe(() => this.#updateAttributes())
			this.#subscribers.push(sb)
		}

		const attrStates = [
			opt?.theme,
			opt?.animation,
			opt?.density,
			opt?.direction,
			opt?.background,
		]
		for (const prop of attrStates) {
			if (prop instanceof State) {
				const sb = prop.subscribe(() => this.#updateAttributes())
				this.#subscribers.push(sb)
			}
		}

		if (opt?.accent instanceof State) {
			const sb = opt.accent.subscribe(() => this.#updateAccent())
			this.#subscribers.push(sb)
		}

		this.#updateAttributes()
		this.#updateAccent()

		if (this.#options.onThemeChange) {
			this.#subscribers.push(this.onThemeChange(this.#options.onThemeChange))
		}

		if (this.#options.onAnimationChange) {
			this.#subscribers.push(this.onAnimationChange(this.#options.onAnimationChange))
		}

		if (this.#options.onDensityChange) {
			this.#subscribers.push(this.onDensityChange(this.#options.onDensityChange))
		}

		if (this.#options.onDirectionChange) {
			this.#subscribers.push(this.onDirectionChange(this.#options.onDirectionChange))
		}

		if (this.#options.onBackgroundChange) {
			this.#subscribers.push(this.onBackgroundChange(this.#options.onBackgroundChange))
		}

		if (this.#options.onAccentChange) {
			this.#subscribers.push(this.onAccentChange(this.#options.onAccentChange))
		}

		if (this.#options.onLocaleChange) {
			this.#subscribers.push(this.onLocaleChange(this.#options.onLocaleChange))
		}

		if (this.#options.onChange) {
			this.#subscribers.push(this.onChange(this.#options.onChange))
		}
	}

	#clearManagedAccent(ref: HTMLDivElement): void {
		if (!this.#managedAccent) {
			return
		}

		ref.style.removeProperty(BrConfig.CSSVars.AccentLight)
		ref.style.removeProperty(BrConfig.CSSVars.OnAccentLight)
		ref.style.removeProperty(BrConfig.CSSVars.AccentDark)
		ref.style.removeProperty(BrConfig.CSSVars.OnAccentDark)
		this.#managedAccent = false
	}

	#updateAccent(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions.value ?? this.#options
		const accentOpt = opt?.accent
		const rawAccent = accentOpt instanceof State ? accentOpt.value : accentOpt
		const seed = _resolveColorInput(rawAccent)
		if (!seed) {
			this.#clearManagedAccent(this.#ref)
			return
		}

		const palette = generateAccentPalette(seed)
		this.#ref.style.setProperty(BrConfig.CSSVars.AccentLight, _formatRgbTriplet(palette.light))
		this.#ref.style.setProperty(
			BrConfig.CSSVars.OnAccentLight,
			_formatRgbTriplet(palette.onLight)
		)
		this.#ref.style.setProperty(BrConfig.CSSVars.AccentDark, _formatRgbTriplet(palette.dark))
		this.#ref.style.setProperty(
			BrConfig.CSSVars.OnAccentDark,
			_formatRgbTriplet(palette.onDark)
		)
		this.#managedAccent = true
	}

	#onRemove(): void {
		for (const unmount of [...this.#mountedOverlays.values()]) {
			unmount()
		}
		this.#mountedOverlays.clear()

		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0

		if (this.#ref) {
			this.#clearManagedAccent(this.#ref)
			_hostConfigs.delete(this.#ref)
			unregisterConfigLocale(this.#ref)
			unregisterConfigHost(this.#ref)
		}

		this.#overlayHostEl = undefined
		this.#activeDefaults = undefined
		this.#ref = undefined
		this.#localeState.set(undefined)
		this.#resolvedOptions.set(undefined)
	}

	#updateAttributes(): void {
		if (!this.#ref) {
			return
		}

		const opt = this.#resolvedOptions.value ?? this.#options

		this.#ref.setAttribute(BrConfig.Attributes.Theme, this.#resolveTheme())
		this.#ref.setAttribute(BrConfig.Attributes.Animation, this.#resolveAnimation())
		this.#ref.setAttribute(BrConfig.Attributes.Density, this.#resolveDensity())
		this.#ref.setAttribute(BrConfig.Attributes.Direction, this.#resolveDirection())
		this.#ref.setAttribute('dir', this.currentDirection)

		const bgOpt = opt?.background
		const background = (bgOpt instanceof State ? bgOpt.value : bgOpt) ?? true
		if (background) {
			this.#ref.removeAttribute(BrConfig.Attributes.Background)
		}
		else {
			this.#ref.setAttribute(BrConfig.Attributes.Background, 'false')
		}
	}

	/**
	 * Resolves the active `BrConfig` instance for a descendant component in priority order:
	 * active render-stack `DefaultsMap` (`onCreate`, `ref`, `effect`) -> nearest `.br:config`
	 * ancestor of `hint` -> sole connected root `BrConfig` -> `undefined`.
	 */
	static current(hint?: Node | EventTarget | null): BrConfig | undefined {
		const fromDefaults = currentDefaultsMap().get(_CONFIG_CONTEXT_KEY)?.config
		if (fromDefaults instanceof BrConfig) {
			return fromDefaults
		}

		if (hint) {
			const host = findConfigContainer(hint)
			if (host) {
				const hostConfig = _hostConfigs.get(host)
				if (hostConfig) {
					return hostConfig
				}
			}
		}

		const fallbackContainer = resolveConfigContainer(undefined, hint)
		if (fallbackContainer && typeof fallbackContainer === 'object') {
			const host = _hostConfigs.has(fallbackContainer as HTMLElement)
				? fallbackContainer as HTMLElement
				: findConfigContainer(fallbackContainer)
			const hostConfig = host ? _hostConfigs.get(host) : undefined
			if (hostConfig) {
				return hostConfig
			}
		}

		return undefined
	}

	/** Scoped default provider propagating `BrConfigDefaultOptions` to descendant `BrConfig`s. */
	static Default: BrDefaultProvider<BrConfigDefaultOptions> = _configDefault.Default

	/** CSS class names applied by `BrConfig`. */
	static Classes = {
		Config     : 'br:config',
		OverlayHost: 'br:overlay-host',
	} as const

	/** Attribute names managed by `BrConfig`. */
	static Attributes = {
		Theme     : 'br:theme',
		Animation : 'br:animation',
		Density   : 'br:density',
		Direction : 'br:direction',
		Background: 'br:background',
	} as const

	/** CSS custom properties managed by `BrConfig.accent`. */
	static CSSVars = {
		AccentLight  : '--br-config-color-accent-light',
		OnAccentLight: '--br-config-color-on-accent-light',
		AccentDark   : '--br-config-color-accent-dark',
		OnAccentDark : '--br-config-color-on-accent-dark',
	} as const

	/**
	 * Scoped CSS custom property `var(--br-config-*)` references for theme colors
	 * (RGB triplets like `rgb(${BrConfig.Tokens.Colors.Accent})` and RGBA channel lists
	 * like `rgba(${BrConfig.Tokens.Colors.SurfaceLayer})`), durations, font families,
	 * font sizes, density-aware radii and spaces, shadows, and transition timing curves.
	 */
	static Tokens = {
		Colors: {
			Background    : 'var(--br-config-color-background)',
			Surface       : 'var(--br-config-color-surface)',
			SurfaceLayer  : 'var(--br-config-color-surface-layer)',
			OnSurface     : 'var(--br-config-color-on-surface)',
			Accent        : 'var(--br-config-color-accent)',
			OnAccent      : 'var(--br-config-color-on-accent)',
			Error         : 'var(--br-config-color-error)',
			OnError       : 'var(--br-config-color-on-error)',
			Border        : 'var(--br-config-color-border)',
			BorderSurface : 'var(--br-config-color-border-surface)',
			BorderElevated: 'var(--br-config-color-border-elevated)',
		},
		Durations: {
			Transition: 'var(--br-config-duration-transition)',
		},
		FontFamilies: {
			SansSerif: 'var(--br-config-font-family-sans-serif)',
			Monospace: 'var(--br-config-font-family-monospace)',
		},
		FontSizes: {
			S      : 'var(--br-config-font-size-s)',
			XS     : 'var(--br-config-font-size-xs)',
			XXS    : 'var(--br-config-font-size-xxs)',
			M      : 'var(--br-config-font-size-m)',
			XM     : 'var(--br-config-font-size-xm)',
			XXM    : 'var(--br-config-font-size-xxm)',
			L      : 'var(--br-config-font-size-l)',
			XL     : 'var(--br-config-font-size-xl)',
			XXL    : 'var(--br-config-font-size-xxl)',
			D      : 'var(--br-config-font-size-d)',
			XD     : 'var(--br-config-font-size-xd)',
			XXD    : 'var(--br-config-font-size-xxd)',
			Caption: 'var(--br-config-font-size-caption)',
			Control: 'var(--br-config-font-size-control)',
		},
		Radii: {
			None: 'var(--br-config-radius-none)',
			XS  : 'var(--br-config-radius-xs)',
			S   : 'var(--br-config-radius-s)',
			M   : 'var(--br-config-radius-m)',
			L   : 'var(--br-config-radius-l)',
			Pill: 'var(--br-config-radius-pill)',
			Full: 'var(--br-config-radius-full)',
		},
		Shadows: {
			Shadow1: 'var(--br-config-shadow-1)',
			Shadow2: 'var(--br-config-shadow-2)',
			Shadow3: 'var(--br-config-shadow-3)',
			Shadow4: 'var(--br-config-shadow-4)',
			Shadow5: 'var(--br-config-shadow-5)',
		},
		Spaces: {
			XXS   : 'var(--br-config-space-xxs)',
			XS    : 'var(--br-config-space-xs)',
			S     : 'var(--br-config-space-s)',
			M     : 'var(--br-config-space-m)',
			L     : 'var(--br-config-space-l)',
			XL    : 'var(--br-config-space-xl)',
			XXL   : 'var(--br-config-space-xxl)',
			XXXL  : 'var(--br-config-space-xxxl)',
			XXXXL : 'var(--br-config-space-xxxxl)',
			XXXXXL: 'var(--br-config-space-xxxxxl)',
		},
		Transitions: {
			Spring             : 'var(--br-config-transition-spring)',
			SpringBounce       : 'var(--br-config-transition-spring-bounce)',
			SpringInverse      : 'var(--br-config-transition-spring-inverse)',
			SpringBounceInverse: 'var(--br-config-transition-spring-bounce-inverse)',
		},
	} as const

	/** Available color scheme modes. */
	static Theme = {
		System: 'system',
		Light : 'light',
		Dark  : 'dark',
	} as const

	/** Available motion preference modes. */
	static Animation = {
		System: 'system',
		On    : 'on',
		Off   : 'off',
	} as const

	/** Available UI density modes. */
	static Density = {
		Auto       : 'auto',
		Compact    : 'compact',
		Comfortable: 'comfortable',
	} as const

	/** Available text direction modes. */
	static Direction = {
		Auto: 'auto',
		Ltr : 'ltr',
		Rtl : 'rtl',
	} as const
}
