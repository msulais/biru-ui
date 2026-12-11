import type { DemoPage } from '../types'
import type { BrToolBarOrientation } from '../../components/toolbar/toolbar'
import {
	Edit,
	Home,
	Menu,
	MoreVert,
	Save,
	Search,
	Settings,
	Tune,
	Undo,
	Redo,
	WebAsset,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrHeading } from '../../components/heading/heading'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { BrToolBar } from '../../components/toolbar/toolbar'
import { controlField, el, playground, sectionBlock } from '../helpers'

const ORIENTATIONS: { label: string, value: BrToolBarOrientation }[] = [
	{ label: 'Horizontal', value: BrToolBar.Orientation.Horizontal },
	{ label: 'Vertical', value: BrToolBar.Orientation.Vertical },
]

/** Demo page definition for `BrToolBar`. */
export const toolbarPage: DemoPage = {
	id: 'toolbar',
	category: 'Layout',
	title: 'ToolBar',
	subtitle: 'BrToolBar',
	icon: WebAsset,
	keywords: [
		'toolbar',
		'appbar',
		'header',
		'bar',
		'leading',
		'trailing',
		'flex',
		'orientation',
		'layout',
	],
	description: 'Multipurpose flexbox toolbar and app-bar container (<div>) organizing '
		+ 'leading, middle (children), and trailing tool slots in horizontal or vertical orientation.',
	api: {
		importFrom: './components/toolbar/toolbar',
		exports: [
			'BrToolBar',
			'type BrToolBarSlot',
			'type BrToolBarOrientation',
			'type BrToolBarParts',
			'type BrToolBarOptions',
			'type BrToolBarDefaultOptions',
		],
		signatures: [
			'new BrToolBar(options?: BrToolBarOptions, children?: OptionalComponentChildren)',
			'new BrToolBar.Default(defaults: BrToolBarDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:toolbar">',
		rootClass: 'br:toolbar',
		stylesheet: 'src/components/toolbar/toolbar.scss',
	},
	example: [
		{
			title: 'App Bar with Leading, Middle & Trailing Slots',
			code: [
				"import { BrButton } from './components/button/button'",
				"import { BrHeading } from './components/heading/heading'",
				"import { BrIcon } from './components/icon/icon'",
				"import { BrToolBar } from './components/toolbar/toolbar'",
				"import { Menu, Search, Settings } from './enums/icons.enum'",
				'',
				'const appBar = new BrToolBar({',
				'\tariaLabel: \'Application bar\',',
				'\tleading: new BrButton({ variant: [BrButton.Variant.Icon] }, [',
				'\t\tnew BrIcon(Menu),',
				'\t]),',
				'\ttrailing: [',
				'\t\tnew BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Search)]),',
				'\t\tnew BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Settings)]),',
				'\t],',
				'}, [',
				'\tnew BrHeading({ level: BrHeading.Level.H5 }, [\'Workspace\']),',
				'])',
				'',
				'document.body.append(appBar.element())',
			].join('\n'),
		},
		{
			title: 'Vertical Tool Rail',
			code: [
				"import { BrButton } from './components/button/button'",
				"import { BrIcon } from './components/icon/icon'",
				"import { BrToolBar } from './components/toolbar/toolbar'",
				"import { Edit, Home, Settings, Tune } from './enums/icons.enum'",
				'',
				'const rail = new BrToolBar({',
				'\torientation: BrToolBar.Orientation.Vertical,',
				'\tariaLabel: \'Tool rail\',',
				'\tleading: new BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Home)]),',
				'\ttrailing: new BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Settings)]),',
				'}, [',
				'\tnew BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Edit)]),',
				'\tnew BrButton({ variant: [BrButton.Variant.Icon] }, [new BrIcon(Tune)]),',
				'])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Three-Slot Flexbox Anatomy',
			paragraphs: [
				'`BrToolBar` renders an unstyled `<div class="br:toolbar">` flexbox container '
					+ 'with `padding: 0.5rem`, no default background, border, or shadow, and optional '
					+ '`[br:leading]`, `[br:content]` (from constructor `children`), and `[br:trailing]` '
					+ 'slot wrappers. Empty slots are omitted from the DOM automatically.',
				'The middle `[br:content]` container grows with `flex: 1 1 auto` and centers its '
					+ 'contents (`justify-content: center`) while `[br:leading]` and `[br:trailing]` '
					+ 'stay shrink-protected. `[br:trailing]` uses `margin-inline-start: auto` (or '
					+ '`margin-block-start: auto` in vertical mode) so trailing controls stay anchored '
					+ 'to the end even when middle `children` are omitted.',
			],
		},
		{
			title: 'Horizontal & Vertical Orientations',
			paragraphs: [
				'Set `orientation` to `BrToolBar.Orientation.Horizontal` (default) or '
					+ '`BrToolBar.Orientation.Vertical`, or pass a reactive `State<BrToolBarOrientation>`. '
					+ 'The component updates `aria-orientation` on the root element and switches flex '
					+ 'direction across the root and every mounted slot wrapper.',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Optional static or reactive middle content rendered inside `[br:content]`.',
		},
		{
			name: 'orientation',
			type: 'OptionalStateData<BrToolBarOrientation>',
			defaultValue: "'horizontal'",
			description: 'Flex axis written to `aria-orientation`: `horizontal` or `vertical`.',
		},
		{
			name: 'leading',
			type: 'BrToolBarSlot',
			description: 'Optional start-aligned child, child array, or `State` rendered inside `[br:leading]`.',
		},
		{
			name: 'trailing',
			type: 'BrToolBarSlot',
			description: 'Optional end-aligned child, child array, or `State` rendered inside `[br:trailing]`.',
		},
		{
			name: 'role',
			type: 'OptionalStateData<string>',
			defaultValue: "'toolbar'",
			description: 'ARIA role on `<div>`. Set an empty string to remove `role`, or override via `attributes.role`.',
		},
		{
			name: 'ariaLabel',
			type: 'OptionalStateData<string>',
			description: 'Accessible label written to `aria-label` on `<div>`.',
		},
		{
			name: 'ariaLabelledBy',
			type: 'OptionalStateData<string>',
			description: 'Space-separated element IDs written to `aria-labelledby`.',
		},
		{
			name: 'ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'Space-separated element IDs written to `aria-describedby`.',
		},
		{
			name: 'parts',
			type: 'BrToolBarParts',
			description: 'Optional `BrElementOptions<\'div\'>` overrides for `leading`, `content`, and `trailing` slot containers.',
		},
	],
	methods: [
		{
			name: 'orientation',
			signature: 'get orientation(): BrToolBarOrientation',
			returns: 'BrToolBarOrientation',
			description: 'Returns the currently resolved orientation (`"horizontal"` or `"vertical"`).',
		},
	],
	constants: [
		{
			name: 'BrToolBar.Classes & Attributes',
			entries: [
				{ key: 'Classes.ToolBar', value: "'br:toolbar'" },
				{ key: 'Attributes.Leading', value: "'br:leading'" },
				{ key: 'Attributes.Content', value: "'br:content'" },
				{ key: 'Attributes.Trailing', value: "'br:trailing'" },
			],
		},
		{
			name: 'BrToolBar.Orientation',
			entries: [
				{ key: 'Orientation.Horizontal', value: "'horizontal'" },
				{ key: 'Orientation.Vertical', value: "'vertical'" },
			],
		},
		{
			name: 'BrToolBar.CSSVars',
			entries: [
				{ key: 'CSSVars.Gap', value: "'--br-toolbar-gap'", note: 'Default 0.5rem' },
			],
		},
	],
	accessibility: {
		summary: 'Defaults to `role="toolbar"` and keeps `aria-orientation` synchronized with the active orientation.',
		aria: [
			{ attr: 'role', description: 'Defaults to `"toolbar"` unless `role` or `attributes.role` is specified.' },
			{ attr: 'aria-orientation', description: 'Automatically set to `"horizontal"` or `"vertical"`.' },
			{ attr: 'aria-label / aria-labelledby / aria-describedby', description: 'Forwards accessible naming and description attributes to `<div>`.' },
		],
	},
	related: ['card', 'button', 'drawer', 'element'],
	render: () => {
		const orientation = new State<BrToolBarOrientation>(BrToolBar.Orientation.Horizontal)
		const showLeading = new State(true)
		const showMiddle = new State(true)
		const showTrailing = new State(true)
		const lastAction = new State('None')

		const orientationRadios = ORIENTATIONS.map(item => {
			const checked = new State(item.value === BrToolBar.Orientation.Horizontal)
			checked.subscribe(on => on && orientation.set(item.value))
			return new BrRadioButton({
				name: 'demo-toolbar-orientation',
				value: item.value,
				checked,
			}, [item.label])
		})

		const demoBar = new BrToolBar({
			orientation,
			ariaLabel: 'Interactive toolbar preview',
			style: {
				'min-height': State.computed<string | undefined>(() => (
					orientation.value === BrToolBar.Orientation.Vertical ? '16rem' : undefined
				)),
				width: State.computed<string | undefined>(() => (
					orientation.value === BrToolBar.Orientation.Vertical ? 'fit-content' : '100%'
				)),
			},
			leading: State.computed(() => (
				showLeading.value
					? new BrButton({
						variant: [BrButton.Variant.Icon],
						onCreate: ref => ref.setAttribute('aria-label', 'Menu'),
						events: { click: () => lastAction.set('Menu') },
					}, [new BrIcon(Menu)])
					: undefined
			)),
			trailing: State.computed(() => (
				showTrailing.value
					? [
						new BrButton({
							variant: [BrButton.Variant.Icon],
							onCreate: ref => ref.setAttribute('aria-label', 'Search'),
							events: { click: () => lastAction.set('Search') },
						}, [new BrIcon(Search)]),
						new BrButton({
							variant: [BrButton.Variant.Icon],
							onCreate: ref => ref.setAttribute('aria-label', 'Settings'),
							events: { click: () => lastAction.set('Settings') },
						}, [new BrIcon(Settings)]),
					]
					: undefined
			)),
		}, State.computed(() => (
			showMiddle.value
				? [
					new BrButton({
						variant: [BrButton.Variant.Tonal],
						events: { click: () => lastAction.set('Save') },
					}, [new BrIcon(Save), 'Save']),
				]
				: undefined
		)))

		const appBarDemo = new BrToolBar({
			ariaLabel: 'Document app bar',
			style: { width: '100%' },
			leading: new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: ref => ref.setAttribute('aria-label', 'Open menu'),
			}, [new BrIcon(Menu)]),
			trailing: [
				new BrButton({
					variant: [BrButton.Variant.Icon],
					onCreate: ref => ref.setAttribute('aria-label', 'Undo'),
				}, [new BrIcon(Undo)]),
				new BrButton({
					variant: [BrButton.Variant.Icon],
					onCreate: ref => ref.setAttribute('aria-label', 'Redo'),
				}, [new BrIcon(Redo)]),
				new BrButton({
					variant: [BrButton.Variant.Icon],
					onCreate: ref => ref.setAttribute('aria-label', 'More options'),
				}, [new BrIcon(MoreVert)]),
			],
		}, [
			new BrHeading({ level: BrHeading.Level.H5 }, ['Biru Document']),
		])

		const verticalRail = new BrToolBar({
			orientation: BrToolBar.Orientation.Vertical,
			ariaLabel: 'Vertical tool rail',
			style: { 'min-height': '15rem' },
			leading: new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: ref => ref.setAttribute('aria-label', 'Home'),
			}, [new BrIcon(Home)]),
			trailing: new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: ref => ref.setAttribute('aria-label', 'Settings'),
			}, [new BrIcon(Settings)]),
		}, [
			new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: ref => ref.setAttribute('aria-label', 'Edit'),
			}, [new BrIcon(Edit)]),
			new BrButton({
				variant: [BrButton.Variant.Icon],
				onCreate: ref => ref.setAttribute('aria-label', 'Tune'),
			}, [new BrIcon(Tune)]),
		])

		const scopedToolbars = new BrToolBar.Default({
			style: { 'border-radius': '0.5rem' },
		}, {}, [
			el('div', { attrs: { 'data-demo': 'stack-tight' } }, [
				new BrToolBar({
					leading: ['Inherited'],
					trailing: [new BrButton({ size: BrButton.Size.Small }, ['Action'])],
				}, ['Middle content']),
				new BrToolBar({
					leading: ['Secondary'],
					trailing: [new BrButton({ size: BrButton.Size.Small }, ['Done'])],
				}),
			]),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [demoBar],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`orientation=${orientation.value} • leading=${showLeading.value} • `
							+ `children=${showMiddle.value} • trailing=${showTrailing.value} • `
							+ `lastAction=${lastAction.value}`
						)),
					]),
				],
				controls: [
					controlField('Orientation', orientationRadios),
					controlField('Slots', [
						el('div', { attrs: { 'data-demo': 'row-wrap' } }, [
							new BrSwitch({
								name: 'demo-toolbar-leading',
								checked: showLeading,
							}, ['Leading']),
							new BrSwitch({
								name: 'demo-toolbar-middle',
								checked: showMiddle,
							}, ['Middle (children)']),
							new BrSwitch({
								name: 'demo-toolbar-trailing',
								checked: showTrailing,
							}, ['Trailing']),
						]),
					]),
				],
			}),
			sectionBlock(
				'App Bar Example',
				[appBarDemo],
				'Horizontal app bar combining a leading menu trigger, middle heading, and trailing actions.'
			),
			sectionBlock(
				'Vertical Tool Rail',
				[verticalRail],
				'Setting orientation to vertical aligns leading, middle, and trailing slots along a column.'
			),
			sectionBlock(
				'Scoped Defaults (BrToolBar.Default)',
				[scopedToolbars],
				'Descendant BrToolBar instances inherit orientation, role, and style from BrToolBar.Default.'
			),
		])
	},
}
