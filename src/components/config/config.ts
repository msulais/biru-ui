import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { OptionalComponentChildren, ReadableState } from "../_utils.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import type { Locale, LocaleDirection, LocaleInput } from "../../locales/types.ts"
import { State } from "../../utils/state.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createMediaQuery } from "../../router/media.ts"
import { generateAccentPalette, parseColor, type RgbColor } from "../_color.ts"
import { createDefaultScope } from "../default/default.ts"
import {
	mergeDefaultOptions,
	setComponentDefaultsTransformer,
} from "../component/component.ts"
import { BrElement } from "../element/element.ts"
import { registerConfigHost, unregisterConfigHost } from "../_utils.ts"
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

/**
 * Configuration options for `BrConfig`, scoping design tokens, base resets,
 * `theme`, `animation`, `density`, `direction`, `background`, auto-contrasted
 * `accent`, and reactive `locale` to its `<div>` subtree.
 */
export type BrConfigOptions = BrElementOptions<'div'> & {
	theme     ?: OptionalStateData<BrConfigTheme>
	animation ?: OptionalStateData<BrConfigAnimation>
	density   ?: OptionalStateData<BrConfigDensity>
	direction ?: OptionalStateData<BrConfigDirection>
	background?: OptionalStateData<boolean>
	accent    ?: BrConfigColor | ReadableState<BrConfigColor | undefined>
	locale    ?: LocaleInput | ReadableState<LocaleInput | undefined>
}

/** Scoped default options inherited by descendant `BrConfig` instances via `BrConfig.Default`. */
export type BrConfigDefaultOptions = Pick<
	BrConfigOptions,
	'style' | 'theme' | 'animation' | 'density' | 'direction' | 'background' | 'accent' | 'locale'
>

const _configDefault: BrDefaultScope<BrConfigDefaultOptions> = createDefaultScope(
	'br:config:default'
)
const _systemDarkQuery = createMediaQuery('(prefers-color-scheme: dark)')
const _systemReducedMotionQuery = createMediaQuery('(prefers-reduced-motion: reduce)')
const _coarsePointerQuery = createMediaQuery('(pointer: coarse)')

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
	#ref            ?: HTMLDivElement
	#options         : BrConfigOptions
	#resolvedOptions = new State<BrConfigOptions | undefined>(undefined)
	#localeState    ?: State<Locale>
	#subscribers     : (() => void)[] = []
	#managedAccent   = false

	/** Creates a config scope component with optional `BrConfigOptions` and `children`. */
	constructor(options: BrConfigOptions = {}, children?: OptionalComponentChildren) {
		super('div', options, children, _configDefault.key)
		this.#options = options
		setComponentDefaultsTransformer(this, (parent) => {
			const parentLocale = getLocaleStateFromDefaults(parent)
			const scopedDefaults = parent.get(_configDefault.key)
			const mergedOpt = mergeDefaultOptions(
				scopedDefaults,
				this.#options as Record<string, unknown>
			) as BrConfigOptions | undefined
			const localeOpt = mergedOpt?.locale
			const localeState = State.computed<Locale>(() => {
				const base = parentLocale ? parentLocale.value : enUS
				const override = localeOpt instanceof State
					? (localeOpt.value as LocaleInput | undefined)
					: (localeOpt as LocaleInput | undefined)
				return mergeLocale(base, override)
			})
			this.#localeState = localeState
			return extendLocaleDefaults(parent, localeState)
		})
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	/**
	 * Effective resolved `Locale` for this config scope (auto-tracks inside
	 * `State.computed()` / `State.effect()`).
	 */
	public get currentLocale(): Locale {
		if (this.#localeState) {
			return this.#localeState.value
		}

		const localeOpt = this.#options.locale
		const override = localeOpt instanceof State
			? (localeOpt.value as LocaleInput | undefined)
			: (localeOpt as LocaleInput | undefined)
		return mergeLocale(enUS, override)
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

	#onCreate(ref: HTMLDivElement): void {
		const opt = _configDefault.resolve(this.#options)
		this.#resolvedOptions.set(opt)
		this.#ref = ref
		this.#ref.classList.add(BrConfig.Classes.Config)
		registerConfigHost(ref)
		if (this.#localeState) {
			registerConfigLocale(ref, this.#localeState)
			const sb = this.#localeState.subscribe(() => this.#updateAttributes())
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
		if (this.#ref) {
			this.#clearManagedAccent(this.#ref)
			unregisterConfigLocale(this.#ref)
			unregisterConfigHost(this.#ref)
		}

		this.#ref = undefined
		this.#localeState = undefined
		this.#resolvedOptions.set(undefined)
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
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

	/** Scoped default provider propagating `BrConfigDefaultOptions` to descendant `BrConfig`s. */
	static Default: BrDefaultProvider<BrConfigDefaultOptions> = _configDefault.Default

	/** CSS class names applied by `BrConfig`. */
	static Classes = {
		Config: 'br:config'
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
	 * font sizes, density-aware radii, shadows, sizes, spaces, and transition timing curves.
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
			S  : 'var(--br-config-font-size-s)',
			XS : 'var(--br-config-font-size-xs)',
			XXS: 'var(--br-config-font-size-xxs)',
			M  : 'var(--br-config-font-size-m)',
			XM : 'var(--br-config-font-size-xm)',
			XXM: 'var(--br-config-font-size-xxm)',
			L  : 'var(--br-config-font-size-l)',
			XL : 'var(--br-config-font-size-xl)',
			XXL: 'var(--br-config-font-size-xxl)',
			D  : 'var(--br-config-font-size-d)',
			XD : 'var(--br-config-font-size-xd)',
			XXD: 'var(--br-config-font-size-xxd)',
		},
		Radii: {
			None: 'var(--br-config-radius-none)',
			XS  : 'var(--br-config-radius-xs)',
			SM  : 'var(--br-config-radius-sm)',
			MD  : 'var(--br-config-radius-md)',
			LG  : 'var(--br-config-radius-lg)',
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
		Sizes: {
			XS    : 'var(--br-config-size-xs)',
			SM    : 'var(--br-config-size-sm)',
			MD    : 'var(--br-config-size-md)',
			LG    : 'var(--br-config-size-lg)',
			XL    : 'var(--br-config-size-xl)',
			IconSM: 'var(--br-config-size-icon-sm)',
			Target: 'var(--br-config-size-target)',
		},
		Spaces: {
			XXS : 'var(--br-config-space-xxs)',
			XS  : 'var(--br-config-space-xs)',
			SM  : 'var(--br-config-space-sm)',
			MD  : 'var(--br-config-space-md)',
			LG  : 'var(--br-config-space-lg)',
			XL  : 'var(--br-config-space-xl)',
			XXL : 'var(--br-config-space-xxl)',
			XXXL: 'var(--br-config-space-xxxl)',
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
