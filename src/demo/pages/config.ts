import type { DemoPage } from '../types'
import type { StyleRecord } from '../../components/component/component'
import type {
	BrConfigAnimation,
	BrConfigDirection,
	BrConfigTheme,
} from '../../components/config/config'
import type { Locale } from '../../locales/index'
import { Palette, Tune } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import {
	arSA,
	deDE,
	enUS,
	esES,
	frFR,
	hiIN,
	idID,
	itIT,
	jaJP,
	koKR,
	msMY,
	nlNL,
	ptBR,
	ruRU,
	thTH,
	trTR,
	viVN,
	zhCN,
	zhTW,
} from '../../locales/index'
import { BrButton } from '../../components/button/button'
import { BrCard } from '../../components/card/card'
import { BrColorPicker } from '../../components/color-picker/color-picker'
import { BrComboBox, BrComboBoxItem } from '../../components/combobox/combobox'
import { BrConfig } from '../../components/config/config'
import { BrDatePickerView } from '../../components/date-picker-view/date-picker-view'
import { BrElement } from '../../components/element/element'
import { BrHeading } from '../../components/heading/heading'
import { BrIcon } from '../../components/icon/icon'
import { BrPagination } from '../../components/pagination/pagination'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

const THEMES: { label: string, value: BrConfigTheme }[] = [
	{ label: 'System', value: BrConfig.Theme.System },
	{ label: 'Light', value: BrConfig.Theme.Light },
	{ label: 'Dark', value: BrConfig.Theme.Dark },
]

const ANIMATIONS: { label: string, value: BrConfigAnimation }[] = [
	{ label: 'System', value: BrConfig.Animation.System },
	{ label: 'On', value: BrConfig.Animation.On },
	{ label: 'Off', value: BrConfig.Animation.Off },
]

const DIRECTIONS: { label: string, value: BrConfigDirection }[] = [
	{ label: 'Auto', value: BrConfig.Direction.Auto },
	{ label: 'LTR', value: BrConfig.Direction.Ltr },
	{ label: 'RTL', value: BrConfig.Direction.Rtl },
]

const ACCENT_SWATCHES: { label: string, hex: string | undefined }[] = [
	{ label: 'Default (Biru)', hex: undefined },
	{ label: 'Emerald', hex: '#10b981' },
	{ label: 'Violet', hex: '#8b5cf6' },
	{ label: 'Amber', hex: '#f59e0b' },
	{ label: 'Crimson', hex: '#ef4444' },
	{ label: 'Pink', hex: '#ec4899' },
]

