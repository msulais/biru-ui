/**
 * CSS custom property references for theme color RGB triplets (`rgb(${Colors.Accent})`)
 * and RGBA channel lists (`rgba(${Colors.SurfaceLayer})`, `rgba(${Colors.BorderSurface})`).
 */
export const Colors = {
	Background    : 'var(--g-color-background)',
	Surface       : 'var(--g-color-surface)',
	SurfaceLayer  : 'var(--g-color-surface-layer)',
	OnSurface     : 'var(--g-color-on-surface)',
	Accent        : 'var(--g-color-accent)',
	OnAccent      : 'var(--g-color-on-accent)',
	Error         : 'var(--g-color-error)',
	OnError       : 'var(--g-color-on-error)',
	BorderSurface : 'var(--g-color-border-surface)',
	BorderElevated: 'var(--g-color-border-elevated)',
} as const

/** CSS custom property references for transition durations. */
export const Durations = {
	Transition: 'var(--g-duration-transition)'
} as const

/** CSS custom property references for font family stacks. */
export const FontFamilies = {
	SansSerif: 'var(--g-font-family-sans-serif)',
	Monospace: 'var(--g-font-family-monospace)',
} as const

/** CSS custom property references for typography scale sizes. */
export const FontSizes = {
	S  : 'var(--g-font-size-s)',
	XS : 'var(--g-font-size-xs)',
	XXS: 'var(--g-font-size-xxs)',
	M  : 'var(--g-font-size-m)',
	XM : 'var(--g-font-size-xm)',
	XXM: 'var(--g-font-size-xxm)',
	L  : 'var(--g-font-size-l)',
	XL : 'var(--g-font-size-xl)',
	XXL: 'var(--g-font-size-xxl)',
	D  : 'var(--g-font-size-d)',
	XD : 'var(--g-font-size-xd)',
	XXD: 'var(--g-font-size-xxd)',
} as const

/** CSS custom property references for elevation shadows. */
export const Shadows = {
	Shadow1: 'var(--g-shadow-1)',
	Shadow2: 'var(--g-shadow-2)',
	Shadow3: 'var(--g-shadow-3)',
	Shadow4: 'var(--g-shadow-4)',
	Shadow5: 'var(--g-shadow-5)',
} as const

/** CSS custom property references for transition timing curves. */
export const Transitions = {
	Spring             : 'var(--g-transition-spring)',
	SpringBounce       : 'var(--g-transition-spring-bounce)',
	SpringInverse      : 'var(--g-transition-spring-inverse)',
	SpringBounceInverse: 'var(--g-transition-spring-bounce-inverse)',
} as const