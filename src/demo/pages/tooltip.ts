import type { DemoPage } from '../types'
import type { BrTooltipPosition, BrTooltipTarget } from '../../components/tooltip/tooltip'
import { ContentCopy, Info, Save } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { BrTooltip } from '../../components/tooltip/tooltip'
import { controlField, el, kbd, playground } from '../helpers'

const POSITIONS: { label: string, value: BrTooltipPosition }[] = [
	{ label: 'CenterTop', value: BrTooltip.Position.CenterTop },
	{ label: 'CenterBottom', value: BrTooltip.Position.CenterBottom },
	{ label: 'LeftCenter', value: BrTooltip.Position.LeftCenter },
	{ label: 'RightCenter', value: BrTooltip.Position.RightCenter },
]

/** Demo page definition for `BrTooltip`. */
export const tooltipPage: DemoPage = {
	id: 'tooltip',
	category: 'Overlays',
	title: 'Tooltip',
	subtitle: 'BrTooltip',
	icon: Info,
	keywords: [
		'tooltip',
		'hint',
		'hover',
		'pointer',
		'anchor',
		'focus-visible',
		'aria-describedby',
		'rich',
	],
	description: 'Zero-wrapper BrFragment tooltip trigger backed by a lazily mounted top-layer '
		+ 'BrPopover, defaulting to plain-text content and pointer positioning with opt-in anchor '
		+ 'mode, rich component content, touch long-press, and keyboard focus fallback.',
	api: {
		importFrom: './components/tooltip/tooltip',
		exports: [
			'BrTooltip',
			'type BrTooltipOptions',
			'type BrTooltipContent',
			'type BrTooltipPosition',
			'type BrTooltipTarget',
			'type BrTooltipAriaMode',
			'type BrTooltipParts',
			'type BrTooltipShowOptions',
			'type BrTooltipDefaultOptions',
		],
		signatures: [
			'new BrTooltip(options: BrTooltipOptions, children?: OptionalComponentChildren)',
			'new BrTooltip.Default(defaults: BrTooltipDefaultOptions, options: BrFragmentOptions, children?: OptionalComponentChildren)',
		],
		extends: 'BrFragment',
		extendsPageId: 'fragment',
		domElement: 'Comment markers + lazy <div popover role="tooltip" class="br:popover br:tooltip">',
		rootClass: 'br:tooltip',
		stylesheet: 'src/components/tooltip/tooltip.scss',
	},
	example: [
		{
			title: 'Plain-Text Pointer Default & Toolbar Group',
			code: [
				"import { ContentCopy, Save } from './enums/icons.enum'",
				"import { BrButton } from './components/button/button'",
				"import { BrIcon } from './components/icon/icon'",
				"import { BrTooltip } from './components/tooltip/tooltip'",
				'',
				'const toolbar = new BrTooltip.Default({',
				'\tposition: BrTooltip.Position.CenterTop,',
				'\topenDelay: 450,',
				'}, {}, [',
				"\tnew BrTooltip({ content: 'Save changes' }, [",
				"\t\tnew BrButton({ attributes: { 'aria-label': 'Save' } }, [new BrIcon(Save)]),",
				'\t]),',
				"\tnew BrTooltip({ content: 'Copy link' }, [",
				"\t\tnew BrButton({ attributes: { 'aria-label': 'Copy' } }, [new BrIcon(ContentCopy)]),",
				'\t]),',
				'])',
				'',
				'document.body.append(toolbar.element())',
			].join('\n'),
		},
		{
			title: 'Anchor Positioning & Optional Rich Content',
			code: [
				"import { BrButton } from './components/button/button'",
				"import { BrElement } from './components/element/element'",
				"import { BrTooltip } from './components/tooltip/tooltip'",
				'',
				'const saveTip = new BrTooltip({',
				'\ttarget: BrTooltip.Target.Anchor,',
				'\tposition: BrTooltip.Position.CenterBottom,',
				'\tcontent: [',
				"\t\t'Save ',",
				"\t\tnew BrElement('kbd', {}, ['Ctrl+S']),",
				'\t],',
				'}, [',
				"\tnew BrButton({ variant: [BrButton.Variant.Filled] }, ['Save']),",
				'])',
				'',
				'document.body.append(saveTip.element())',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Pointer vs. Anchor Positioning, Touch Long-Press & Keyboard Fallback',
			paragraphs: [
				'Hover triggers default to `target: BrTooltip.Target.Pointer` with a `16px` gap '
					+ 'and `CenterTop` placement. Enable `followPointer: true` to track pointer '
					+ 'movement continuously, or switch to `BrTooltip.Target.Anchor` (`8px` default '
					+ 'gap) to pin relative to the trigger element bounding box.',
				'On touchscreens, quick taps activate triggers normally while pressing and holding '
					+ '(`>= 450ms`, or `openDelay` when longer) opens the tooltip anchored to the '
					+ 'trigger and suppresses the trailing click/context menu on release. '
					+ 'Non-interactive tooltips auto-close `1500ms` after release (or earlier on '
					+ 'outside tap); `interactive: true` tooltips stay open until tapping outside '
					+ '(or pressing `Escape`).',
				'Keyboard focus (`:focus-visible`) always opens immediately using anchor '
					+ 'positioning regardless of `target`, and ignores mouse click focus.',
			],
		},
		{
			title: 'Plain-Text Default & Optional Rich Content',
			paragraphs: [
				'Passing a `string` or `State<string>` renders a compact plain-text tooltip. '
					+ 'Passing `BrComponent` children (such as `<kbd>` chips or `BrIcon`) sets '
					+ '`[br:rich]` for relaxed spacing and flex-wrap layout while preserving '
					+ 'outer `.Default` scopes for user components.',
			],
		},
		{
			title: 'Interactive Bridge & Top Layer',
			paragraphs: [
				'`BrTooltip` uses `popover="hint"` when supported (falling back to `"manual"`), '
					+ 'so opening a tooltip never dismisses an open `BrMenu` or `BrComboBox`. '
					+ 'Each tooltip respects its configured `openDelay` when moving across '
					+ 'triggers.',
				'Setting `interactive: true` adds `[br:interactive]` (`pointer-events: auto`) '
					+ 'with a `100ms` default `closeDelay` so users can move the pointer onto the '
					+ 'tooltip without it disappearing.',
			],
		},
	],
	inheritsArgs: 'BrFragmentOptions',
	options: [
		{
			name: 'content',
			type: 'BrTooltipContent',
			description: 'Plain text, reactive State, or rich ComponentChild array displayed inside the tooltip.',
		},
		{
			name: 'target',
			type: "OptionalStateData<'pointer' | 'anchor'>",
			defaultValue: "'pointer'",
			description: 'Pointer-relative (default) or trigger-element anchor positioning on hover.',
		},
		{
			name: 'position',
			type: 'OptionalStateData<BrTooltipPosition>',
			defaultValue: "'center-top'",
			description: 'Any of the 25 BrPopover.Position placement presets.',
		},
		{
			name: 'gap / padding / margin',
			type: 'OptionalStateData<number>',
			defaultValue: '16 (pointer) / 8 (anchor) / 0 / 8',
			description: 'Pixel distance from target, edge alignment padding, and viewport margin.',
		},
		{
			name: 'openDelay / closeDelay',
			type: 'OptionalStateData<number>',
			defaultValue: '450 / 0 (100 when interactive)',
			description: 'Hover open delay and close delay in ms.',
		},
		{
			name: 'followPointer',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Continuously updates tooltip coordinates on pointermove in pointer mode.',
		},
		{
			name: 'interactive',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Enables pointer-events on the tooltip and keeps it open while hovered.',
		},
		{
			name: 'closeOnClick',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Dismisses the tooltip on pointerdown/click when true.',
		},
		{
			name: 'ariaMode',
			type: "OptionalStateData<'describedby' | 'labelledby' | 'none'>",
			defaultValue: "'describedby'",
			description: 'Token-safely links the tooltip id onto the active trigger while open.',
		},
		{
			name: 'open / disabled',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive open state and disabled toggle preventing display.',
		},
		{
			name: 'container',
			type: 'OptionalStateData<ParentNode>',
			defaultValue: 'document.body',
			description: 'Mount target when lazily opening the internal tooltip popover (useful inside fullscreen containers).',
		},
		{
			name: 'style / parts',
			type: 'StyleOption / BrTooltipParts',
			description: 'Inline style overrides and BrElementOptions for the internal tooltip div.',
		},
	],
	methods: [
		{ name: 'isOpen', signature: 'tooltip.isOpen', returns: 'boolean', description: 'Whether the tooltip popover is currently open.' },
		{ name: 'popover', signature: 'tooltip.popover', returns: 'BrPopover | undefined', description: 'Lazily created internal BrPopover instance once opened.' },
		{ name: 'show', signature: 'tooltip.show(options?: BrTooltipShowOptions)', returns: 'void', description: 'Opens the tooltip immediately with optional anchor or pointer override.' },
		{ name: 'hide', signature: 'tooltip.hide()', returns: 'void', description: 'Closes the tooltip immediately and restores trigger ARIA attributes.' },
		{ name: 'reposition', signature: 'tooltip.reposition()', returns: 'void', description: 'Recomputes tooltip placement while open.' },
	],
	constants: [
		{
			name: 'BrTooltip.Classes & Attributes',
			entries: [
				{ key: 'Classes.Tooltip', value: "'br:tooltip'" },
				{ key: 'Attributes.Rich', value: "'br:rich'" },
				{ key: 'Attributes.Interactive', value: "'br:interactive'" },
				{ key: 'Attributes.Target', value: "'br:target'" },
			],
		},
		{
			name: 'BrTooltip.Target & AriaMode',
			entries: [
				{ key: 'Target', value: "Pointer ('pointer'), Anchor ('anchor')" },
				{ key: 'AriaMode', value: "DescribedBy ('describedby'), LabelledBy ('labelledby'), None ('none')" },
				{ key: 'Position', value: 'Re-exported BrPopover.Position (25 presets)' },
			],
		},
	],
	accessibility: {
		aria: [
			{ attr: 'role="tooltip"', description: 'Applied automatically to the lazily mounted top-layer popover.' },
			{ attr: 'aria-describedby / aria-labelledby', description: 'Token-safely appended while open without clobbering existing IDs.' },
		],
		keyboard: [
			{ keys: ['Tab'], context: 'Trigger (:focus-visible)', description: 'Opens immediately anchored to the focused trigger element.' },
			{ keys: ['Escape'], context: 'Tooltip open', description: 'Dismisses the active tooltip without moving keyboard focus.' },
		],
	},
	related: ['popover', 'menu', 'button', 'fragment'],
	render: () => {
		const target = new State<BrTooltipTarget>(BrTooltip.Target.Pointer)
		const position = new State<BrTooltipPosition>(BrTooltip.Position.CenterTop)
		const followPointer = new State(false)
		const interactive = new State(false)
		const disabled = new State(false)
		const openDelay = new State(450)
		const copyText = new State('Copy snippet')
		let copyTimer: ReturnType<typeof setTimeout> | undefined

		const targetPointer = new State(true)
		const targetAnchor = new State(false)
		targetPointer.subscribe(v => v && target.set(BrTooltip.Target.Pointer))
		targetAnchor.subscribe(v => v && target.set(BrTooltip.Target.Anchor))

		const posRadios = POSITIONS.map(p => {
			const checked = new State(p.value === BrTooltip.Position.CenterTop)
			checked.subscribe(v => v && position.set(p.value))
			return new BrRadioButton({
				name: 'demo-tooltip-position',
				value: p.value,
				checked,
			}, [p.label])
		})

		const scopedGroup = new BrTooltip.Default({
			target,
			position,
			followPointer,
			interactive,
			disabled,
			openDelay,
		}, {}, [
			new BrTooltip({
				content: 'Plain-text hint (pointer default)',
			}, [
				new BrButton({
					variant: [BrButton.Variant.Tonal],
				}, [new BrIcon(Info), 'Hover / Hold / Focus']),
			]),
			new BrTooltip({
				content: ['Save document', kbd('Ctrl+S')],
			}, [
				new BrButton({
					variant: [BrButton.Variant.Filled],
				}, [new BrIcon(Save), 'Rich Tooltip']),
			]),
			new BrTooltip({
				content: copyText,
				closeOnClick: false,
			}, [
				new BrButton({
					variant: [BrButton.Variant.Outlined],
					events: {
						click: () => {
							copyText.set('Copied!')
							clearTimeout(copyTimer)
							copyTimer = setTimeout(() => copyText.set('Copy snippet'), 1400)
						},
					},
				}, [new BrIcon(ContentCopy), 'Reactive Copy']),
			]),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				clearTimeout(copyTimer)
			},
		}, [
			playground({
				preview: [scopedGroup],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`target=${target.value} • position=${position.value} • `
							+ `followPointer=${followPointer.value} • openDelay=${openDelay.value}ms`
						)),
					]),
				],
				controls: [
					controlField('Target Mode', [
						new BrRadioButton({
							name: 'demo-tooltip-target',
							value: 'pointer',
							checked: targetPointer,
						}, ['pointer (default)']),
						new BrRadioButton({
							name: 'demo-tooltip-target',
							value: 'anchor',
							checked: targetAnchor,
						}, ['anchor']),
					]),
					controlField('Position Preset', posRadios),
					controlField('Behavior', [
						new BrSwitch({
							name: 'demo-tooltip-follow',
							checked: followPointer,
						}, ['followPointer']),
						new BrSwitch({
							name: 'demo-tooltip-interactive',
							checked: interactive,
						}, ['interactive']),
						new BrSwitch({
							name: 'demo-tooltip-disabled',
							checked: disabled,
						}, ['disabled']),
					]),
					controlField('Open Delay (ms)', [
						new BrSlider({
							name: 'demo-tooltip-delay',
							min: 0,
							max: 900,
							step: 150,
							value: openDelay,
							ariaLabel: 'Tooltip open delay',
						}),
					]),
				],
			}),
		])
	},
}
