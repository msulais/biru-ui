import type { DemoPage } from '../types'
import type {
	BrTabsActivation,
	BrTabsOrientation,
	BrTabsSize,
	BrTabsVariant,
} from '../../components/tabs/tabs'
import {
	Code,
	Home,
	Info,
	Notifications,
	Settings,
	ViewColumn,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrCard } from '../../components/card/card'
import { BrElement } from '../../components/element/element'
import { BrHeading } from '../../components/heading/heading'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrTab, BrTabPanel, BrTabs } from '../../components/tabs/tabs'
import { BrToolBar } from '../../components/toolbar/toolbar'
import { controlField, el, playground, sectionBlock } from '../helpers'

const ORIENTATIONS: { label: string, value: BrTabsOrientation }[] = [
	{ label: 'Horizontal', value: BrTabs.Orientation.Horizontal },
	{ label: 'Vertical', value: BrTabs.Orientation.Vertical },
]

const SIZES: { label: string, value: BrTabsSize }[] = [
	{ label: 'Small', value: BrTabs.Size.Small },
	{ label: 'Medium', value: BrTabs.Size.Medium },
	{ label: 'Large', value: BrTabs.Size.Large },
]

const VARIANTS: { label: string, value: BrTabsVariant }[] = [
	{ label: 'Transparent', value: BrTabs.Variant.Transparent },
	{ label: 'Subtle', value: BrTabs.Variant.Subtle },
	{ label: 'Segmented', value: BrTabs.Variant.Segmented },
	{ label: 'Folder', value: BrTabs.Variant.Folder },
]

const ACTIVATIONS: { label: string, value: BrTabsActivation }[] = [
	{ label: 'Automatic', value: BrTabs.Activation.Automatic },
	{ label: 'Manual', value: BrTabs.Activation.Manual },
]

