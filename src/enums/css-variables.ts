/**
 * CSS custom property references for theme color RGB triplets (`rgb(${Colors.Accent})`)
 * and RGBA channel lists (`rgba(${Colors.SurfaceLayer})`, `rgba(${Colors.BorderSurface})`).
 */
export const Colors = {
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
} as const

/** CSS custom property references for transition durations. */
export const Durations = {
	Transition: 'var(--br-config-duration-transition)'
} as const

/** CSS custom property references for font family stacks. */
export const FontFamilies = {
	SansSerif: 'var(--br-config-font-family-sans-serif)',
	Monospace: 'var(--br-config-font-family-monospace)',
} as const

/** CSS custom property references for typography scale sizes. */
export const FontSizes = {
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
} as const

/** CSS custom property references for elevation shadows. */
export const Shadows = {
	Shadow1: 'var(--br-config-shadow-1)',
	Shadow2: 'var(--br-config-shadow-2)',
	Shadow3: 'var(--br-config-shadow-3)',
	Shadow4: 'var(--br-config-shadow-4)',
	Shadow5: 'var(--br-config-shadow-5)',
} as const

/** CSS custom property references for transition timing curves. */
export const Transitions = {
	Spring             : 'var(--br-config-transition-spring)',
	SpringBounce       : 'var(--br-config-transition-spring-bounce)',
	SpringInverse      : 'var(--br-config-transition-spring-inverse)',
	SpringBounceInverse: 'var(--br-config-transition-spring-bounce-inverse)',
} as const