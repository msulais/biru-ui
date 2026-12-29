import type { DemoPage } from '../types'
import type { StyleRecord } from '../../components/component/component'
import type {
	BrConfigAnimation,
	BrConfigDensity,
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

const DENSITIES: { label: string, value: BrConfigDensity }[] = [
	{ label: 'Auto', value: BrConfig.Density.Auto },
	{ label: 'Compact', value: BrConfig.Density.Compact },
	{ label: 'Comfortable', value: BrConfig.Density.Comfortable },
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
			'type BrConfigResolvedTheme',
			'type BrConfigResolvedAnimation',
			'type BrConfigResolvedDensity',
			'type BrConfigSnapshot',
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
		{
			title: 'Change Listeners & Descendant Context (BrConfig.current)',
			code: [
				"import { BrConfig, BrElement, State } from './index'",
				'',
				'const theme = new State(BrConfig.Theme.System)',
				'const density = new State(BrConfig.Density.Auto)',
				'',
				'const child = new BrElement(\'p\', {',
				'\tonCreate: () => {',
				'\t\tconst cfg = BrConfig.current()',
				'\t\tconst unsub = cfg?.onDensityChange((next) => {',
				"\t\t\tconsole.log('Effective density:', next)",
				'\t\t}, true)',
				'\t\tchild.onRemove(() => unsub?.())',
				'\t},',
				"}, ['Descendant synced with nearest BrConfig'])",
				'',
				'const root = new BrConfig({',
				'\ttheme,',
				'\tdensity,',
				"\tonThemeChange: (next) => console.log('Effective theme:', next),",
				"\tonChange: (snapshot) => console.log('Config snapshot:', snapshot),",
				'}, [child])',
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
			description: 'Sets `br:density` on the `.br:config` host to switch density-aware `--br-config-font-size-caption`, `--br-config-font-size-control`, `--br-config-radius-*`, and `--br-config-space-*` tokens (and component density styles).',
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
		{
			name: 'onThemeChange',
			type: "(theme: 'light' | 'dark') => unknown",
			description: 'Invoked when the effective resolved theme changes, including `prefers-color-scheme` changes in `system` mode.',
		},
		{
			name: 'onAnimationChange',
			type: "(animation: 'on' | 'off') => unknown",
			description: 'Invoked when the effective resolved motion mode changes, including `prefers-reduced-motion` changes in `system` mode.',
		},
		{
			name: 'onDensityChange',
			type: "(density: 'compact' | 'comfortable') => unknown",
			description: 'Invoked when the effective resolved density changes, including `(pointer: coarse)` changes in `auto` mode.',
		},
		{
			name: 'onDirectionChange',
			type: "(direction: 'ltr' | 'rtl') => unknown",
			description: 'Invoked when the effective resolved writing direction changes.',
		},
		{
			name: 'onBackgroundChange',
			type: '(background: boolean) => unknown',
			description: 'Invoked when the effective painted-background flag changes.',
		},
		{
			name: 'onAccentChange',
			type: '(accent: RgbColor | undefined) => unknown',
			description: 'Invoked when the effective resolved accent RGB color changes.',
		},
		{
			name: 'onLocaleChange',
			type: '(locale: Locale) => unknown',
			description: 'Invoked when the effective resolved `Locale` changes.',
		},
		{
			name: 'onChange',
			type: '(snapshot: BrConfigSnapshot) => unknown',
			description: 'Invoked when any effective resolved `BrConfig` value changes (coalesced under `State.batch()`).',
		},
	],
	methods: [
		{
			name: 'BrConfig.current',
			signature: 'static current(hint?: Node | EventTarget | null): BrConfig | undefined',
			returns: 'BrConfig | undefined',
			description: 'Resolves the active enclosing `BrConfig` from the render stack (`onCreate`, `ref`, `effect`, surviving `withoutDefaults()`), from a DOM node/event target `hint`, or from the sole connected root `BrConfig`.',
		},
		{
			name: 'currentTheme',
			signature: "get currentTheme(): 'light' | 'dark'",
			returns: "'light' | 'dark'",
			description: 'Returns the effective resolved theme (`light` or `dark`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'currentAnimation',
			signature: "get currentAnimation(): 'on' | 'off'",
			returns: "'on' | 'off'",
			description: 'Returns the effective resolved motion mode (`on` or `off`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'currentDensity',
			signature: "get currentDensity(): 'compact' | 'comfortable'",
			returns: "'compact' | 'comfortable'",
			description: 'Returns the effective resolved UI density (`compact` or `comfortable`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'currentBackground',
			signature: 'get currentBackground(): boolean',
			returns: 'boolean',
			description: 'Returns the effective painted-background flag (`true` by default). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'currentAccent',
			signature: 'get currentAccent(): RgbColor | undefined',
			returns: 'RgbColor | undefined',
			description: 'Returns the effective resolved accent seed color (`RgbColor | undefined`). Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
		{
			name: 'snapshot',
			signature: 'get snapshot(): BrConfigSnapshot',
			returns: 'BrConfigSnapshot',
			description: 'Returns a snapshot of all effective resolved `BrConfig` values. Auto-tracks inside `State.computed()` and `State.effect()`.',
		},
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
		{
			name: 'onThemeChange / onAnimationChange / onDensityChange / onDirectionChange / onBackgroundChange / onAccentChange / onLocaleChange / onChange',
			signature: 'on<Prop>Change(fn, immediate?: boolean): () => void',
			returns: '() => void',
			description: 'Subscribes to effective resolved config changes and returns an unsubscribe function. Pass `immediate = true` to invoke `fn` right away.',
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
				{ key: 'Colors', value: 'Background, Surface, SurfaceLayer, OnSurface, Accent, OnAccent, Error, OnError, Border, BorderSurface, BorderElevated' },
				{ key: 'Durations', value: 'Transition' },
				{ key: 'FontFamilies', value: 'SansSerif, Monospace' },
				{ key: 'FontSizes', value: 'S, XS, XXS, M, XM, XXM, L, XL, XXL, D, XD, XXD, Caption, Control' },
				{ key: 'Radii', value: 'None, XS, S, M, L, Pill, Full' },
				{ key: 'Shadows', value: 'Shadow1 .. Shadow5' },
				{ key: 'Spaces', value: 'XXS, XS, S, M, L, XL, XXL, XXXL, XXXXL, XXXXXL' },
				{ key: 'Transitions', value: 'Spring, SpringBounce, SpringInverse, SpringBounceInverse' },
			],
		},
	],
	related: ['theming', 'getting-started', 'default', 'element'],
	render: () => {
		const scopedTheme = new State<BrConfigTheme>(BrConfig.Theme.Dark)
		const scopedAnim = new State<BrConfigAnimation>(BrConfig.Animation.System)
		const scopedDensity = new State<BrConfigDensity>(BrConfig.Density.Auto)
		const scopedDir = new State<BrConfigDirection>(BrConfig.Direction.Auto)
		const scopedBg = new State(true)
		const scopedLocale = new State<Locale>(enUS)
		const accentSeed = new State<string | undefined>('#10b981')
		const pickerValue = new State('#10b981')
		const lastListenerEvent = new State('No change events yet — toggle any control below.')
		const descendantSummary = new State('Waiting for BrConfig.current()…')

		const scopedStyle: StyleRecord = {
			'border-radius': '0.5rem',
			padding: '1rem',
			width: '100%',
		}

		let descendantUnsub: (() => void) | undefined
		const descendantObserver = new BrElement('p', {
			style: {
				color: `rgba(${BrConfig.Tokens.Colors.OnSurface}, 0.72)`,
				'font-size': BrConfig.Tokens.FontSizes.XS,
			},
			onCreate: () => {
				const cfg = BrConfig.current()
				descendantUnsub = cfg?.onChange((snap) => {
					descendantSummary.set(
						`BrConfig.current() -> theme=${snap.theme} · density=${snap.density} `
						+ `· animation=${snap.animation} · dir=${snap.direction}`
					)
				}, true)
			},
			onRemove: () => {
				descendantUnsub?.()
				descendantUnsub = undefined
			},
		}, [descendantSummary])

		const scopedPreview = new BrConfig({
			theme: scopedTheme,
			animation: scopedAnim,
			density: scopedDensity,
			direction: scopedDir,
			background: scopedBg,
			accent: accentSeed,
			locale: scopedLocale,
			style: scopedStyle,
			onThemeChange: (v) => lastListenerEvent.set(`onThemeChange -> "${v}"`),
			onAnimationChange: (v) => lastListenerEvent.set(`onAnimationChange -> "${v}"`),
			onDensityChange: (v) => lastListenerEvent.set(`onDensityChange -> "${v}"`),
			onDirectionChange: (v) => lastListenerEvent.set(`onDirectionChange -> "${v}"`),
			onBackgroundChange: (v) => lastListenerEvent.set(`onBackgroundChange -> ${v}`),
			onAccentChange: (rgb) => lastListenerEvent.set(
				rgb
					? `onAccentChange -> rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`
					: 'onAccentChange -> default'
			),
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
							`theme=${scopedTheme.value} · density=${scopedDensity.value} `
							+ `· animation=${scopedAnim.value} · accent=${accentSeed.value ?? 'default'}`
						)),
					]),
					descendantObserver,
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

		const densityButtons = DENSITIES.map(item => (
			new BrButton({
				size: BrButton.Size.Small,
				variant: State.computed<_ButtonVariant[]>(() => (
					scopedDensity.value === item.value
						? [BrButton.Variant.Filled]
						: [BrButton.Variant.Outlined]
				)),
				events: { click: () => scopedDensity.set(item.value) },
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

		const customPicker = new BrColorPicker({
			value: pickerValue,
			alpha: false,
			onChange: (value) => accentSeed.set(value),
		})

		const customPickerBtn = new BrButton({
			size: BrButton.Size.Small,
			variant: [BrButton.Variant.Tonal, BrButton.Variant.Colored],
			events: {
				click: () => {
					pickerValue.set(accentSeed.value ?? '#01427f')
					void customPicker.open({ anchor: customPickerBtn })
				},
			},
		}, [new BrIcon(Palette), 'Custom Seed…'])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			customPicker,
			playground({
				preview: [scopedPreview],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`Scoped BrConfig: theme="${scopedTheme.value}" `
							+ `(${scopedPreview.currentTheme}), `
							+ `density="${scopedDensity.value}" `
							+ `(${scopedPreview.currentDensity}), `
							+ `animation="${scopedAnim.value}" `
							+ `(${scopedPreview.currentAnimation}), `
							+ `direction="${scopedDir.value}" `
							+ `(${scopedPreview.currentDirection}), `
							+ `accent=${accentSeed.value ?? 'default'}, background=${scopedBg.value}`
						)),
					]),
					new BrElement('p', {}, [lastListenerEvent]),
				],
				controls: [
					controlField('Scoped Theme', themeButtons),
					controlField('Scoped Density', densityButtons),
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
