import type { DemoPage } from '../types'
import type { BrPopoverPosition } from '../../components/popover'
import { Cards, Close } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrHeading } from '../../components/heading'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrPopover } from '../../components/popover'
import { BrRadioButton } from '../../components/radio-button'
import { BrSlider } from '../../components/slider'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

type _PopoverMode = (typeof BrPopover.Mode)[keyof typeof BrPopover.Mode]

const POSITIONS: { label: string, value: BrPopoverPosition }[] = [
	{ label: 'CenterBottom', value: BrPopover.Position.CenterBottom },
	{ label: 'CenterBottomToRight', value: BrPopover.Position.CenterBottomToRight },
	{ label: 'CenterTop', value: BrPopover.Position.CenterTop },
	{ label: 'LeftCenter', value: BrPopover.Position.LeftCenter },
	{ label: 'RightCenter', value: BrPopover.Position.RightCenter },
	{ label: 'CenterCenter', value: BrPopover.Position.CenterCenter },
]

/** Demo page definition for `BrPopover`. */
export const popoverPage: DemoPage = {
	id: 'popover',
	category: 'Overlays',
	title: 'Popover',
	subtitle: 'BrPopover',
	icon: Cards,
	keywords: ['popover', 'floating', 'anchor', 'pointer', 'position', 'tooltip', 'menu', 'top-layer'],
	description: 'Top-layer Popover API wrapper with 25 placement presets, anchor or '
		+ 'pointer positioning, viewport edge clamping, and lazy mount via BrPopover.open().',
	api: {
		importFrom: './components/popover',
		exports: [
			'BrPopover',
			'type BrPopoverOptions',
			'type BrPopoverShowOptions',
			'type BrPopoverToggleOptions',
			'type BrPopoverOpenOptions',
			'type BrPopoverAnchor',
			'type BrPopoverPoint',
			'type BrPopoverPosition',
		],
		signatures: [
			'new BrPopover(options: BrPopoverOptions, children: OptionalStateData<StateData<BrComponent<any>>[]>)',
			'BrPopover.open(popover: BrPopover, options?: BrPopoverOpenOptions): Promise<void>',
		],
		extends: 'BrComponent<HTMLDivElement>',
		extendsPageId: 'component',
		domElement: '<div popover class="br:popover">',
		rootClass: 'br:popover',
		stylesheet: 'src/components/popover.scss',
	},
	example: [
		"import { BrButton } from './components/button'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrPopover } from './components/popover'",
		"import { BrText } from './components/text'",
		'',
		'const popover: BrPopover = new BrPopover({',
		'\tmode: BrPopover.Mode.Auto,',
		'\tposition: BrPopover.Position.CenterBottomToRight,',
		'\tgap: 8,',
		'\trole: BrPopover.Role.Dialog,',
		'}, [',
		"\tnew BrParagraph({}, [new BrText('Mounted only while open.')]),",
		"\tnew BrButton({",
		'\t\tvariant: [BrButton.Variant.Outlined],',
		'\t\tsize: BrButton.Size.Small,',
		'\t\tevents: { click: () => popover.hide() },',
		"\t}, [new BrText('Close')]),",
		'])',
		'',
		"const trigger = new BrButton({",
		'\tvariant: [BrButton.Variant.Filled],',
		'\tevents: {',
		'\t\tclick: (ev) => BrPopover.open(popover, {',
		'\t\t\tanchor: ev.currentTarget as HTMLElement,',
		'\t\t}),',
		'\t},',
		"}, [new BrText('Open Popover')])",
		'',
		'document.body.append(trigger.element())',
	].join('\n'),
	guides: [
		{
			title: 'Anchor & Pointer Positioning Precedence',
			paragraphs: [
				'When open, `BrPopover` updates `--br-popover-x`, `--br-popover-y`, and '
					+ '`--br-popover-margin`, flipping across edges or clamping inside viewport '
					+ 'margins automatically. Scroll and resize listeners attach only while at least '
					+ 'one popover is open.',
			],
			bullets: [
				{ term: '1. Per-open anchor', text: '`anchor` passed to `.show()`, `.toggle()`, or `BrPopover.open()`' },
				{ term: '2. Per-open source', text: 'Native `ShowPopoverOptions.source` invoker element' },
				{ term: '3. Per-open pointer', text: 'Explicit `{ x, y }` viewport coordinate override' },
				{ term: '4. Native invoker source', text: 'Captured from `beforetoggle`/`toggle` (e.g. `popovertarget`)' },
				{ term: '5. Constructor anchor', text: 'Reactive or static `options.anchor`' },
				{ term: '6. Constructor pointer', text: 'Reactive or static `options.pointer`' },
				{ term: '7. Last pointer event', text: 'Snapshotted `pointermove`/`pointerdown` coordinate on document' },
			],
		},
		{
			title: 'Lazy Mount vs Pre-Mounted Popovers',
			paragraphs: [
				'`BrPopover.open(popover, options?)` mounts an unconnected popover into '
					+ '`options.container` (default `document.body`), opens it, waits for CSS closing '
					+ 'transitions via `afterAnimations()`, and calls `.remove()` after close to free '
					+ 'DOM nodes and child subscriptions.',
				'Pre-mounted popovers (`isConnected === true`, such as those triggered declaratively '
					+ 'by `popovertarget` or embedded inside `BrComboBox`) stay in the DOM when closed.',
			],
		},
	],
	inheritsArgs: 'ComponentArgs<HTMLDivElement>',
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or reactive child components displayed inside the top-layer popover.',
		},
		{
			name: 'id',
			type: 'OptionalStateData<string>',
			description: 'Element id attribute (useful for native HTML popovertarget invokers).',
		},
		{
			name: 'mode',
			type: "OptionalStateData<'auto' | 'manual' | 'hint'>",
			defaultValue: "'auto'",
			description: 'Native popover attribute mode (auto light-dismiss vs manual or hint).',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive open state synchronized with native toggle events.',
		},
		{
			name: 'position',
			type: 'OptionalStateData<BrPopoverPosition>',
			defaultValue: "'center-bottom'",
			description: 'One of the 25 BrPopover.Position placement presets.',
		},
		{
			name: 'anchor / pointer',
			type: 'OptionalStateData<BrPopoverAnchor | BrPopoverPoint>',
			description: 'Target element/BrComponent or viewport {x, y} coordinates.',
		},
		{
			name: 'gap / padding / margin',
			type: 'OptionalStateData<number>',
			defaultValue: '8 / 0 / 8',
			description: 'Pixel spacing from anchor, edge alignment offset, and viewport edge margin.',
		},
		{
			name: 'role / ariaLabel / ariaLabelledBy / ariaDescribedBy',
			type: 'OptionalStateData<string>',
			description: 'WAI-ARIA container role (BrPopover.Role) and accessible naming attributes.',
		},
	],
	optionGroups: [
		{
			title: 'Per-Call Show / Toggle / Open Options',
			options: [
				{ name: 'anchor / source / pointer', type: 'BrPopoverAnchor / HTMLElement / BrPopoverPoint', description: 'Per-open positioning target overriding constructor defaults.' },
				{ name: 'position / gap / padding / margin', type: 'BrPopoverPosition / number', description: 'Per-open placement preset and spacing overrides.' },
				{ name: 'container (BrPopover.open)', type: 'ParentNode', defaultValue: 'document.body', description: 'Mount parent used when opening an unconnected popover.' },
			],
		},
	],
	methods: [
		{ name: 'isOpen', signature: 'popover.isOpen', returns: 'boolean', description: 'Whether the popover is currently open in the top layer.' },
		{ name: 'show', signature: 'popover.show(options?: BrPopoverShowOptions)', returns: 'void', description: 'Opens via `showPopover()` (deferred on microtask if detached) and syncs `open`.' },
		{ name: 'hide', signature: 'popover.hide()', returns: 'void', description: 'Closes via `hidePopover()`, preserving coordinates during fade-out.' },
		{ name: 'toggle', signature: 'popover.toggle(options?: BrPopoverToggleOptions | boolean)', returns: 'boolean', description: 'Toggles open state via `togglePopover()` and returns resulting boolean.' },
		{ name: 'reposition', signature: 'popover.reposition()', returns: 'void', description: 'Recomputes `--br-popover-x`, `--br-popover-y`, and `--br-popover-margin` while open.' },
		{ name: 'open', signature: 'BrPopover.open(popover: BrPopover, options?: BrPopoverOpenOptions)', returns: 'Promise<void>', isStatic: true, description: 'Lazily mounts if disconnected, opens, waits for closing animations, and tears down on close.' },
	],
	constants: [
		{
			name: 'BrPopover.Classes, CSSVars, Mode & Role',
			entries: [
				{ key: 'Classes.Popover', value: "'br:popover'" },
				{ key: 'CSSVars', value: 'X (--br-popover-x), Y (--br-popover-y), Margin (--br-popover-margin)' },
				{ key: 'Mode', value: "Auto ('auto'), Manual ('manual'), Hint ('hint')" },
				{ key: 'Role', value: 'Dialog, Menu, Listbox, Tooltip, Region, Status' },
			],
		},
		{
			name: 'BrPopover.Position (25 Presets)',
			entries: [
				{ key: 'Left Column', value: 'LeftTop, LeftCenterToBottom, LeftCenter, LeftCenterToTop, LeftBottom' },
				{ key: 'Right Column', value: 'RightTop, RightCenterToBottom, RightCenter, RightCenterToTop, RightBottom' },
				{ key: 'Center Top / Bottom', value: 'CenterTopToRight, CenterTop, CenterTopToLeft, CenterBottomToRight, CenterBottom, CenterBottomToLeft' },
				{ key: 'Center Overlays', value: 'CenterCenterLeftTop..Bottom, CenterCenterTop/Center/Bottom, CenterCenterRightTop..Bottom' },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'popover="auto | manual | hint"', description: 'Uses browser native top-layer promotion, light dismissal (auto), and focus management.' },
			{ attr: 'role + ariaLabel*', description: 'Configure `role` (`dialog`, `menu`, `listbox`, `tooltip`) and accessible label as appropriate.' },
		],
		keyboard: [
			{ keys: ['Escape'], context: 'mode="auto"', description: 'Dismisses the top-most auto popover automatically via native Popover API.' },
		],
	},
	related: ['combobox', 'dialog', 'drawer', 'button'],
	render: () => {
		const mode = new State<_PopoverMode>(BrPopover.Mode.Auto)
		const position = new State<BrPopoverPosition>(BrPopover.Position.CenterBottomToRight)
		const gap = new State(8)

		const anchoredPopover = new BrPopover({
			mode,
			position,
			gap,
			role: BrPopover.Role.Dialog,
			ariaLabel: 'Anchored popover demo',
		}, [
			new BrHeading({ level: BrHeading.Level.H5 }, [new BrText('Anchored Popover')]),
			new BrParagraph({}, [new BrText('Mounted lazily into document.body only while open.')]),
			new BrButton({
				variant: [BrButton.Variant.Filled],
				size: BrButton.Size.Small,
				style: { 'margin-top': '0.5rem' },
				events: { click: () => anchoredPopover.hide() },
			}, [new BrIcon(Close), new BrText('Close')]),
		])

		const pointerPopover = new BrPopover({
			mode,
			position,
			gap,
			role: BrPopover.Role.Dialog,
			ariaLabel: 'Pointer popover demo',
		}, [
			new BrHeading({ level: BrHeading.Level.H5 }, [new BrText('Pointer Popover')]),
			new BrParagraph({}, [new BrText('Positioned at the pointer when no anchor is given.')]),
		])

		const modeAuto = new State(true)
		const modeManual = new State(false)
		modeAuto.subscribe(v => v && mode.set(BrPopover.Mode.Auto))
		modeManual.subscribe(v => v && mode.set(BrPopover.Mode.Manual))

		const posRadios = POSITIONS.map(p => {
			const checked = new State(p.value === BrPopover.Position.CenterBottomToRight)
			checked.subscribe(v => v && position.set(p.value))
			return new BrRadioButton({
				name: 'demo-popover-position',
				value: p.value,
				checked,
			}, [new BrText(p.label)])
		})

		return el('div', [
			playground({
				preview: [
					new BrButton({
						variant: [BrButton.Variant.Filled],
						events: {
							click: (ev) => BrPopover.open(anchoredPopover, {
								anchor: ev.currentTarget as HTMLElement,
							}),
						},
					}, [new BrText('Open Anchored Popover')]),
					new BrButton({
						variant: [BrButton.Variant.Outlined],
						events: {
							click: () => BrPopover.open(pointerPopover),
						},
					}, [new BrText('Open Pointer Popover')]),
				],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`mode=${mode.value} • position=${position.value} • gap=${gap.value}px`
						))),
					]),
				],
				controls: [
					controlField('Mode', [
						new BrRadioButton({
							name: 'demo-popover-mode',
							value: 'auto',
							checked: modeAuto,
						}, [new BrText('auto (light dismiss)')]),
						new BrRadioButton({
							name: 'demo-popover-mode',
							value: 'manual',
							checked: modeManual,
						}, [new BrText('manual')]),
					]),
					controlField('Position Preset', posRadios),
					controlField('Gap (px)', [
						new BrSlider({
							name: 'demo-popover-gap',
							min: 0,
							max: 24,
							step: 2,
							value: gap,
							ariaLabel: 'Popover gap',
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				anchoredPopover.remove()
				pointerPopover.remove()
			},
		})
	},
}
