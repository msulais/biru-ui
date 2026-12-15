import type { DemoPage } from '../types'
import type { BrConfigDensity } from '../../components/config/config'
import { Animation, Palette } from '../../enums/icons.enum'
import { BrConfig } from '../../components/config/config'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrIcon } from '../../components/icon/icon'
import { BrSlider } from '../../components/slider/slider'
import { codeTag, controlField, el, playground, sectionBlock } from '../helpers'
import { BrElement } from '../../components/element/element'

const { Colors, FontFamilies, FontSizes, Radii, Shadows, Sizes, Spaces, Transitions } = BrConfig.Tokens

type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

const DENSITIES: { label: string, value: BrConfigDensity }[] = [
	{ label: 'Auto', value: BrConfig.Density.Auto },
	{ label: 'Compact', value: BrConfig.Density.Compact },
	{ label: 'Comfortable', value: BrConfig.Density.Comfortable },
]

const RADIUS_TOKENS: { name: string, token: string, css: string, values: string }[] = [
	{ name: 'None', token: 'BrConfig.Tokens.Radii.None', css: Radii.None, values: '0' },
	{ name: 'XS', token: 'BrConfig.Tokens.Radii.XS', css: Radii.XS, values: '0.125rem / 0.25rem' },
	{ name: 'SM', token: 'BrConfig.Tokens.Radii.SM', css: Radii.SM, values: '0.25rem / 0.5rem' },
	{ name: 'MD', token: 'BrConfig.Tokens.Radii.MD', css: Radii.MD, values: '0.5rem / 1rem' },
	{ name: 'LG', token: 'BrConfig.Tokens.Radii.LG', css: Radii.LG, values: '0.5rem / 1.5rem' },
	{ name: 'Pill', token: 'BrConfig.Tokens.Radii.Pill', css: Radii.Pill, values: '0.25rem / 1.25rem' },
	{ name: 'Full', token: 'BrConfig.Tokens.Radii.Full', css: Radii.Full, values: '9999px' },
]

const SPACE_TOKENS: { name: string, token: string, css: string, values: string }[] = [
	{ name: 'XXS', token: 'BrConfig.Tokens.Spaces.XXS', css: Spaces.XXS, values: '0.125rem / 0.25rem' },
	{ name: 'XS', token: 'BrConfig.Tokens.Spaces.XS', css: Spaces.XS, values: '0.25rem / 0.5rem' },
	{ name: 'SM', token: 'BrConfig.Tokens.Spaces.SM', css: Spaces.SM, values: '0.5rem / 0.75rem' },
	{ name: 'MD', token: 'BrConfig.Tokens.Spaces.MD', css: Spaces.MD, values: '0.75rem / 1rem' },
	{ name: 'LG', token: 'BrConfig.Tokens.Spaces.LG', css: Spaces.LG, values: '1rem / 1.25rem' },
	{ name: 'XL', token: 'BrConfig.Tokens.Spaces.XL', css: Spaces.XL, values: '1.25rem / 1.5rem' },
	{ name: 'XXL', token: 'BrConfig.Tokens.Spaces.XXL', css: Spaces.XXL, values: '1.5rem / 2rem' },
	{ name: 'XXXL', token: 'BrConfig.Tokens.Spaces.XXXL', css: Spaces.XXXL, values: '2rem / 2.5rem' },
]

const SIZE_TOKENS: { name: string, token: string, css: string, values: string }[] = [
	{ name: 'XS', token: 'BrConfig.Tokens.Sizes.XS', css: Sizes.XS, values: '1.25rem / 1.5rem' },
	{ name: 'SM', token: 'BrConfig.Tokens.Sizes.SM', css: Sizes.SM, values: '1.5rem / 2rem' },
	{ name: 'MD', token: 'BrConfig.Tokens.Sizes.MD', css: Sizes.MD, values: '2rem / 2.5rem' },
	{ name: 'LG', token: 'BrConfig.Tokens.Sizes.LG', css: Sizes.LG, values: '2.5rem / 3rem' },
	{ name: 'XL', token: 'BrConfig.Tokens.Sizes.XL', css: Sizes.XL, values: '3rem / 3.5rem' },
	{ name: 'IconSM', token: 'BrConfig.Tokens.Sizes.IconSM', css: Sizes.IconSM, values: '1rem / 1.5rem' },
	{ name: 'Target', token: 'BrConfig.Tokens.Sizes.Target', css: Sizes.Target, values: '1.5rem / 2.5rem' },
]

