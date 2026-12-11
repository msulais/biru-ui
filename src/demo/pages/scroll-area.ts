import type { DemoPage } from '../types'
import type {
	BrScrollAreaControls,
	BrScrollAreaControlsPlacement,
	BrScrollAreaOrientation,
	BrScrollAreaScrollbar,
} from '../../components/scroll-area/scroll-area'
import { ViewColumn } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrCard } from '../../components/card/card'
import { BrHeading } from '../../components/heading/heading'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrScrollArea } from '../../components/scroll-area/scroll-area'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const ORIENTATIONS: { label: string, value: BrScrollAreaOrientation }[] = [
	{ label: 'Horizontal', value: BrScrollArea.Orientation.Horizontal },
	{ label: 'Vertical', value: BrScrollArea.Orientation.Vertical },
]

const CONTROLS_MODES: { label: string, value: BrScrollAreaControls }[] = [
	{ label: 'Auto', value: BrScrollArea.Controls.Auto },
	{ label: 'Always', value: BrScrollArea.Controls.Always },
	{ label: 'Never', value: BrScrollArea.Controls.Never },
]

const PLACEMENTS: { label: string, value: BrScrollAreaControlsPlacement }[] = [
	{ label: 'Overlay', value: BrScrollArea.ControlsPlacement.Overlay },
	{ label: 'Inline', value: BrScrollArea.ControlsPlacement.Inline },
]

const SCROLLBARS: { label: string, value: BrScrollAreaScrollbar }[] = [
	{ label: 'Hidden', value: BrScrollArea.Scrollbar.Hidden },
	{ label: 'Thin', value: BrScrollArea.Scrollbar.Thin },
	{ label: 'Auto', value: BrScrollArea.Scrollbar.Auto },
]

const FILTER_TAGS = [
	'All Components',
	'Layout',
	'Typography',
	'Actions',
	'Form Controls',
	'Overlays',
	'Feedback',
	'Media',
	'Control Flow',
	'Routing',
	'Theming',
	'Accessibility',
]