/** Demo page definition for `BrTabs`, `BrTab`, and `BrTabPanel`. */
export const tabsPage: DemoPage = {
	id: 'tabs',
	category: 'Layout',
	title: 'Tabs',
	subtitle: 'BrTabs · BrTab · BrTabPanel',
	icon: ViewColumn,
	keywords: [
		'tabs',
		'tablist',
		'tab',
		'tabpanel',
		'pivot',
		'navigation',
		'keepMounted',
		'lazy',
		'BrTab',
		'BrTabPanel',
	],
	description: 'TabList navigation strip (BrTabs), accessible tab buttons '
		+ '(BrTab), and decoupled lazy/eager tab panels (BrTabPanel) with automatic ARIA wiring '
		+ 'and a sliding accent indicator.',
	api: {
		importFrom: './components/tabs/tabs',
		exports: [
			'BrTabs',
			'BrTab',
			'BrTabPanel',
			'type BrTabsOrientation',
			'type BrTabsSize',
			'type BrTabsVariant',
			'type BrTabsActivation',
			'type BrTabsSlot',
			'type BrTabsParts',
			'type BrTabsOptions',
			'type BrTabsDefaultOptions',
			'type BrTabSlot',
			'type BrTabParts',
			'type BrTabOptions',
			'type BrTabDefaultOptions',
			'type BrTabPanelChildren',
			'type BrTabPanelOptions',
			'type BrTabPanelDefaultOptions',
		],
		signatures: [
			'new BrTabs<T extends string = string>(options?: BrTabsOptions<T>, children?: OptionalComponentChildren)',
			'new BrTab<T extends string = string>(options?: BrTabOptions<T>, children?: OptionalComponentChildren)',
			'new BrTabPanel(options?: BrTabPanelOptions, children?: BrTabPanelChildren)',
			'new BrTabs.Default(defaults: BrTabsDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:tabs"> > <div role="tablist"> + <div role="tabpanel">',
		rootClass: 'br:tabs',
		stylesheet: 'src/components/tabs/tabs.scss',
	},
	example: [
		{
			title: 'Decoupled Tabs & Panels',
			code: [
				"import { BrElement } from './components/element/element'",
				"import { BrTab, BrTabPanel, BrTabs } from './components/tabs/tabs'",
				'',
				"const panelHome = new BrTabPanel({}, [new BrElement('p', {}, ['Home content'])])",
				"const panelAbout = new BrTabPanel({}, [new BrElement('p', {}, ['About content'])])",
				'',
				'const tabs = new BrTabs({}, [',
				"\tnew BrTab({ panel: panelHome }, ['Home']),",
				"\tnew BrTab({ panel: panelAbout }, ['About']),",
				'])',
				'',
				'document.body.append(tabs.element(), panelHome.element(), panelAbout.element())',
			].join('\n'),
		},
		{
			title: 'Reactive State, Icons, Badges & keepMounted',
			code: [
				"import { Home, Info, Settings } from './enums/icons.enum'",
				"import { State } from './utils/state'",
				"import { BrIcon } from './components/icon/icon'",
				"import { BrTab, BrTabPanel, BrTabs } from './components/tabs/tabs'",
				'',
				"const active = new State<'home' | 'alerts' | 'settings'>('home')",
				"const panelHome = new BrTabPanel({}, ['Added to DOM when Home is selected'])",
				'const panelAlerts = new BrTabPanel({ keepMounted: true }, () => [',
				"\t'Mounted on first visit and kept in DOM with hidden!',",
				'])',
				'',
				"const tabs = new BrTabs({ value: active, variant: BrTabs.Variant.Subtle }, [",
				"\tnew BrTab({ value: 'home', panel: panelHome, leading: new BrIcon(Home) }, ['Home']),",
				"\tnew BrTab({ value: 'alerts', panel: panelAlerts, leading: new BrIcon(Info), trailing: '3' }, ['Alerts']),",
				"\tnew BrTab({ value: 'settings', leading: new BrIcon(Settings), disabled: true }, ['Settings']),",
				'])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Decoupled Tabs & Automatic ARIA Wiring',
			paragraphs: [
				'`BrTabs` and `BrTabPanel` do not require a shared wrapper element. Pass a `BrTabPanel` '
					+ 'instance to `BrTab({ panel })` and mount `tabs.element()` inside a `BrToolBar`, '
					+ 'header, or sidebar while placing panels anywhere in the DOM.',
				'Regardless of whether `tabs.element()` or `panel.element()` is created first, `BrTab` '
					+ 'and `BrTabPanel` automatically link `id`, `aria-controls` (when mounted), '
					+ '`aria-labelledby`, and roving `tabindex`.',
			],
		},
		{
			title: 'DOM-on-Select Mounting & keepMounted',
			paragraphs: [
				'Each `BrTabPanel` is comment-anchored (`DocumentFragment`), so inactive panels are '
					+ 'not added to the DOM until selected. By default (`keepMounted: false`), switching '
					+ 'away unmounts the `<div role="tabpanel">` and runs `.remove()` on its children.',
				'Set `keepMounted: true` to keep previously activated panels in the DOM with the '
					+ '`hidden` attribute (preserving form state and scroll position without mounting '
					+ 'unvisited tabs upfront). Both static `[...]` and lazy `() => [...]` factories are supported.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'value',
			type: 'NoInfer<T> | State<T> | State<T | undefined>',
			description: 'Controlled or two-way reactive `State` holding the selected tab `value`.',
		},
		{
			name: 'orientation',
			type: 'OptionalStateData<BrTabsOrientation>',
			defaultValue: "'horizontal'",
			description: 'Tablist axis (`horizontal` or `vertical`) synchronized to `aria-orientation`.',
		},
		{
			name: 'size',
			type: 'OptionalStateData<BrTabsSize>',
			defaultValue: "'medium'",
			description: 'Visual density preset (`small`, `medium`, or `large`).',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<BrTabsVariant>',
			defaultValue: "'transparent'",
			description: 'Hover surface style: `transparent` or `subtle`.',
		},
		{
			name: 'activation',
			type: 'OptionalStateData<BrTabsActivation>',
			defaultValue: "'automatic'",
			description: 'Keyboard mode: `automatic` selects on arrow keys; `manual` requires `Enter` or `Space`.',
		},
		{
			name: 'leading',
			type: 'BrTabsSlot',
			description: 'Optional leading child, child list, or `State` rendered before the tablist.',
		},
		{
			name: 'trailing',
			type: 'BrTabsSlot',
			description: 'Optional trailing child, child list, or `State` pushed to the end of the bar.',
		},
		{
			name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'Accessible naming and description attributes forwarded to `[role="tablist"]`.',
		},
		{
			name: 'onChange',
			type: '(value: T | undefined, tab: BrTab<T> | undefined) => unknown',
			description: 'Callback invoked when user interaction or `.select()` / `.value` changes the active tab.',
		},
		{
			name: 'parts',
			type: 'BrTabsParts',
			description: 'Optional element overrides for `leading`, `list`, `indicator`, and `trailing`.',
		},
	],
	optionGroups: [
		{
			id: 'tab-options',
			title: 'BrTabOptions<T>',
			inherits: "BrElementOptions<'button'>",
			options: [
				{
					name: 'value',
					type: 'StateData<T>',
					description: 'Identifier matched against `BrTabsOptions.value` and passed to `onChange`.',
				},
				{
					name: 'panel',
					type: 'OptionalStateData<BrTabPanel>',
					description: 'Optional `BrTabPanel` controlled and ARIA-linked by this tab.',
				},
				{
					name: 'selected',
					type: 'OptionalStateData<boolean>',
					description: 'Initial or two-way `State<boolean>` selection flag.',
				},
				{
					name: 'disabled',
					type: 'OptionalStateData<boolean>',
					defaultValue: 'false',
					description: 'Disables pointer and keyboard selection (`disabled` + `aria-disabled="true"`).',
				},
				{
					name: 'leading / trailing',
					type: 'BrTabSlot',
					description: 'Optional icon, count, or badge slots inside the tab button.',
				},
				{
					name: 'onSelect',
					type: '(ev?: Event) => unknown',
					description: 'Callback invoked when this tab is selected.',
				},
				{
					name: 'parts',
					type: 'BrTabParts',
					description: 'Optional `BrElementOptions<\'span\'>` overrides for `leading`, `content`, and `trailing`.',
				},
			],
		},
		{
			id: 'panel-options',
			title: 'BrTabPanelOptions',
			inherits: "BrElementOptions<'div'>",
			options: [
				{
					name: 'keepMounted',
					type: 'OptionalStateData<boolean>',
					defaultValue: 'false',
					description: 'Keeps previously activated panels in the DOM with `hidden` when deselected (`false` unmounts on leave).',
				},
				{
					name: 'active',
					type: 'OptionalStateData<boolean>',
					defaultValue: 'false',
					description: 'Standalone active state when used outside `BrTabs`.',
				},
				{
					name: 'label',
					type: 'string',
					defaultValue: "'br:tab-panel'",
					description: 'Optional boundary comment marker label used for the panel `DocumentFragment`.',
				},
				{
					name: 'ariaLabel / ariaLabelledBy / ariaDescribedBy',
					type: 'OptionalStateData<string>',
					description: 'Accessible panel attributes (`aria-labelledby` defaults to the linked `BrTab` ID).',
				},
			],
		},
	],
	methods: [
		{
			name: 'select',
			signature: 'select(target: BrTab<T> | T, ev?: Event): boolean',
			returns: 'boolean',
			description: 'Selects the given `BrTab` or matching enabled `value`, returning `true` on match.',
		},
		{
			name: 'value',
			signature: 'get / set value(): T | undefined',
			returns: 'T | undefined',
			description: 'Reads or updates the active tab `value`.',
		},
		{
			name: 'selectedTab',
			signature: 'get selectedTab(): BrTab<T> | undefined',
			returns: 'BrTab<T> | undefined',
			description: 'Returns the currently active `BrTab` instance.',
		},
		{
			name: 'tabs',
			signature: 'get tabs(): readonly BrTab<T>[]',
			returns: 'readonly BrTab<T>[]',
			description: 'Returns the ordered list of `BrTab` children currently in the tablist.',
		},
	],
	constants: [
		{
			name: 'BrTabs.Orientation & Activation',
			entries: [
				{ key: 'Orientation.Horizontal', value: "'horizontal'" },
				{ key: 'Orientation.Vertical', value: "'vertical'" },
				{ key: 'Activation.Automatic', value: "'automatic'" },
				{ key: 'Activation.Manual', value: "'manual'" },
			],
		},
		{
			name: 'BrTabs.Size & Variant',
			entries: [
				{ key: 'Size.Small', value: "'small'" },
				{ key: 'Size.Medium', value: "'medium'" },
				{ key: 'Size.Large', value: "'large'" },
				{ key: 'Variant.Transparent', value: "'transparent'" },
				{ key: 'Variant.Subtle', value: "'subtle'" },
			],
		},
	],
	accessibility: {
		summary: 'Implements WAI-ARIA Tabs (`role="tablist"`, `role="tab"`, `role="tabpanel"`) with roving `tabindex` and automatic `aria-controls` / `aria-labelledby` wiring.',
		aria: [
			{ attr: 'role="tablist" / aria-orientation', description: 'Applied to `[br:list]` and kept in sync with `orientation`.' },
			{ attr: 'role="tab" / aria-selected / aria-controls', description: 'Applied to each `BrTab` `<button>`; `aria-controls` is set while its `BrTabPanel` is mounted in the DOM.' },
			{ attr: 'role="tabpanel" / aria-labelledby / hidden', description: 'Applied to each mounted `BrTabPanel` `<div>`; unmounted panels are omitted from DOM (`hidden` applies when `keepMounted: true`).' },
		],
		keyboard: [
			{ keys: ['ArrowRight', 'ArrowDown'], description: 'Moves focus (and selects in `automatic` mode) to the next enabled tab.' },
			{ keys: ['ArrowLeft', 'ArrowUp'], description: 'Moves focus (and selects in `automatic` mode) to the previous enabled tab.' },
			{ keys: ['Home', 'End'], description: 'Moves focus to the first or last enabled tab.' },
			{ keys: ['Enter', 'Space'], context: 'Manual activation', description: 'Activates the currently focused tab.' },
		],
	},
	related: ['toolbar', 'button', 'router'],
	render: () => {
		const activeTab = new State<'overview' | 'code' | 'alerts' | 'settings'>('overview')
		const orientation = new State<BrTabsOrientation>(BrTabs.Orientation.Horizontal)
		const size = new State<BrTabsSize>(BrTabs.Size.Medium)
		const variant = new State<BrTabsVariant>(BrTabs.Variant.Transparent)
		const activation = new State<BrTabsActivation>(BrTabs.Activation.Automatic)
		const showIcons = new State(true)

		const orientationRadios = ORIENTATIONS.map(item => {
			const checked = new State(item.value === BrTabs.Orientation.Horizontal)
			checked.subscribe(on => on && orientation.set(item.value))
			return new BrRadioButton({ name: 'demo-tabs-orientation', value: item.value, checked }, [item.label])
		})
		const sizeRadios = SIZES.map(item => {
			const checked = new State(item.value === BrTabs.Size.Medium)
			checked.subscribe(on => on && size.set(item.value))
			return new BrRadioButton({ name: 'demo-tabs-size', value: item.value, checked }, [item.label])
		})
		const variantRadios = VARIANTS.map(item => {
			const checked = new State(item.value === BrTabs.Variant.Transparent)
			checked.subscribe(on => on && variant.set(item.value))
			return new BrRadioButton({ name: 'demo-tabs-variant', value: item.value, checked }, [item.label])
		})
		const activationRadios = ACTIVATIONS.map(item => {
			const checked = new State(item.value === BrTabs.Activation.Automatic)
			checked.subscribe(on => on && activation.set(item.value))
			return new BrRadioButton({ name: 'demo-tabs-activation', value: item.value, checked }, [item.label])
		})

		const panelOverview = new BrTabPanel({}, [
			new BrCard({ style: { padding: '1rem', width: '100%' } }, [
				new BrHeading({ level: BrHeading.Level.H5 }, ['Overview Panel']),
				new BrElement('p', {}, [
					'Only the selected BrTabPanel is mounted in the DOM by default.',
				]),
			]),
		])
		const panelCode = new BrTabPanel({}, [
			new BrCard({ style: { padding: '1rem', width: '100%' } }, [
				new BrHeading({ level: BrHeading.Level.H5 }, ['Source Panel']),
				new BrElement('p', {}, [
					'Supports leading icons, trailing counts, and sliding accent indicator.',
				]),
			]),
		])
		const panelAlerts = new BrTabPanel({}, [
			new BrCard({ style: { padding: '1rem', width: '100%' } }, [
				new BrHeading({ level: BrHeading.Level.H5 }, ['Alerts Panel']),
				new BrElement('p', {}, [
					'You have 3 unread notifications.',
				]),
			]),
		])

		const demoTabs = new BrTabs({
			value: activeTab,
			orientation,
			size,
			variant,
			activation,
			ariaLabel: 'Interactive tabs',
		}, [
			new BrTab({
				value: 'overview',
				panel: panelOverview,
				leading: State.computed(() => (showIcons.value ? new BrIcon(Home) : undefined)),
			}, ['Overview']),
			new BrTab({
				value: 'code',
				panel: panelCode,
				leading: State.computed(() => (showIcons.value ? new BrIcon(Code) : undefined)),
			}, ['Code']),
			new BrTab({
				value: 'alerts',
				panel: panelAlerts,
				leading: State.computed(() => (showIcons.value ? new BrIcon(Notifications) : undefined)),
				trailing: '3',
			}, ['Alerts']),
			new BrTab({
				value: 'settings',
				leading: State.computed(() => (showIcons.value ? new BrIcon(Settings) : undefined)),
				disabled: true,
			}, ['Disabled']),
		])

		const previewContainer = new BrElement('div', {
			style: {
				display: 'flex',
				'flex-direction': State.computed<string>(() => (
					orientation.value === BrTabs.Orientation.Vertical ? 'row' : 'column'
				)),
				gap: '1rem',
				width: '100%',
			},
		}, [
			demoTabs,
			new BrElement('div', { style: { flex: '1 1 auto' } }, [
				panelOverview,
				panelCode,
				panelAlerts,
			]),
		])

		// Lazy + keepMounted comparison demo
		const lazyKeepMounts = new State(0)
		const lazyDropMounts = new State(0)
		const lazyDropRemoves = new State(0)

		const lazyPanelEager = new BrTabPanel({}, [
			new BrElement('p', {}, ['Initial tab. Switch to Default or Keep Mounted to observe DOM mounting.']),
		])
		const lazyPanelDrop = new BrTabPanel({}, () => [
			new BrElement('p', {
				onCreate: () => lazyDropMounts.set(n => n + 1),
				onRemove: () => lazyDropRemoves.set(n => n + 1),
			}, ['Default (keepMounted: false): mounted on select and removed on leave.']),
		])
		const lazyPanelKeep = new BrTabPanel({ keepMounted: true }, () => [
			new BrElement('p', {
				onCreate: () => lazyKeepMounts.set(n => n + 1),
			}, ['keepMounted: true: mounted on first visit and kept in DOM with hidden.']),
		])

		const lazyTabs = new BrTabs({ variant: BrTabs.Variant.Subtle }, [
			new BrTab({ value: 'intro', panel: lazyPanelEager }, ['Intro']),
			new BrTab({ value: 'drop', panel: lazyPanelDrop }, ['Default (unmount)']),
			new BrTab({ value: 'keep', panel: lazyPanelKeep }, ['keepMounted: true']),
		])

		const lazyDemo = el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
			lazyTabs,
			new BrCard({ style: { padding: '1rem', width: '100%' } }, [
				lazyPanelEager,
				lazyPanelKeep,
				lazyPanelDrop,
			]),
			new BrElement('p', {}, [
				State.computed(() => (
					`keepMounted mounts=${lazyKeepMounts.value} • `
					+ `unmount-on-leave mounts=${lazyDropMounts.value}, removes=${lazyDropRemoves.value}`
				)),
			]),
		])

		// Decoupled BrToolBar + BrTabPanel demo
		const toolbarPanelA = new BrTabPanel({}, [
			new BrElement('p', {}, ['Summary view controlled by tabs inside a separate BrToolBar.']),
		])
		const toolbarPanelB = new BrTabPanel({}, [
			new BrElement('p', {}, ['Details view controlled by tabs inside a separate BrToolBar.']),
		])
		const decoupledDemo = el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
			new BrToolBar({
				ariaLabel: 'Header with embedded tabs',
				leading: new BrTabs({ ariaLabel: 'Header tabs' }, [
					new BrTab({ value: 'summary', panel: toolbarPanelA, leading: new BrIcon(Info) }, ['Summary']),
					new BrTab({ value: 'details', panel: toolbarPanelB }, ['Details']),
				]),
				trailing: new BrButton({ size: BrButton.Size.Small, variant: [BrButton.Variant.Tonal] }, ['Export']),
			}),
			new BrCard({ style: { padding: '1rem', width: '100%' } }, [
				toolbarPanelA,
				toolbarPanelB,
			]),
		])

		const scopedTabs = new BrTabs.Default({
			size: BrTabs.Size.Small,
			variant: BrTabs.Variant.Subtle,
		}, {}, [
			new BrTabs({ ariaLabel: 'Scoped defaults tabs' }, [
				new BrTab({ value: 'one' }, ['First']),
				new BrTab({ value: 'two' }, ['Second']),
				new BrTab({ value: 'three' }, ['Third']),
			]),
		])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [previewContainer],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`value=${activeTab.value} • orientation=${orientation.value} • `
							+ `size=${size.value} • variant=${variant.value} • activation=${activation.value}`
						)),
					]),
				],
				controls: [
					controlField('Orientation', orientationRadios),
					controlField('Size', sizeRadios),
					controlField('Variant', variantRadios),
					controlField('Activation', activationRadios),
					controlField('Icons', [
						new BrSwitch({ name: 'demo-tabs-icons', checked: showIcons }, ['Show leading icons']),
					]),
				],
			}),
			sectionBlock(
				'Lazy Panels & keepMounted',
				[lazyDemo],
				'Factory children () => [...] defer instantiation until first activation; keepMounted: false unmounts children when hidden.'
			),
			sectionBlock(
				'Decoupled Layout Inside BrToolBar',
				[decoupledDemo],
				'BrTabs can sit inside a toolbar or header while its linked BrTabPanels live in a separate card or layout region.'
			),
			sectionBlock(
				'Scoped Defaults (BrTabs.Default)',
				[scopedTabs],
				'Descendant BrTabs inherit orientation, size, variant, activation, and style from BrTabs.Default.'
			),
		])
	},
}