/** Documentation and interactive playground page for `BrConfig`. */
export const configPage: DemoPage = {
	id: 'config',
	category: 'Foundations',
	title: 'Config Scope',
	subtitle: 'BrConfig',
	icon: Tune,
	keywords: [
		'config',
		'BrConfig',
		'theme',
		'animation',
		'background',
		'direction',
		'rtl',
		'ltr',
		'scope',
		'astro',
		'island',
		'isolation',
		'nested',
	],
	description: 'Scoped configuration container (`<div class="br:config">`) that isolates '
		+ 'Biru UI design tokens, base resets, color scheme, motion preferences, and Top Layer '
		+ 'overlay mounting to its subtree without polluting `:root` or sibling frameworks.',
	api: {
		importFrom: './components/config/config',
		exports: [
			'BrConfig',
			'type BrConfigOptions',
			'type BrConfigDefaultOptions',
			'type BrConfigTheme',
			'type BrConfigAnimation',
			'type BrConfigDensity',
			'type BrConfigDirection',
			'type BrConfigColor',
		],
		signatures: [
			'new BrConfig(options?: BrConfigOptions, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		rootClass: 'br:config',
		stylesheet: 'src/components/config/config.scss',
		domElement: '<div class="br:config">',
	},
	example: [
		{
			title: 'Wrapping a Biru UI App or Astro Island',
			code: [
				"import { BrButton, BrConfig, State } from './index'",
				'',
				'const theme = new State(BrConfig.Theme.System)',
				'',
				'const root = new BrConfig({',
				'\ttheme,',
				'\tanimation: BrConfig.Animation.System,',
				'}, [',
				'\tnew BrButton({ variant: [BrButton.Variant.Filled] }, [\'Click me\']),',
				'])',
				'',
				"document.querySelector('#app')?.append(root.element())",
			].join('\n'),
		},
		{
			title: 'Auto-Contrasted Accent & Nested Theme',
			code: [
				"import { BrButton, BrCard, BrConfig } from './index'",
				'',
				'// Automatically generates WCAG-contrasted light & dark accent tokens',
				'const brandSection = new BrConfig({',
				'\ttheme: BrConfig.Theme.Dark,',
				"\taccent: '#10b981',",
				'}, [',
				"\tnew BrCard({}, ['Isolated dark section with auto-contrasted emerald accent']),",
				"\tnew BrButton({ variant: [BrButton.Variant.Filled] }, ['Action']),",
				'])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Multi-Framework & Astro Island Isolation',
			paragraphs: [
				'Always wrap everything in `BrConfig` as the root when using Biru UI\'s built-in '
					+ 'components, unless you are implementing your own design with only '
					+ '`BrComponent` and `BrElement`.',
				'All design tokens (`--br-config-*`) and scoped element resets live inside `.br:config` '
					+ 'rather than `:root` or global `*` selectors. Importing Biru UI in an Astro '
					+ 'page alongside React, Vue, Svelte, or Tailwind will not alter host styles.',
				'Top Layer overlays (`BrPopover`, `BrMenu`, `BrTooltip`, `BrDialog`, `BrDrawer`, '
					+ 'and `BrImage` previews) automatically resolve and mount inside their enclosing '
					+ '`BrConfig` container so scoped themes, motion settings, and token overrides '
					+ 'inherit seamlessly.',
			],
		},
	],
	options: [
		{
			name: 'theme',
			type: "OptionalStateData<'system' | 'light' | 'dark'>",
			defaultValue: "'system'",
			description: 'Sets `br:theme` on the `.br:config` host to control light/dark tokens.',
		},
		{
			name: 'animation',
			type: "OptionalStateData<'system' | 'on' | 'off'>",
			defaultValue: "'system'",
			description: 'Sets `br:animation` on the `.br:config` host to toggle `--br-config-duration-transition`.',
		},
		{
			name: 'density',
			type: "OptionalStateData<'auto' | 'compact' | 'comfortable'>",
			defaultValue: "'auto'",
			description: 'Sets `br:density` on the `.br:config` host to switch density-aware `--br-config-radius-*`, `--br-config-space-*`, and `--br-config-size-*` tokens (and component density styles).',
		},
		{
			name: 'direction',
			type: "OptionalStateData<'auto' | 'ltr' | 'rtl'>",
			defaultValue: "'auto'",
			description: 'Sets `br:direction` and resolved `dir` (`ltr` or `rtl`) on `.br:config`. When `auto`, infers direction from the active `locale` (`Locale.dir` or BCP 47 RTL detection).',
		},
		{
			name: 'background',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Paints `rgb(var(--br-config-color-background))` on `.br:config`; pass `false` for transparent embedding.',
		},
		{
			name: 'accent',
			type: 'OptionalStateData<BrConfigColor>',
			defaultValue: 'undefined',
			description: 'Seed CSS color (`#hex`, `rgb(...)`, `hsl(...)`) or `RgbColor` used to auto-generate WCAG-contrasted `--br-config-color-accent-*` and `--br-config-color-on-accent-*` tokens for both light and dark themes.',
		},
		{
			name: 'locale',
			type: 'OptionalStateData<LocaleInput>',
			defaultValue: 'enUS',
			description: 'Full or partial locale pack (e.g. `enUS`, `idID`, or custom overrides) scoped to all descendant components. Reactive `State` updates visible labels and `Intl` formatting live.',
		},
	],
	methods: [
		{
			name: 'currentLocale',
			signature: 'get currentLocale(): Locale',
			returns: 'Locale',
			description: 'Returns the effective resolved `Locale` for this config scope (inheriting from enclosing `BrConfig` scopes and falling back to `enUS`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'isCurrentThemeLight',
			signature: 'get isCurrentThemeLight(): boolean',
			returns: 'boolean',
			description: 'Returns whether the effective theme is light (`true` for `light`, `false` for `dark`, or evaluated against `prefers-color-scheme` when `system`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'isCurrentAnimationOn',
			signature: 'get isCurrentAnimationOn(): boolean',
			returns: 'boolean',
			description: 'Returns whether motion is effectively enabled (`true` for `on`, `false` for `off`, or evaluated against `prefers-reduced-motion` when `system`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'isCurrentDensityComfortable',
			signature: 'get isCurrentDensityComfortable(): boolean',
			returns: 'boolean',
			description: 'Returns whether comfortable density is active (`true` for `comfortable`, `false` for `compact`, or evaluated against `(pointer: coarse)` when `auto`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'currentDirection',
			signature: "get currentDirection(): 'ltr' | 'rtl'",
			returns: "'ltr' | 'rtl'",
			description: 'Returns the effective resolved writing direction (`ltr` or `rtl`), evaluating `locale` when `direction` is `auto`. Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'isCurrentDirectionRtl',
			signature: 'get isCurrentDirectionRtl(): boolean',
			returns: 'boolean',
			description: 'Returns `true` when `currentDirection` resolves to `rtl`. Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'transitionDuration',
			signature: 'transitionDuration(duration?: number): number',
			returns: 'number',
			description: 'Returns `duration` in milliseconds (default `200`) when `isCurrentAnimationOn` is `true`, or `0` when motion is off. Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
	],
	constants: [
		{
			name: 'BrConfig.Theme',
			entries: [
				{ key: 'System', value: "'system'" },
				{ key: 'Light', value: "'light'" },
				{ key: 'Dark', value: "'dark'" },
			],
		},
		{
			name: 'BrConfig.Animation',
			entries: [
				{ key: 'System', value: "'system'" },
				{ key: 'On', value: "'on'" },
				{ key: 'Off', value: "'off'" },
			],
		},
		{
			name: 'BrConfig.Density',
			entries: [
				{ key: 'Auto', value: "'auto'" },
				{ key: 'Compact', value: "'compact'" },
				{ key: 'Comfortable', value: "'comfortable'" },
			],
		},
		{
			name: 'BrConfig.Direction',
			entries: [
				{ key: 'Auto', value: "'auto'" },
				{ key: 'Ltr', value: "'ltr'" },
				{ key: 'Rtl', value: "'rtl'" },
			],
		},
		{
			name: 'BrConfig.CSSVars',
			entries: [
				{ key: 'AccentLight', value: "'--br-config-color-accent-light'" },
				{ key: 'OnAccentLight', value: "'--br-config-color-on-accent-light'" },
				{ key: 'AccentDark', value: "'--br-config-color-accent-dark'" },
				{ key: 'OnAccentDark', value: "'--br-config-color-on-accent-dark'" },
			],
		},
		{
			name: 'BrConfig.Tokens',
			description: 'Scoped `var(--br-config-*)` CSS custom property references grouped by category.',
			entries: [
				{ key: 'Colors', value: 'Background, Surface, SurfaceLayer, OnSurface, Accent, OnAccent, Error, OnError, BorderSurface, BorderElevated' },
				{ key: 'Durations', value: 'Transition' },
				{ key: 'FontFamilies', value: 'SansSerif, Monospace' },
				{ key: 'FontSizes', value: 'S, XS, XXS, M, XM, XXM, L, XL, XXL, D, XD, XXD' },
				{ key: 'Radii', value: 'None, XS, SM, MD, LG, Pill, Full' },
				{ key: 'Shadows', value: 'Shadow1 .. Shadow5' },
				{ key: 'Sizes', value: 'XS, SM, MD, LG, XL, IconSM, Target' },
				{ key: 'Spaces', value: 'XXS, XS, SM, MD, LG, XL, XXL, XXXL' },
				{ key: 'Transitions', value: 'Spring, SpringBounce, SpringInverse, SpringBounceInverse' },
			],
		},
	],
	related: ['theming', 'getting-started', 'default', 'element'],
	render: () => {
		const scopedTheme = new State<BrConfigTheme>(BrConfig.Theme.Dark)
		const scopedAnim = new State<BrConfigAnimation>(BrConfig.Animation.System)
		const scopedDir = new State<BrConfigDirection>(BrConfig.Direction.Auto)
		const scopedBg = new State(true)
		const scopedLocale = new State<Locale>(enUS)
		const accentSeed = new State<string | undefined>('#10b981')
		const pickerValue = new State('#10b981')

		const scopedStyle: StyleRecord = {
			'border-radius': '0.5rem',
			padding: '1rem',
			width: '100%',
		}

		const scopedPreview = new BrConfig({
			theme: scopedTheme,
			animation: scopedAnim,
			direction: scopedDir,
			background: scopedBg,
			accent: accentSeed,
			locale: scopedLocale,
			style: scopedStyle,
		}, [
			el('div', {
				style: {
					display: 'flex',
					'flex-direction': 'column',
					gap: '0.75rem',
				},
			}, [
				new BrHeading({ level: BrHeading.Level.H3 }, ['Nested BrConfig Scope']),
				new BrCard({}, [
					el('p', {
						style: { color: `rgb(${BrConfig.Tokens.Colors.OnSurface})` },
					}, [
						State.computed(() => (
							`theme=${scopedTheme.value} · animation=${scopedAnim.value} `
							+ `· accent=${accentSeed.value ?? 'default'}`
						)),
					]),
				]),
				el('div', {
					style: { display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' },
				}, [
					new BrButton({
						variant: [BrButton.Variant.Filled],
					}, ['Scoped Filled Button']),
					new BrButton({
						variant: [BrButton.Variant.Tonal, BrButton.Variant.Colored],
					}, ['Tonal Colored']),
				]),
			]),
		])

		const themeButtons = THEMES.map(item => (
			new BrButton({
				size: BrButton.Size.Small,
				variant: State.computed<_ButtonVariant[]>(() => (
					scopedTheme.value === item.value
						? [BrButton.Variant.Filled]
						: [BrButton.Variant.Outlined]
				)),
				events: { click: () => scopedTheme.set(item.value) },
			}, [item.label])
		))

		const animButtons = ANIMATIONS.map(item => (
			new BrButton({
				size: BrButton.Size.Small,
				variant: State.computed<_ButtonVariant[]>(() => (
					scopedAnim.value === item.value
						? [BrButton.Variant.Filled]
						: [BrButton.Variant.Outlined]
				)),
				events: { click: () => scopedAnim.set(item.value) },
			}, [item.label])
		))

		const dirButtons = DIRECTIONS.map(item => (
			new BrButton({
				size: BrButton.Size.Small,
				variant: State.computed<_ButtonVariant[]>(() => (
					scopedDir.value === item.value
						? [BrButton.Variant.Filled]
						: [BrButton.Variant.Outlined]
				)),
				events: { click: () => scopedDir.set(item.value) },
			}, [item.label])
		))

		const accentButtons = ACCENT_SWATCHES.map(item => (
			new BrButton({
				size: BrButton.Size.Small,
				variant: State.computed<_ButtonVariant[]>(() => (
					accentSeed.value === item.hex
						? [BrButton.Variant.Filled]
						: [BrButton.Variant.Outlined]
				)),
				events: {
					click: () => {
						accentSeed.set(item.hex)
						if (item.hex) {
							pickerValue.set(item.hex)
						}
					},
				},
			}, [item.label])
		))

		const customPickerBtn = new BrButton({
			size: BrButton.Size.Small,
			variant: [BrButton.Variant.Tonal, BrButton.Variant.Colored],
			events: {
				click: () => {
					pickerValue.set(accentSeed.value ?? '#01427f')
					const picker = new BrColorPicker({
						value: pickerValue,
						alpha: false,
						onChange: (value) => accentSeed.set(value),
					})
					void BrColorPicker.open(picker, { anchor: customPickerBtn })
				},
			},
		}, [new BrIcon(Palette), 'Custom Seed…'])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [scopedPreview],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`Scoped BrConfig: theme="${scopedTheme.value}" `
							+ `(light=${scopedPreview.isCurrentThemeLight}), `
							+ `animation="${scopedAnim.value}" `
							+ `(on=${scopedPreview.isCurrentAnimationOn}), `
							+ `direction="${scopedDir.value}" `
							+ `(dir=${scopedPreview.currentDirection}), `
							+ `accent=${accentSeed.value ?? 'default'}, background=${scopedBg.value}`
						)),
					]),
				],
				controls: [
					controlField('Scoped Theme', themeButtons),
					controlField('Scoped Animation', animButtons),
					controlField('Scoped Direction', dirButtons),
					controlField('Auto Accent Seed', [...accentButtons, customPickerBtn]),
					controlField('Canvas Background', [
						new BrSwitch({
							checked: scopedBg,
							ariaLabel: 'Paint BrConfig background',
						}),
					]),
				],
			}),
			sectionBlock('Localization (19 Built-in Locales)', [
				new BrElement('p', {}, [
					'Pass any built-in locale pack (`enUS`, `idID`, `esES`, `zhCN`, `jaJP`, `koKR`, `frFR`, `deDE`, '
						+ '`ptBR`, `msMY`, `viVN`, `thTH`, `zhTW`, `arSA`, `hiIN`, `itIT`, `ruRU`, `trTR`, `nlNL`) '
						+ 'or a partial override to `BrConfig({ locale })`. Wrap it in a `State` to switch languages live.',
				]),
				(() => {
					const localeOptions: { label: string, locale: Locale }[] = [
						{ label: 'English (en-US)', locale: enUS },
						{ label: 'Bahasa Indonesia (id-ID)', locale: idID },
						{ label: 'Español (es-ES)', locale: esES },
						{ label: '中文 简体 (zh-CN)', locale: zhCN },
						{ label: '中文 繁體 (zh-TW)', locale: zhTW },
						{ label: '日本語 (ja-JP)', locale: jaJP },
						{ label: '한국어 (ko-KR)', locale: koKR },
						{ label: 'Français (fr-FR)', locale: frFR },
						{ label: 'Deutsch (de-DE)', locale: deDE },
						{ label: 'Português - Brasil (pt-BR)', locale: ptBR },
						{ label: 'Bahasa Melayu (ms-MY)', locale: msMY },
						{ label: 'Tiếng Việt (vi-VN)', locale: viVN },
						{ label: 'ไทย (th-TH)', locale: thTH },
						{ label: 'العربية (ar-SA)', locale: arSA },
						{ label: 'हिन्दी (hi-IN)', locale: hiIN },
						{ label: 'Italiano (it-IT)', locale: itIT },
						{ label: 'Русский (ru-RU)', locale: ruRU },
						{ label: 'Türkçe (tr-TR)', locale: trTR },
						{ label: 'Nederlands (nl-NL)', locale: nlNL },
					]
					const byCode = new Map(localeOptions.map(o => [o.locale.code, o.locale]))
					return new BrComboBox({
						value: 'en-US',
						searchable: true,
						style: { 'max-width': '18rem' },
						onChange: (code) => {
							const next = code ? byCode.get(code) : undefined
							if (next) {
								scopedLocale.set(next)
							}
						},
					}, localeOptions.map(o => new BrComboBoxItem({ value: o.locale.code }, [o.label])))
				})(),
				new BrConfig({
					locale: scopedLocale,
					background: false,
					style: {
						display: 'flex',
						'flex-direction': 'column',
						gap: '0.75rem',
						'margin-top': '0.5rem',
					},
				}, [
					new BrDatePickerView({ showTodayButton: true, showClearButton: true }),
					new BrPagination({ totalItems: 42, pageSize: 10, showSummary: true }),
				]),
			]),
			sectionBlock('Why BrConfig?', [
				new BrElement('p', {}, [
					'Every Biru UI variable and base reset is scoped to `.br:config`, so multiple '
						+ 'independent islands or nested theme scopes coexist on one page without '
						+ 'touching `:root` or sibling UI frameworks.',
				]),
			]),
		])
	},
}