/** Demo page definition for `BrScrollArea`. */
export const scrollAreaPage: DemoPage = {
	id: 'scroll-area',
	category: 'Layout',
	title: 'ScrollArea',
	subtitle: 'BrScrollArea',
	icon: ViewColumn,
	keywords: [
		'scroll',
		'scroll-area',
		'overflow',
		'horizontal',
		'vertical',
		'arrows',
		'fade',
		'strip',
		'rail',
		'layout',
	],
	description: 'Horizontal or vertical scroll wrapper (<div>) that shows overflow arrow '
		+ 'buttons when content exceeds its viewport, with optional edge fade masks and '
		+ 'overlay or inline control placement.',
	api: {
		importFrom: './components/scroll-area/scroll-area',
		exports: [
			'BrScrollArea',
			'type BrScrollAreaOrientation',
			'type BrScrollAreaControls',
			'type BrScrollAreaControlsPlacement',
			'type BrScrollAreaScrollbar',
			'type BrScrollAreaOverflowState',
			'type BrScrollAreaParts',
			'type BrScrollAreaOptions',
			'type BrScrollAreaDefaultOptions',
		],
		signatures: [
			'new BrScrollArea(options?: BrScrollAreaOptions, children?: OptionalComponentChildren)',
			'new BrScrollArea.Default(defaults: BrScrollAreaDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:scroll-area">',
		rootClass: 'br:scroll-area',
		stylesheet: 'src/components/scroll-area/scroll-area.scss',
	},
	example: [
		{
			title: 'Horizontal Tag Strip',
			code: [
				"import { BrButton } from './components/button/button'",
				"import { BrScrollArea } from './components/scroll-area/scroll-area'",
				'',
				'const tags = [\'All\', \'Layout\', \'Actions\', \'Forms\', \'Overlays\', \'Media\']',
				'',
				'const strip = new BrScrollArea({',
				'\tariaLabel: \'Category filters\',',
				'}, tags.map(label => new BrButton({ variant: [BrButton.Variant.Tonal] }, [label])))',
				'',
				'document.body.append(strip.element())',
			].join('\n'),
		},
		{
			title: 'Vertical Scroll List with Inline Controls',
			code: [
				"import { BrScrollArea } from './components/scroll-area/scroll-area'",
				'',
				'const list = new BrScrollArea({',
				'\torientation: BrScrollArea.Orientation.Vertical,',
				'\tcontrolsPlacement: BrScrollArea.ControlsPlacement.Inline,',
				'\tstyle: { height: \'14rem\' },',
				'}, items)',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Overflow-Driven Arrow Controls',
			paragraphs: [
				'BrScrollArea monitors its viewport and inner content with ResizeObserver, '
					+ 'MutationObserver, and passive scroll listeners. Start and end arrow buttons '
					+ 'reflect br:can-scroll-start and br:can-scroll-end so controls only appear '
					+ 'when content can actually scroll in that direction.',
				'Use overlay placement (default) for floating buttons over subtle edge fades '
					+ 'with zero layout shift, or inline placement to dock arrow buttons as flex '
					+ 'siblings outside the viewport.',
			],
		},
	],
	options: [
		{
			name: 'orientation',
			type: 'OptionalStateData<BrScrollAreaOrientation>',
			defaultValue: "'horizontal'",
			description: 'Scroll axis reflected to aria-orientation ("horizontal" or "vertical").',
		},
		{
			name: 'controls',
			type: 'OptionalStateData<BrScrollAreaControls>',
			defaultValue: "'auto'",
			description: 'Arrow visibility mode: "auto", "always" (disabled at edges), or "never".',
		},
		{
			name: 'controlsPlacement',
			type: 'OptionalStateData<BrScrollAreaControlsPlacement>',
			defaultValue: "'overlay'",
			description: 'Arrow placement: "overlay" (floating) or "inline" (flex siblings).',
		},
		{
			name: 'scrollbar',
			type: 'OptionalStateData<BrScrollAreaScrollbar>',
			defaultValue: "'hidden'",
			description: 'Native scrollbar preset: "hidden", "auto", or "thin".',
		},
		{
			name: 'fade',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Applies CSS mask-image edge fades on overflowing edges.',
		},
		{
			name: 'step',
			type: 'OptionalStateData<number>',
			defaultValue: '75% of viewport',
			description: 'Pixel scroll distance per arrow click.',
		},
		{
			name: 'wheelScroll',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Maps vertical wheel deltas to horizontal scrolling when horizontal.',
		},
		{
			name: 'smooth',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Uses smooth scroll behavior (respects reduced motion and BrConfig).',
		},
		{
			name: 'onOverflowChange',
			type: '(state: BrScrollAreaOverflowState) => unknown',
			description: 'Called when canScrollStart or canScrollEnd changes.',
		},
		{
			name: 'parts',
			type: 'BrScrollAreaParts',
			description: 'Element options for viewport, content, startControl, and endControl.',
		},
	],
	methods: [
		{
			name: 'scrollBy',
			signature: 'scrollBy(delta: number, smooth?: boolean)',
			returns: 'void',
			description: 'Scrolls by a logical pixel delta along the active axis (RTL-aware).',
		},
		{
			name: 'scrollTo',
			signature: 'scrollTo(offset: number, smooth?: boolean)',
			returns: 'void',
			description: 'Scrolls to a logical pixel offset from the start edge.',
		},
		{
			name: 'scrollToStart',
			signature: 'scrollToStart(smooth?: boolean)',
			returns: 'void',
			description: 'Scrolls to the start edge (left/top).',
		},
		{
			name: 'scrollToEnd',
			signature: 'scrollToEnd(smooth?: boolean)',
			returns: 'void',
			description: 'Scrolls to the end edge (right/bottom).',
		},
		{
			name: 'scrollPrevious',
			signature: 'scrollPrevious(smooth?: boolean)',
			returns: 'void',
			description: 'Scrolls one step toward the start edge.',
		},
		{
			name: 'scrollNext',
			signature: 'scrollNext(smooth?: boolean)',
			returns: 'void',
			description: 'Scrolls one step toward the end edge.',
		},
		{
			name: 'refresh',
			signature: 'refresh()',
			returns: 'void',
			description: 'Recalculates overflow metrics and updates root/control attributes.',
		},
	],
	constants: [
		{
			name: 'BrScrollArea.Orientation',
			entries: [
				{ key: 'Horizontal', value: "'horizontal'" },
				{ key: 'Vertical', value: "'vertical'" },
			],
		},
		{
			name: 'BrScrollArea.Controls',
			entries: [
				{ key: 'Auto', value: "'auto'" },
				{ key: 'Always', value: "'always'" },
				{ key: 'Never', value: "'never'" },
			],
		},
		{
			name: 'BrScrollArea.ControlsPlacement',
			entries: [
				{ key: 'Overlay', value: "'overlay'" },
				{ key: 'Inline', value: "'inline'" },
			],
		},
		{
			name: 'BrScrollArea.Scrollbar',
			entries: [
				{ key: 'Hidden', value: "'hidden'" },
				{ key: 'Auto', value: "'auto'" },
				{ key: 'Thin', value: "'thin'" },
			],
		},
		{
			name: 'BrScrollArea.CSSVars',
			entries: [
				{ key: 'Gap', value: "'--br-scroll-area-gap'", note: 'Default 0.5rem' },
				{ key: 'ControlSize', value: "'--br-scroll-area-control-size'", note: 'Default 2rem' },
				{ key: 'ControlOffset', value: "'--br-scroll-area-control-offset'", note: 'Default 0.25rem' },
				{ key: 'FadeSize', value: "'--br-scroll-area-fade-size'", note: 'Default 2.5rem' },
			],
		},
	],
	accessibility: {
		summary: 'Exposes scroll axis semantics, labeled arrow buttons, and reduced-motion-aware scrolling.',
		aria: [
			{ attr: 'aria-orientation', description: 'Set to "horizontal" or "vertical" on the root container.' },
			{ attr: 'aria-label', description: 'Applied to start/end arrow buttons ("Scroll left"/"Scroll right" or "Scroll up"/"Scroll down", customizable).' },
			{ attr: 'aria-hidden', description: 'Set to "true" with tabindex="-1" on inactive auto-mode arrow buttons, blurring if currently focused.' },
		],
	},
	related: ['toolbar', 'tabs', 'card'],
	render() {
		const orientation = new State<BrScrollAreaOrientation>(BrScrollArea.Orientation.Horizontal)
		const controls = new State<BrScrollAreaControls>(BrScrollArea.Controls.Auto)
		const placement = new State<BrScrollAreaControlsPlacement>(
			BrScrollArea.ControlsPlacement.Overlay
		)
		const scrollbar = new State<BrScrollAreaScrollbar>(BrScrollArea.Scrollbar.Hidden)
		const fade = new State(true)
		const wheelScroll = new State(true)

		const demoArea = new BrScrollArea({
			orientation,
			controls,
			controlsPlacement: placement,
			scrollbar,
			fade,
			wheelScroll,
			ariaLabel: 'Interactive scroll area',
			style: {
				width: State.computed<string | undefined>(() => (
					orientation.value === BrScrollArea.Orientation.Vertical ? '16rem' : '100%'
				)),
				height: State.computed<string | undefined>(() => (
					orientation.value === BrScrollArea.Orientation.Vertical ? '14rem' : undefined
				)),
			},
		}, FILTER_TAGS.map((tag, index) => (
			new BrCard({
				variant: BrCard.Variant.Outlined,
				style: {
					'flex-shrink': '0',
					padding: '0.75rem 1rem',
					'white-space': 'nowrap',
				},
			}, [
				new BrHeading({ level: BrHeading.Level.H6 }, [`${index + 1}. ${tag}`]),
			])
		)))

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [
					el('div', { style: { width: '100%', display: 'flex', 'flex-direction': 'column', gap: '0.75rem' } }, [
						demoArea,
						el('div', { style: { display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' } }, [
							new BrButton({
								variant: [BrButton.Variant.Outlined],
								size: BrButton.Size.Small,
								events: { click: () => demoArea.scrollToStart() },
							}, ['Scroll to Start']),
							new BrButton({
								variant: [BrButton.Variant.Outlined],
								size: BrButton.Size.Small,
								events: { click: () => demoArea.scrollToEnd() },
							}, ['Scroll to End']),
						]),
					]),
				],
				controls: [
					controlField('Orientation', ORIENTATIONS.map(item => (
						new BrRadioButton({
							name: 'scroll-area-orientation',
							value: item.value,
							checked: State.computed(() => orientation.value === item.value),
							events: { change: () => orientation.set(item.value) },
						}, [item.label])
					))),
					controlField('Controls', CONTROLS_MODES.map(item => (
						new BrRadioButton({
							name: 'scroll-area-controls',
							value: item.value,
							checked: State.computed(() => controls.value === item.value),
							events: { change: () => controls.set(item.value) },
						}, [item.label])
					))),
					controlField('Placement', PLACEMENTS.map(item => (
						new BrRadioButton({
							name: 'scroll-area-placement',
							value: item.value,
							checked: State.computed(() => placement.value === item.value),
							events: { change: () => placement.set(item.value) },
						}, [item.label])
					))),
					controlField('Scrollbar', SCROLLBARS.map(item => (
						new BrRadioButton({
							name: 'scroll-area-scrollbar',
							value: item.value,
							checked: State.computed(() => scrollbar.value === item.value),
							events: { change: () => scrollbar.set(item.value) },
						}, [item.label])
					))),
					new BrSwitch({ checked: fade }, ['Edge fade']),
					new BrSwitch({ checked: wheelScroll }, ['Wheel scroll (horizontal)']),
				],
			}),
		])
	},
}