const COLOR_SWATCHES: {
	name : string
	token: string
	css  : string
	text : string
}[] = [
	{ name: 'Background', token: 'BrConfig.Tokens.Colors.Background', css: Colors.Background, text: Colors.OnSurface },
	{ name: 'Surface', token: 'BrConfig.Tokens.Colors.Surface', css: Colors.Surface, text: Colors.OnSurface },
	{ name: 'OnSurface', token: 'BrConfig.Tokens.Colors.OnSurface', css: Colors.OnSurface, text: Colors.Surface },
	{ name: 'Accent', token: 'BrConfig.Tokens.Colors.Accent', css: Colors.Accent, text: Colors.OnAccent },
	{ name: 'OnAccent', token: 'BrConfig.Tokens.Colors.OnAccent', css: Colors.OnAccent, text: Colors.Accent },
	{ name: 'Error', token: 'BrConfig.Tokens.Colors.Error', css: Colors.Error, text: Colors.OnError },
	{ name: 'OnError', token: 'BrConfig.Tokens.Colors.OnError', css: Colors.OnError, text: Colors.Error },
]

const FONT_SCALE: { name: string, token: string, css: string, rem: string }[] = [
	{ name: 'S', token: 'BrConfig.Tokens.FontSizes.S', css: FontSizes.S, rem: '0.75rem' },
	{ name: 'XS', token: 'BrConfig.Tokens.FontSizes.XS', css: FontSizes.XS, rem: '0.875rem' },
	{ name: 'XXS', token: 'BrConfig.Tokens.FontSizes.XXS', css: FontSizes.XXS, rem: '1rem' },
	{ name: 'M', token: 'BrConfig.Tokens.FontSizes.M', css: FontSizes.M, rem: '1.125rem' },
	{ name: 'XM', token: 'BrConfig.Tokens.FontSizes.XM', css: FontSizes.XM, rem: '1.25rem' },
	{ name: 'XXM', token: 'BrConfig.Tokens.FontSizes.XXM', css: FontSizes.XXM, rem: '1.5rem' },
	{ name: 'L', token: 'BrConfig.Tokens.FontSizes.L', css: FontSizes.L, rem: '1.75rem' },
	{ name: 'XL', token: 'BrConfig.Tokens.FontSizes.XL', css: FontSizes.XL, rem: '2rem' },
	{ name: 'XXL', token: 'BrConfig.Tokens.FontSizes.XXL', css: FontSizes.XXL, rem: '2.25rem' },
	{ name: 'D', token: 'BrConfig.Tokens.FontSizes.D', css: FontSizes.D, rem: '2.75rem' },
	{ name: 'XD', token: 'BrConfig.Tokens.FontSizes.XD', css: FontSizes.XD, rem: '3.25rem' },
	{ name: 'XXD', token: 'BrConfig.Tokens.FontSizes.XXD', css: FontSizes.XXD, rem: '3.75rem' },
]

const SHADOW_CARDS: { name: string, css: string }[] = [
	{ name: 'Shadow1', css: Shadows.Shadow1 },
	{ name: 'Shadow2', css: Shadows.Shadow2 },
	{ name: 'Shadow3', css: Shadows.Shadow3 },
	{ name: 'Shadow4', css: Shadows.Shadow4 },
	{ name: 'Shadow5', css: Shadows.Shadow5 },
]

const BORDER_CARDS: { name: string, css: string, shadow: string, note: string }[] = [
	{
		name: 'BrConfig.Tokens.Colors.BorderSurface',
		css: Colors.BorderSurface,
		shadow: Shadows.Shadow1,
		note: 'Resting layout surfaces (Card, Drawer)',
	},
	{
		name: 'BrConfig.Tokens.Colors.BorderElevated',
		css: Colors.BorderElevated,
		shadow: Shadows.Shadow3,
		note: 'Floating overlays (Popover, Menu, ComboBox, Dialog, Tooltip)',
	},
]

