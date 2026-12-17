import type { DemoPage } from '../types'
import type {
	BrNavigationRailLayout,
	BrNavigationRailMode,
	BrNavigationRailSide,
	BrNavigationRailSize,
} from '../../components/navigation-rail/navigation-rail'
import {
	Folder,
	Home,
	Inbox,
	LeftPanelOpen,
	Menu,
	Settings,
	Star,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import {
	BrNavigationRail,
	BrNavigationRailItem,
} from '../../components/navigation-rail/navigation-rail'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { codeTag, controlField, el, playground } from '../helpers'

const LAYOUTS: { label: string, value: BrNavigationRailLayout }[] = [
	{ label: 'Push', value: BrNavigationRail.Layout.Push },
	{ label: 'Overlay', value: BrNavigationRail.Layout.Overlay },
]

const SIDES: { label: string, value: BrNavigationRailSide }[] = [
	{ label: 'Left', value: BrNavigationRail.Side.Left },
	{ label: 'Right', value: BrNavigationRail.Side.Right },
]

const SIZES: { label: string, value: BrNavigationRailSize }[] = [
	{ label: 'Medium', value: BrNavigationRail.Size.Medium },
	{ label: 'Small', value: BrNavigationRail.Size.Small },
]

/** Demo page definition for `BrNavigationRail` and `BrNavigationRailItem`. */
export const navigationRailPage: DemoPage = {
	id: 'navigation-rail',
	category: 'Layout',
	title: 'Navigation Rail',
	subtitle: 'BrNavigationRail',
	icon: LeftPanelOpen,
	keywords: ['navigation', 'rail', 'sidebar', 'drawer', 'tree', 'menu', 'm3'],
	description: 'Material Design 3 inspired navigation rail with a circle indicator in '
		+ 'collapsed mode, full-row pill indicator when expanded, automatic modal drawer '
		+ 'on narrow screens, two-level tree navigation, and external toggle button support.',
	api: {
		importFrom: './components/navigation-rail/navigation-rail',
		exports: [
			'BrNavigationRail',
			'BrNavigationRailItem',
			'type BrNavigationRailOptions',
			'type BrNavigationRailItemOptions',
			'type BrNavigationRailMode',
			'type BrNavigationRailLayout',
			'type BrNavigationRailSide',
			'type BrNavigationRailSize',
		],
		signatures: [
			'new BrNavigationRail(options?: BrNavigationRailOptions<T>, children?: OptionalComponentChildren)',
			'new BrNavigationRailItem(options: BrNavigationRailItemOptions<T>, children?: OptionalComponentChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:navigation-rail" br:mode="..."> > <dialog br:panel>',
		rootClass: 'br:navigation-rail',
		stylesheet: 'src/components/navigation-rail/navigation-rail.scss',
	},
	example: [
		"import { Folder, Home, Inbox, Menu } from './enums/icons.enum'",
		"import { BrButton } from './components/button/button'",
		"import { BrIcon } from './components/icon/icon'",
		"import { BrNavigationRail, BrNavigationRailItem } from './components/navigation-rail/navigation-rail'",
		"import { State } from './utils/state'",
		'',
		"const mode = new State<'collapsed' | 'expanded'>('collapsed')",
		"const active = new State<string | undefined>('inbox')",
		'',
		'const rail = new BrNavigationRail({',
		'\tmode,',
		'\tvalue: active,',
		'\thideLabel: false,',
		"\tmodalBreakpoint: '37.5rem',",
		'}, [',
		"\tnew BrNavigationRailItem({ value: 'home', icon: Home, label: 'Home' }),",
		"\tnew BrNavigationRailItem({ value: 'inbox', icon: Inbox, label: 'Inbox', badge: 3 }),",
		"\tnew BrNavigationRailItem({ label: 'Projects', icon: Folder }, [",
		"\t\tnew BrNavigationRailItem({ value: 'alpha', label: 'Alpha' }),",
		"\t\tnew BrNavigationRailItem({ value: 'beta', label: 'Beta' }),",
		'\t]),',
		'])',
		'',
		'const toggleBtn = new BrButton({',
		'\tvariant: [BrButton.Variant.Icon],',
		'\tevents: { click: () => rail.toggle() },',
		'}, [new BrIcon(Menu)])',
		'rail.bindTrigger(toggleBtn)',
	].join('\n'),
	options: [
		{
			name: 'mode',
			type: "OptionalStateData<'collapsed' | 'expanded'>",
			defaultValue: "'collapsed'",
			description: 'Two-way wide-screen expansion mode.',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way open state when rendered as a modal drawer below modalBreakpoint.',
		},
		{
			name: 'value',
			type: 'T | State<T | undefined>',
			description: 'Two-way selected item value; optional when using router integration.',
		},
		{
			name: 'layout',
			type: "OptionalStateData<'push' | 'overlay'>",
			defaultValue: "'push'",
			description: 'Whether expanded mode pushes content or overlays it.',
		},
		{
			name: 'hideLabel',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Hides item labels in collapsed mode and enables hover/focus tooltips.',
		},
		{
			name: 'hideHeaderBorder',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Hides the bottom border below the optional header slot.',
		},
		{
			name: 'hideFooterBorder',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Hides the top border above the optional footer slot.',
		},
		{
			name: 'modalBreakpoint',
			type: 'OptionalStateData<string | false>',
			defaultValue: "'37.5rem'",
			description: 'Max-width breakpoint for automatic modal drawer mode (false disables it).',
		},
		{
			name: 'side',
			type: "OptionalStateData<'left' | 'right'>",
			defaultValue: "'left'",
			description: 'Edge placement of the rail and modal drawer.',
		},
		{
			name: 'size',
			type: "OptionalStateData<'small' | 'medium'>",
			defaultValue: "'medium'",
			description: 'Item height, circle indicator, icon, and padding size preset.',
		},
		{
			name: 'header / footer',
			type: 'OptionalComponentChildren',
			description: 'Optional top and bottom slot children inside the rail panel.',
		},
	],
	methods: [
		{
			name: 'toggle',
			signature: 'rail.toggle()',
			returns: 'boolean',
			description: 'Switches collapsed/expanded on wide screens or opens/closes modal on narrow screens.',
		},
		{
			name: 'expand / collapse',
			signature: 'rail.expand() / rail.collapse()',
			returns: 'void',
			description: 'Expands or collapses the rail (or opens/closes the modal drawer).',
		},
		{
			name: 'show / close',
			signature: 'rail.show() / rail.close()',
			returns: 'void',
			description: 'Opens or closes the modal drawer directly.',
		},
		{
			name: 'bindTrigger',
			signature: 'rail.bindTrigger(target)',
			returns: '() => void',
			description: 'Syncs aria-controls and aria-expanded on any external trigger button.',
		},
	],
	accessibility: {
		aria: [
			{ attr: '<nav aria-label>', description: 'Navigation landmark wrapping rail items.' },
			{ attr: 'aria-current="page"', description: 'Applied to the active destination item.' },
			{ attr: 'aria-expanded / aria-haspopup', description: 'Synced on parent items and bound triggers.' },
		],
		keyboard: [
			{ keys: ['ArrowUp', 'ArrowDown'], description: 'Moves focus between visible rail items.' },
			{ keys: ['Home', 'End'], description: 'Jumps to the first or last visible item.' },
			{ keys: ['ArrowRight', 'ArrowLeft'], description: 'Expands/collapses groups or opens collapsed flyouts.' },
			{ keys: ['Escape'], description: 'Closes an open flyout menu or modal drawer.' },
		],
	},
	related: ['drawer', 'menu', 'tabs', 'tooltip'],
	render: () => {
		const mode = new State<BrNavigationRailMode>(BrNavigationRail.Mode.Collapsed)
		const layout = new State<BrNavigationRailLayout>(BrNavigationRail.Layout.Push)
		const side = new State<BrNavigationRailSide>(BrNavigationRail.Side.Left)
		const size = new State<BrNavigationRailSize>(BrNavigationRail.Size.Medium)
		const hideLabel = new State(false)
		const hideHeaderBorder = new State(false)
		const hideFooterBorder = new State(false)
		const active = new State<string | undefined>('inbox')

		const rail: BrNavigationRail = new BrNavigationRail({
			mode,
			value: active,
			layout,
			side,
			size,
			hideLabel,
			hideHeaderBorder,
			hideFooterBorder,
			modalBreakpoint: false,
			ariaLabel: 'Demo navigation',
			header: [
				new BrButton({
					variant: [BrButton.Variant.Icon],
					attributes: { 'aria-label': 'Toggle rail' },
					events: { click: () => { rail.toggle() } },
				}, [new BrIcon(Menu)]),
			],
			footer: [
				new BrNavigationRailItem({
					value: 'settings',
					icon: Settings,
					label: 'Settings',
				}),
			],
		}, [
			new BrNavigationRailItem({ value: 'home', icon: Home, label: 'Home' }),
			new BrNavigationRailItem({ value: 'inbox', icon: Inbox, label: 'Inbox', badge: 3 }),
			new BrNavigationRailItem({ value: 'starred', icon: Star, label: 'Starred', badge: true }),
			new BrNavigationRailItem({ value: 'orders', label: 'Order History' }),
			new BrNavigationRailItem({ label: 'Projects', icon: Folder, value: 'projects' }, [
				new BrNavigationRailItem({ value: 'alpha', label: 'Alpha' }),
				new BrNavigationRailItem({ value: 'beta', label: 'Beta' }),
			]),
			new BrElement('hr', {
				style: {
					'border': '0',
					'border-top': '1px solid rgba(var(--br-config-color-border-surface))',
					'margin': '0.25rem 0',
					'width': '100%',
				},
			}),
			new BrNavigationRailItem({ label: 'Workspace' }, [
				new BrNavigationRailItem({ value: 'team', label: 'Team' }),
				new BrNavigationRailItem({ value: 'billing', label: 'Billing' }),
			]),
		])

		const toggleBtn = new BrButton({
			variant: [BrButton.Variant.Outlined],
			events: { click: () => rail.toggle() },
		}, [new BrIcon(Menu), 'Toggle Rail'])
		rail.bindTrigger(toggleBtn)

		const previewShell = el('div', {
			style: {
				'border': '1px solid rgba(var(--br-config-color-border-surface))',
				'border-radius': '0.5rem',
				'display': 'flex',
				'flex-direction': State.computed<string>(() => (
					side.value === BrNavigationRail.Side.Right ? 'row-reverse' : 'row'
				)),
				'height': '24rem',
				'overflow': 'hidden',
				'width': '100%',
			},
		}, [
			rail,
			el('div', {
				style: {
					'display': 'flex',
					'flex': '1 1 auto',
					'flex-direction': 'column',
					'gap': '0.75rem',
					'padding': '1rem',
				},
			}, [
				el('div', { style: { 'display': 'flex', 'gap': '0.5rem' } }, [toggleBtn]),
				el('p', { style: { 'margin': '0' } }, [
					'Active destination: ',
					codeTag(State.computed(() => active.value ?? 'none')),
				]),
			]),
		])

		return el('div', { style: { 'display': 'contents' } }, [
			playground({
				preview: [previewShell],
				status: [
					el('span', {}, [
						State.computed(() => (
							`mode=${mode.value} • layout=${layout.value} • side=${side.value}`
							+ ` • size=${size.value} • hideLabel=${hideLabel.value}`
							+ ` • hideHeaderBorder=${hideHeaderBorder.value}`
							+ ` • hideFooterBorder=${hideFooterBorder.value}`
						)),
					]),
				],
				controls: [
					controlField('Expanded Layout', LAYOUTS.map(opt => new BrRadioButton({
						name: 'demo-nav-rail-layout',
						value: opt.value,
						checked: State.computed(() => layout.value === opt.value),
						events: { change: () => layout.set(opt.value) },
					}, [opt.label]))),
					controlField('Side', SIDES.map(opt => new BrRadioButton({
						name: 'demo-nav-rail-side',
						value: opt.value,
						checked: State.computed(() => side.value === opt.value),
						events: { change: () => side.set(opt.value) },
					}, [opt.label]))),
					controlField('Size', SIZES.map(opt => new BrRadioButton({
						name: 'demo-nav-rail-size',
						value: opt.value,
						checked: State.computed(() => size.value === opt.value),
						events: { change: () => size.set(opt.value) },
					}, [opt.label]))),
					controlField('Display Options', [
						new BrSwitch({
							name: 'demo-nav-rail-hide-label',
							checked: hideLabel,
						}, ['Hide labels in collapsed mode']),
						new BrSwitch({
							name: 'demo-nav-rail-hide-header-border',
							checked: hideHeaderBorder,
						}, ['Hide header border']),
						new BrSwitch({
							name: 'demo-nav-rail-hide-footer-border',
							checked: hideFooterBorder,
						}, ['Hide footer border']),
					]),
				],
			}),
		])
	},
}