const EASING_TRACKS: { label: string, curve: string }[] = [
	{ label: 'Spring', curve: Transitions.Spring },
	{ label: 'SpringBounce', curve: Transitions.SpringBounce },
	{ label: 'SpringInverse', curve: Transitions.SpringInverse },
	{ label: 'SpringBounceInverse', curve: Transitions.SpringBounceInverse },
]

/** Documentation and live design-token visualizer page for Biru UI theming. */
export const themingPage: DemoPage = {
	id: 'theming',
	category: 'Foundations',
	title: 'Theming & Tokens',
	subtitle: 'config.scss · BrConfig.Tokens',
	icon: Palette,
	keywords: [
		'theme',
		'dark',
		'light',
		'system',
		'tokens',
		'css',
		'variables',
		'border',
		'Colors',
		'FontSizes',
		'FontFamilies',
		'Shadows',
		'Radii',
		'Spaces',
		'Sizes',
		'radius',
		'padding',
		'gap',
		'size',
		'density',
		'compact',
		'comfortable',
		'br:density',
		'Transitions',
		'Durations',
		'animation',
		'reduced-motion',
		'br:theme',
		'br:animation',
	],
	description: 'Scoped `.br:config` CSS custom properties for light/dark themes, RGB channel '
		+ 'color tokens, surface borders, typography scale, density-aware radii, spacing, and sizes, '
		+ 'elevation shadows, motion curves, and matching TypeScript constants.',
	api: {
		importFrom: './components/config/config',
		exports: [
			'BrConfig',
			'BrConfig.Tokens',
		],
		signatures: [
			"import { BrConfig } from './components/config/config'",
			'const { Colors, FontSizes, Radii, Shadows, Sizes, Spaces, Transitions } = BrConfig.Tokens',
		],
		stylesheet: 'src/components/config/config.scss',
	},
	example: [
		{
			title: 'Using RGB Channel Tokens in SCSS & CSS',
			description: 'All color variables store comma-separated RGB triplets so callers '
				+ 'can compose solid `rgb(...)` colors or translucent `rgba(..., alpha)` borders.',
			code: [
				'.card {',
				'\tbackground-color: rgb(var(--br-config-color-surface));',
				'\tcolor: rgb(var(--br-config-color-on-surface));',
				'\tborder: 1px solid rgba(var(--br-config-color-accent), 0.25);',
				'\tborder-radius: var(--br-config-radius-md);',
				'\tbox-shadow: var(--br-config-shadow-2);',
				'\tgap: var(--br-config-space-sm);',
				'\tpadding: var(--br-config-space-lg);',
				'\ttransition: transform var(--br-config-duration-transition) var(--br-config-transition-spring);',
				'}',
			].join('\n'),
		},
		{
			title: 'Composing Tokens in TypeScript',
			code: [
				"import { BrConfig } from './components/config/config'",
				"import { BrElement } from './components/element/element'",
				'',
				'const { Colors, FontSizes, Transitions } = BrConfig.Tokens',
				'',
				"const badge = new BrElement('span', {",
				'\tstyle: {',
				'\t\t\'background-color\': `rgba(${Colors.Accent}, 0.14)`,',
				'\t\tcolor: `rgb(${Colors.Accent})`,',
				"\t\t'font-size': FontSizes.S,",
				'\t\t\'transition-timing-function\': Transitions.SpringBounce,',
				'\t},',
				"}, ['Active'])",
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Config Attributes (`br:theme`, `br:animation`, `br:density`, `br:background`)',
			paragraphs: [
				'Theme, motion, density, and canvas background modes are scoped to `BrConfig` (`.br:config`). '
					+ 'Use the sidebar controls at any time to see every token below update live, '
					+ 'or nest a `BrConfig` to override a subtree.',
			],
			bullets: [
				{
					term: 'br:theme="system | light | dark"',
					text: 'Defaults to `-light` tokens and switches colors (`--br-config-color-*`, including '
						+ '`--br-config-color-surface-layer` and `--br-config-color-border-*`) and `--br-config-shadow-1..5` '
						+ 'to `-dark` when `"dark"` is set or when `"system"` matches '
						+ '`@media (prefers-color-scheme: dark)`.',
				},
				{
					term: 'br:animation="system | on | off"',
					text: 'Sets `--br-config-duration-transition` to `.2s` by default, or `0s` when `"off"` '
						+ 'is set or `"system"` matches `@media (prefers-reduced-motion: reduce)`.',
				},
				{
					term: 'br:density="auto | compact | comfortable"',
					text: 'Defaults to `-compact` tokens and switches `--br-config-radius-*`, `--br-config-space-*`, '
						+ 'and `--br-config-size-*` to `-comfortable` when `"comfortable"` is set or when `"auto"` '
						+ 'matches `@media (pointer: coarse)`. Each density-adaptive token also exposes '
						+ '`-compact` and `-comfortable` override pairs.',
				},
				{
					term: 'br:background="false"',
					text: 'Paints `rgb(var(--br-config-color-background))` on `.br:config` by default; pass '
						+ '`background: false` on `BrConfig` for a transparent canvas.',
				},
			],
		},
	],
	options: [
		{
			name: 'br:theme',
			type: "'system' | 'light' | 'dark'",
			defaultValue: "'system'",
			description: 'Attribute on `.br:config` selecting light, dark, or OS-matched color and shadow tokens.',
		},
		{
			name: 'br:animation',
			type: "'system' | 'on' | 'off'",
			defaultValue: "'system'",
			description: 'Attribute on `.br:config` toggling `--br-config-duration-transition` between `.2s` and `0s`.',
		},
		{
			name: 'br:density',
			type: "'auto' | 'compact' | 'comfortable'",
			defaultValue: "'auto'",
			description: 'Attribute on `.br:config` switching `--br-config-radius-*`, `--br-config-space-*`, and `--br-config-size-*` between compact and comfortable tokens.',
		},
		{
			name: 'br:background',
			type: "'false'",
			defaultValue: 'omitted (painted)',
			description: 'When set to `"false"`, keeps the `.br:config` element background transparent.',
		},
	],
	constants: [
		{
			name: 'BrConfig.Tokens.Colors',
			description: 'RGB triplet custom properties used inside `rgb(...)` or `rgba(..., alpha)`.',
			entries: [
				{ key: 'BrConfig.Tokens.Colors.Background', value: 'var(--br-config-color-background)', note: 'Light: 243,243,243 · Dark: 32,32,32' },
				{ key: 'BrConfig.Tokens.Colors.Surface', value: 'var(--br-config-color-surface)', note: 'Light: 255,255,255 · Dark: 43,43,43' },
				{ key: 'BrConfig.Tokens.Colors.SurfaceLayer', value: 'var(--br-config-color-surface-layer)', note: 'Light: 255,255,255,0.86 · Dark: 255,255,255,0.06 (stackable RGBA)' },
				{ key: 'BrConfig.Tokens.Colors.OnSurface', value: 'var(--br-config-color-on-surface)', note: 'Light: 15,23,42 · Dark: 250,250,250' },
				{ key: 'BrConfig.Tokens.Colors.Accent', value: 'var(--br-config-color-accent)', note: 'Light: 1,66,127 · Dark: 110,185,255' },
				{ key: 'BrConfig.Tokens.Colors.OnAccent', value: 'var(--br-config-color-on-accent)', note: 'Light: 255,255,255 · Dark: 0,1,2' },
				{ key: 'BrConfig.Tokens.Colors.Error', value: 'var(--br-config-color-error)', note: 'Light: 220,38,38 · Dark: 248,113,113' },
				{ key: 'BrConfig.Tokens.Colors.OnError', value: 'var(--br-config-color-on-error)', note: 'Light: 255,255,255 · Dark: 15,23,42' },
				{ key: 'BrConfig.Tokens.Colors.BorderSurface', value: 'var(--br-config-color-border-surface)', note: 'Light: 15,23,42,0.1 · Dark: 0,0,0,0.28 (resting surfaces)' },
				{ key: 'BrConfig.Tokens.Colors.BorderElevated', value: 'var(--br-config-color-border-elevated)', note: 'Light: 15,23,42,0.14 · Dark: 0,0,0,0.44 (floating overlays)' },
			],
		},
		{
			name: 'BrConfig.Tokens.FontSizes & FontFamilies',
			entries: [
				{ key: 'BrConfig.Tokens.FontSizes.S .. XXS', value: '0.75rem / 0.875rem / 1rem', note: 'S, XS, XXS' },
				{ key: 'BrConfig.Tokens.FontSizes.M .. XXM', value: '1.125rem / 1.25rem / 1.5rem', note: 'M, XM, XXM' },
				{ key: 'BrConfig.Tokens.FontSizes.L .. XXL', value: '1.75rem / 2rem / 2.25rem', note: 'L, XL, XXL' },
				{ key: 'BrConfig.Tokens.FontSizes.D .. XXD', value: '2.75rem / 3.25rem / 3.75rem', note: 'Display D, XD, XXD' },
				{ key: 'BrConfig.Tokens.FontFamilies.SansSerif', value: 'var(--br-config-font-family-sans-serif)', note: 'System sans-serif stack' },
				{ key: 'BrConfig.Tokens.FontFamilies.Monospace', value: 'var(--br-config-font-family-monospace)', note: 'System monospace stack' },
			],
		},
		{
			name: 'BrConfig.Tokens.Radii',
			description: 'Density-aware border-radius custom properties (with `-compact` / `-comfortable` override pairs).',
			entries: [
				{ key: 'BrConfig.Tokens.Radii.None', value: 'var(--br-config-radius-none)', note: '0 (invariant)' },
				{ key: 'BrConfig.Tokens.Radii.XS', value: 'var(--br-config-radius-xs)', note: 'Compact: 0.125rem · Comfortable: 0.25rem' },
				{ key: 'BrConfig.Tokens.Radii.SM', value: 'var(--br-config-radius-sm)', note: 'Compact: 0.25rem · Comfortable: 0.5rem' },
				{ key: 'BrConfig.Tokens.Radii.MD', value: 'var(--br-config-radius-md)', note: 'Compact: 0.5rem · Comfortable: 1rem' },
				{ key: 'BrConfig.Tokens.Radii.LG', value: 'var(--br-config-radius-lg)', note: 'Compact: 0.5rem · Comfortable: 1.5rem' },
				{ key: 'BrConfig.Tokens.Radii.Pill', value: 'var(--br-config-radius-pill)', note: 'Compact: 0.25rem · Comfortable: 1.25rem' },
				{ key: 'BrConfig.Tokens.Radii.Full', value: 'var(--br-config-radius-full)', note: '9999px (invariant)' },
			],
		},
		{
			name: 'BrConfig.Tokens.Spaces',
			description: 'Unified density-aware spacing scale for `padding` and `gap` (with `-compact` / `-comfortable` override pairs).',
			entries: [
				{ key: 'BrConfig.Tokens.Spaces.XXS', value: 'var(--br-config-space-xxs)', note: 'Compact: 0.125rem · Comfortable: 0.25rem' },
				{ key: 'BrConfig.Tokens.Spaces.XS', value: 'var(--br-config-space-xs)', note: 'Compact: 0.25rem · Comfortable: 0.5rem' },
				{ key: 'BrConfig.Tokens.Spaces.SM', value: 'var(--br-config-space-sm)', note: 'Compact: 0.5rem · Comfortable: 0.75rem' },
				{ key: 'BrConfig.Tokens.Spaces.MD', value: 'var(--br-config-space-md)', note: 'Compact: 0.75rem · Comfortable: 1rem' },
				{ key: 'BrConfig.Tokens.Spaces.LG', value: 'var(--br-config-space-lg)', note: 'Compact: 1rem · Comfortable: 1.25rem' },
				{ key: 'BrConfig.Tokens.Spaces.XL', value: 'var(--br-config-space-xl)', note: 'Compact: 1.25rem · Comfortable: 1.5rem' },
				{ key: 'BrConfig.Tokens.Spaces.XXL', value: 'var(--br-config-space-xxl)', note: 'Compact: 1.5rem · Comfortable: 2rem' },
				{ key: 'BrConfig.Tokens.Spaces.XXXL', value: 'var(--br-config-space-xxxl)', note: 'Compact: 2rem · Comfortable: 2.5rem' },
			],
		},
		{
			name: 'BrConfig.Tokens.Sizes',
			description: 'Density-aware control, icon, and touch-target size custom properties (with `-compact` / `-comfortable` override pairs).',
			entries: [
				{ key: 'BrConfig.Tokens.Sizes.XS', value: 'var(--br-config-size-xs)', note: 'Compact: 1.25rem · Comfortable: 1.5rem' },
				{ key: 'BrConfig.Tokens.Sizes.SM', value: 'var(--br-config-size-sm)', note: 'Compact: 1.5rem · Comfortable: 2rem' },
				{ key: 'BrConfig.Tokens.Sizes.MD', value: 'var(--br-config-size-md)', note: 'Compact: 2rem · Comfortable: 2.5rem' },
				{ key: 'BrConfig.Tokens.Sizes.LG', value: 'var(--br-config-size-lg)', note: 'Compact: 2.5rem · Comfortable: 3rem' },
				{ key: 'BrConfig.Tokens.Sizes.XL', value: 'var(--br-config-size-xl)', note: 'Compact: 3rem · Comfortable: 3.5rem' },
				{ key: 'BrConfig.Tokens.Sizes.IconSM', value: 'var(--br-config-size-icon-sm)', note: 'Compact: 1rem · Comfortable: 1.5rem' },
				{ key: 'BrConfig.Tokens.Sizes.Target', value: 'var(--br-config-size-target)', note: 'Compact: 1.5rem · Comfortable: 2.5rem' },
			],
		},
		{
			name: 'BrConfig.Tokens.Shadows, Transitions & Durations',
			entries: [
				{ key: 'BrConfig.Tokens.Shadows.Shadow1..5', value: 'var(--br-config-shadow-1..5)', note: 'Adaptive light/dark elevation' },
				{ key: 'BrConfig.Tokens.Transitions.Spring', value: 'cubic-bezier(.25, 0, 0, 1)' },
				{ key: 'BrConfig.Tokens.Transitions.SpringBounce', value: 'cubic-bezier(.25, 0, 0, 2)' },
				{ key: 'BrConfig.Tokens.Transitions.SpringInverse', value: 'cubic-bezier(1, 0, 0.75, 1)' },
				{ key: 'BrConfig.Tokens.Transitions.SpringBounceInverse', value: 'cubic-bezier(1, -1, 0.75, 1)' },
				{ key: 'BrConfig.Tokens.Durations.Transition', value: 'var(--br-config-duration-transition)', note: '.2s (or 0s when animations off)' },
			],
		},
	],
	related: ['getting-started', 'config', 'heading', 'button', 'component'],
	render: () => {
		const alpha = new State(0.25)
		const motionToggled = new State(false)
		const previewDensity = new State<BrConfigDensity>(BrConfig.Density.Compact)

		const densityButtons = DENSITIES.map(item => (
			new BrButton({
				size: BrButton.Size.Small,
				variant: State.computed<_ButtonVariant[]>(() => (
					previewDensity.value === item.value
						? [BrButton.Variant.Filled]
						: [BrButton.Variant.Outlined]
				)),
				events: { click: () => previewDensity.set(item.value) },
			}, [item.label])
		))

		const radiusBoxes = RADIUS_TOKENS.map(item => (
			el('div', {
				style: {
					'align-items': 'center',
					'background-color': `rgb(${Colors.Surface})`,
					border: `1px solid rgba(${Colors.BorderSurface})`,
					'border-radius': item.css,
					'box-shadow': Shadows.Shadow1,
					display: 'flex',
					'flex-direction': 'column',
					gap: '0.25rem',
					'justify-content': 'center',
					'min-height': '4.5rem',
					padding: '0.75rem',
					transition: `border-radius ${BrConfig.Tokens.Durations.Transition}`,
				},
			}, [
				codeTag(item.name),
				el('span', {
					style: {
						color: `rgba(${Colors.OnSurface}, 0.72)`,
						'font-size': FontSizes.S,
					},
				}, [item.values]),
			])
		))

		const spaceRows = SPACE_TOKENS.map(item => (
			el('div', {
				attrs: { 'data-demo': 'scale-row' },
			}, [
				codeTag(`${item.token} (${item.values})`),
				el('div', {
					style: {
						'background-color': `rgb(${Colors.Accent})`,
						'border-radius': Radii.XS,
						height: '0.75rem',
						transition: `width ${BrConfig.Tokens.Durations.Transition}`,
						width: item.css,
					},
				}, []),
			])
		))

		const sizeRows = SIZE_TOKENS.map(item => (
			el('div', {
				attrs: { 'data-demo': 'scale-row' },
			}, [
				codeTag(`${item.token} (${item.values})`),
				el('div', {
					style: {
						'background-color': `rgba(${Colors.Accent}, 0.24)`,
						border: `1px solid rgb(${Colors.Accent})`,
						'border-radius': Radii.SM,
						height: item.css,
						transition: `width ${BrConfig.Tokens.Durations.Transition}, height ${BrConfig.Tokens.Durations.Transition}`,
						width: item.css,
					},
				}, []),
			])
		))

		const densityPreview = new BrConfig({
			density: previewDensity,
			background: false,
			style: {
				display: 'flex',
				'flex-direction': 'column',
				gap: '1rem',
				width: '100%',
			},
		}, [
			el('div', {
				style: {
					display: 'grid',
					gap: '0.75rem',
					'grid-template-columns': 'repeat(auto-fill, minmax(9rem, 1fr))',
				},
			}, radiusBoxes),
			el('div', { attrs: { 'data-demo': 'scale-list' } }, spaceRows),
			el('div', { attrs: { 'data-demo': 'scale-list' } }, sizeRows),
		])

		const swatchCards = COLOR_SWATCHES.map(swatch => (
			el('div', {
				attrs: { 'data-demo': 'swatch-card' },
			}, [
				el('div', {
					attrs: { 'data-demo': 'swatch-chip' },
					style: { 'background-color': `rgb(${swatch.css})` },
				}, [
					el('span', {
						style: { color: `rgb(${swatch.text})` },
					}, [swatch.name]),
				]),
				el('div', {
					attrs: { 'data-demo': 'swatch-meta' },
				}, [
					codeTag(swatch.token),
				]),
			])
		))

		const alphaDemo = el('div', {
			attrs: { 'data-demo': 'swatch-chip' },
			style: {
				'background-color': State.computed(() => (
					`rgba(${Colors.Accent}, ${alpha.value.toFixed(2)})`
				)),
				padding: '0.75rem 1rem',
				width: '100%',
			},
		}, [
			State.computed(() => `rgba(${Colors.Accent}, ${alpha.value.toFixed(2)})`),
		])

		const typographyRows = FONT_SCALE.map(item => (
			el('div', {
				attrs: { 'data-demo': 'scale-row' },
			}, [
				codeTag(`${item.token} (${item.rem})`),
				el('span', {
					style: {
						'font-size': item.css,
						'font-family': FontFamilies.SansSerif,
					},
				}, [`Biru UI ${item.name}`]),
			])
		))

		const shadowBoxes = SHADOW_CARDS.map(item => (
			el('div', {
				attrs: { 'data-demo': 'shadow-card' },
				style: { 'box-shadow': item.css },
			}, [
				codeTag(item.name),
			])
		))

		const borderBoxes = BORDER_CARDS.map(item => (
			el('div', {
				attrs: { 'data-demo': 'border-card' },
				style: {
					border: `1px solid rgba(${item.css})`,
					'box-shadow': item.shadow,
				},
			}, [
				codeTag(item.name),
				el('p', {}, [item.note]),
			])
		))

		const surfaceLayerPreview = el('div', {
			style: {
				'background-clip': 'padding-box',
				'background-color': `rgba(${Colors.SurfaceLayer})`,
				border: `1px solid rgba(${Colors.BorderSurface})`,
				'border-radius': '0.5rem',
				display: 'flex',
				'flex-direction': 'column',
				gap: '0.5rem',
				padding: '0.75rem',
			},
		}, [
			codeTag('BrConfig.Tokens.Colors.SurfaceLayer — Layer 1'),
			el('div', {
				style: {
					'background-clip': 'padding-box',
					'background-color': `rgba(${Colors.SurfaceLayer})`,
					border: `1px solid rgba(${Colors.BorderSurface})`,
					'border-radius': '0.5rem',
					display: 'flex',
					'flex-direction': 'column',
					gap: '0.5rem',
					padding: '0.75rem',
				},
			}, [
				codeTag('BrConfig.Tokens.Colors.SurfaceLayer — Layer 2'),
				el('div', {
					style: {
						'background-clip': 'padding-box',
						'background-color': `rgba(${Colors.SurfaceLayer})`,
						border: `1px solid rgba(${Colors.BorderSurface})`,
						'border-radius': '0.5rem',
						padding: '0.75rem',
					},
				}, [
					codeTag('BrConfig.Tokens.Colors.SurfaceLayer — Layer 3'),
				]),
			]),
		])

		const motionRows = EASING_TRACKS.map(track => (
			el('div', {
				attrs: { 'data-demo': 'motion-row' },
			}, [
				codeTag(track.label),
				el('div', {
					attrs: { 'data-demo': 'motion-track' },
				}, [
					el('div', {
						attrs: { 'data-demo': 'motion-bar' },
						style: {
							left: State.computed<string>(() => (
								motionToggled.value ? 'calc(100% - 3.25rem)' : '.25rem'
							)),
							'transition-timing-function': track.curve,
						},
					}, []),
				]),
			])
		))

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [
					el('div', { attrs: { 'data-demo': 'swatch-grid' } }, swatchCards),
					alphaDemo,
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`Accent alpha=${alpha.value.toFixed(2)} • `
							+ 'Toggle Theme & Animations in the sidebar to see live updates.'
						)),
					]),
				],
				controls: [
					controlField('Dynamic Alpha Composition', [
						new BrSlider({
							name: 'demo-token-alpha',
							min: 0.1,
							max: 1,
							step: 0.05,
							value: alpha,
							ariaLabel: 'Accent opacity alpha',
						}),
					]),
				],
			}),
			sectionBlock('Typography Scale', [
				el('div', { attrs: { 'data-demo': 'scale-list' } }, typographyRows),
			], 'Twelve modular scale steps from BrConfig.Tokens.FontSizes.S (0.75rem) to BrConfig.Tokens.FontSizes.XXD (3.75rem).'),
			sectionBlock('Density Tokens (Radius, Space & Size)', [
				el('div', {
					style: { display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' },
				}, densityButtons),
				densityPreview,
			], 'Density-adaptive border-radius (`--br-config-radius-*`), unified spacing (`--br-config-space-*`), '
				+ 'and control/element size (`--br-config-size-*`) tokens that follow `br:density` on `.br:config`.'),
			sectionBlock('Elevation Shadows', [
				el('div', { attrs: { 'data-demo': 'shadow-grid' } }, shadowBoxes),
			], 'Theme-adaptive box shadows (`--br-config-shadow-1` through `--br-config-shadow-5`).'),
			sectionBlock('Surface Borders', [
				el('div', { attrs: { 'data-demo': 'border-grid' } }, borderBoxes),
			], 'Two-tier borders (`--br-config-color-border-surface` and `--br-config-color-border-elevated`) using '
				+ 'black-alpha strokes in dark mode with `background-clip: padding-box`.'),
			sectionBlock('Surface Layer', [
				surfaceLayerPreview,
			], 'Translucent `rgba(var(--br-config-color-surface-layer))` (`BrConfig.Tokens.Colors.SurfaceLayer`) fill '
				+ 'allowing nested elevated cards to stack with distinct visual luminance.'),
			sectionBlock('Motion & Spring Curves', [
				el('div', {}, [
					new BrButton({
						variant: [BrButton.Variant.Tonal, BrButton.Variant.Colored],
						events: { click: () => motionToggled.set(v => !v) },
					}, [new BrIcon(Animation), 'Toggle Motion Preview']),
				]),
				el('div', { attrs: { 'data-demo': 'motion-list' } }, motionRows),
			], 'Spring cubic-bezier curves driven by `--br-config-duration-transition`.'),
		])
	},
}
