import type { DemoPage } from '../types'
import { Animation } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrCard } from '../../components/card/card'
import { BrElement } from '../../components/element/element'
import { BrInput } from '../../components/input/input'
import { BrSwitch } from '../../components/switch/switch'
import {
	BrTransition,
	type BrTransitionMode,
	type BrTransitionPreset,
} from '../../components/transition/transition'
import { codeTag, controlField, el, playground, sectionBlock } from '../helpers'

const PRESET_CHOICES: readonly { label: string, value: BrTransitionPreset }[] = [
	{ label: 'Fade', value: BrTransition.Preset.Fade },
	{ label: 'Scale', value: BrTransition.Preset.Scale },
	{ label: 'Slide Up', value: BrTransition.Preset.SlideUp },
	{ label: 'Slide Down', value: BrTransition.Preset.SlideDown },
	{ label: 'Slide Left', value: BrTransition.Preset.SlideLeft },
	{ label: 'Slide Right', value: BrTransition.Preset.SlideRight },
	{ label: 'Collapse', value: BrTransition.Preset.Collapse },
]

const MODE_CHOICES: readonly { label: string, value: BrTransitionMode }[] = [
	{ label: 'Simultaneous', value: BrTransition.Mode.Simultaneous },
	{ label: 'Out-In', value: BrTransition.Mode.OutIn },
	{ label: 'In-Out', value: BrTransition.Mode.InOut },
]

const STEP_CARDS = [
	{
		id: 'overview',
		title: '1. Overview',
		body: 'Comment-anchored transitions animate child elements directly without adding wrapper nodes.',
	},
	{
		id: 'details',
		title: '2. Details',
		body: 'Built-in presets respect BrConfig motion tokens and automatically collapse to 0s when animations are off.',
	},
	{
		id: 'review',
		title: '3. Review',
		body: 'Coordinate branch swaps with simultaneous, out-in, or in-out modes, or plug in custom CSS and WAAPI hooks.',
	},
] as const

/** Demo page definition for `BrTransition`. */
export const transitionPage: DemoPage = {
	id: 'transition',
	category: 'Control Flow',
	title: 'Transition',
	subtitle: 'BrTransition',
	icon: Animation,
	keywords: [
		'transition',
		'animation',
		'motion',
		'fade',
		'scale',
		'slide',
		'collapse',
		'enter',
		'leave',
		'out-in',
		'in-out',
		'keepMounted',
		'waapi',
	],
	description: 'Comment-anchored enter, leave, and branch-switch transitions with built-in '
		+ 'presets, JS-measured collapse, switch modes, keepMounted, WAAPI hooks, and scoped defaults.',
	api: {
		importFrom: './components/transition/transition',
		exports: [
			'BrTransition',
			'type BrTransitionOptions',
			'type BrTransitionDefaultOptions',
			'type BrTransitionPreset',
			'type BrTransitionMode',
			'type BrTransitionAxis',
			'type BrTransitionPhase',
			'type BrTransitionHook',
			'type BrTransitionHookResult',
			'type BrTransitionChildren',
			'type BrTransitionFallback',
		],
		signatures: [
			'new BrTransition(options?: BrTransitionOptions, children?: BrTransitionChildren)',
			'new BrTransition.Default(defaults: ScopedDefaultOptions<BrTransitionDefaultOptions>, options, children)',
		],
		extends: 'BrComponent<DocumentFragment>',
		extendsPageId: 'component',
		domElement: '<!-- br:transition --> ... <!-- /br:transition -->',
	},
	example: [
		{
			title: 'Conditional preset',
			description: 'Lazily mounts children when `when` becomes truthy and waits for the leave transition before unmounting.',
			code: [
				"import { State, BrCard, BrTransition } from '@biru/biru-ui'",
				'',
				'const open = new State(true)',
				'',
				'const panel = new BrTransition({',
				'\twhen: open,',
				'\tpreset: BrTransition.Preset.SlideUp,',
				'}, () => [',
				'\tnew BrCard({}, [\'Animated panel content\']),',
				'])',
			].join('\n'),
		},
		{
			title: 'Keyed branch switch (out-in)',
			description: 'Waits for the current branch to finish leaving before mounting and entering the next keyed branch.',
			code: [
				"import { State, BrElement, BrTransition } from '@biru/biru-ui'",
				'',
				"const step = new State('overview')",
				'',
				'const switcher = new BrTransition({',
				'\tkey: step,',
				'\tmode: BrTransition.Mode.OutIn,',
				'\tpreset: BrTransition.Preset.Fade,',
				'}, () => [',
				'\tnew BrElement(\'p\', {}, [`Active step: ${step.value}`]),',
				'])',
			].join('\n'),
		},
		{
			title: 'Collapse & keepMounted',
			description: 'Smoothly measures scrollHeight for zero-wrapper accordion motion while optionally preserving inner DOM state.',
			code: [
				"import { State, BrElement, BrTransition } from '@biru/biru-ui'",
				'',
				'const expanded = new State(false)',
				'',
				'const section = new BrTransition({',
				'\twhen: expanded,',
				'\tpreset: BrTransition.Preset.Collapse,',
				'\tkeepMounted: true,',
				'}, () => [',
				'\tnew BrElement(\'div\', {}, [\'Collapsible content\']),',
				'])',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Zero-Wrapper Architecture & Motion Tokens',
			paragraphs: [
				'`BrTransition` anchors its output between `<!-- br:transition -->` and `<!-- /br:transition -->` '
					+ 'comment markers, applying `[br:transition]` and `[br:transition-phase]` attributes directly to '
					+ 'the transitioning child element(s) so CSS direct-child combinators (`>`), flex, grid, and table layouts stay intact.',
				'All built-in presets inherit `var(--br-config-duration-transition)` and `.br:config`\'s spring timing '
					+ 'function, automatically honoring `BrConfig`\'s `animation` mode (`on`, `off`, `system`) and `prefers-reduced-motion`.',
			],
		},
		{
			title: 'Switch Modes & Custom WAAPI Hooks',
			paragraphs: [
				'When replacing an active branch (via `key`, `fallback`, or a reactive child `State`), choose `mode`: '
					+ '`simultaneous` (default, crossfade), `out-in` (wait for leave to finish before mounting the next branch), '
					+ 'or `in-out` (enter the new branch before leaving the old one).',
				'For custom motion, set `preset: BrTransition.Preset.None` and return a `Promise` or Web `Animation` '
					+ '(from `el.animate(...)`) in `onEnter` / `onLeave`. Returning an `Animation` automatically cancels it on rapid interruption or teardown.',
			],
		},
	],
	inheritsArgs: 'BrFragmentOptions',
	options: [
		{
			name: 'when',
			type: 'OptionalStateData<unknown>',
			description: 'Optional condition evaluated by JS truthiness. When omitted, children stay active and animate on `appear`, `key`, or reactive child swaps.',
		},
		{
			name: 'key',
			type: 'OptionalStateData<unknown>',
			description: 'Reactive identity key; changing its value (`!Object.is`) transitions out the old branch and mounts a fresh one.',
		},
		{
			name: 'fallback',
			type: 'BrTransitionFallback',
			description: 'Optional branch rendered when `when` is falsy.',
		},
		{
			name: 'preset',
			type: 'OptionalStateData<BrTransitionPreset>',
			defaultValue: "'fade'",
			description: 'Built-in preset (`fade`, `scale`, `slide-up`, `slide-down`, `slide-left`, `slide-right`, `collapse`, `none`).',
		},
		{
			name: 'mode',
			type: 'OptionalStateData<BrTransitionMode>',
			defaultValue: "'simultaneous'",
			description: 'Branch switch coordination (`simultaneous`, `out-in`, `in-out`).',
		},
		{
			name: 'axis',
			type: 'OptionalStateData<BrTransitionAxis>',
			defaultValue: "'vertical'",
			description: 'Measured dimension for the `collapse` preset (`vertical` height or `horizontal` width).',
		},
		{
			name: 'appear',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Runs the enter transition on initial mount when `true`.',
		},
		{
			name: 'keepMounted',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Toggles the `hidden` attribute after leave instead of unmounting, preserving inner DOM state.',
		},
		{
			name: 'duration / delay / easing',
			type: 'OptionalStateData<number | string>',
			description: 'Per-instance overrides for transition duration (ms or CSS time), delay, and timing function.',
		},
		{
			name: 'distance / scale',
			type: 'OptionalStateData<string | number>',
			description: 'Custom slide offset (e.g. `1rem`) or starting scale (e.g. `0.9`) for `slide-*` and `scale` presets.',
		},
		{
			name: 'onBeforeEnter / onEnter / onAfterEnter',
			type: 'BrTransitionHook',
			description: 'Enter lifecycle hooks; returning a `Promise` or `Animation` from `onEnter` delays completion until settled.',
		},
		{
			name: 'onBeforeLeave / onLeave / onAfterLeave',
			type: 'BrTransitionHook',
			description: 'Leave lifecycle hooks; returning a `Promise` or `Animation` from `onLeave` delays unmount/hide until settled.',
		},
	],
	methods: [
		{ name: 'element / nodes', signature: 'tr.element() / tr.nodes()', returns: 'DocumentFragment / Node[]', description: 'Lazily creates comment markers and mounts the initial active branch.' },
		{ name: 'remove', signature: 'tr.remove()', returns: 'void', description: 'Cancels active animations, unsubscribes triggers, and tears down active and leaving branches cleanly.' },
	],
	constants: [
		{
			name: 'BrTransition.Preset',
			entries: [
				{ key: 'Fade', value: "'fade'" },
				{ key: 'Scale', value: "'scale'" },
				{ key: 'SlideUp', value: "'slide-up'" },
				{ key: 'SlideDown', value: "'slide-down'" },
				{ key: 'SlideLeft', value: "'slide-left'" },
				{ key: 'SlideRight', value: "'slide-right'" },
				{ key: 'Collapse', value: "'collapse'" },
				{ key: 'None', value: "'none'" },
			],
		},
		{
			name: 'BrTransition.Mode',
			entries: [
				{ key: 'Simultaneous', value: "'simultaneous'" },
				{ key: 'OutIn', value: "'out-in'" },
				{ key: 'InOut', value: "'in-out'" },
			],
		},
		{
			name: 'BrTransition.Axis',
			entries: [
				{ key: 'Vertical', value: "'vertical'" },
				{ key: 'Horizontal', value: "'horizontal'" },
			],
		},
		{
			name: 'BrTransition.Phase',
			entries: [
				{ key: 'EnterFrom', value: "'enter-from'" },
				{ key: 'EnterActive', value: "'enter-active'" },
				{ key: 'LeaveFrom', value: "'leave-from'" },
				{ key: 'LeaveActive', value: "'leave-active'" },
			],
		},
	],
	related: ['if', 'fragment', 'for', 'config', 'default'],
	render: () => {
		const visible = new State(true)
		const preset = new State<BrTransitionPreset>(BrTransition.Preset.Fade)
		const keepMounted = new State(false)
		const mountCount = new State(0)
		const note = new State('')

		const conditionalTr = new BrTransition({
			when: visible,
			preset,
			keepMounted,
		}, () => {
			mountCount.set(mountCount.value + 1)
			const currentMount = mountCount.value
			return [
				new BrCard({
					variant: BrCard.Variant.Outlined,
					style: { maxWidth: '28rem', width: '100%' },
				}, [
					el('div', { attrs: { 'data-demo': 'stack' } }, [
						el('div', { attrs: { 'data-demo': 'pill-row' } }, [
							codeTag(State.computed(() => `preset="${preset.value}"`)),
							codeTag(`mount #${currentMount}`),
						]),
						new BrElement('p', {}, [
							'Toggle visibility with keepMounted on or off to see DOM state preserved vs. freshly remounted.',
						]),
						new BrInput({
							placeholder: 'Type here to test keepMounted...',
							value: note,
						}),
					]),
				]),
			]
		})

		const presetButtons = PRESET_CHOICES.map(choice => (
			new BrButton({
				variant: [BrButton.Variant.Outlined],
				size: BrButton.Size.Small,
				effect: (ref) => {
					ref.setAttribute('aria-pressed', preset.value === choice.value ? 'true' : 'false')
				},
				events: {
					click: () => preset.set(choice.value),
				},
			}, [choice.label])
		))

		// Keyed switch playground
		const activeStep = new State<number>(0)
		const switchMode = new State<BrTransitionMode>(BrTransition.Mode.OutIn)
		const switchPreset = new State<BrTransitionPreset>(BrTransition.Preset.SlideUp)

		const switchTr = new BrTransition({
			key: activeStep,
			mode: switchMode,
			preset: switchPreset,
		}, () => {
			const step = STEP_CARDS[activeStep.value] ?? STEP_CARDS[0]
			return [
				new BrCard({
					variant: BrCard.Variant.Elevated,
					style: { maxWidth: '28rem', width: '100%' },
				}, [
					el('div', { attrs: { 'data-demo': 'stack' } }, [
						new BrElement('strong', {}, [step.title]),
						new BrElement('p', {}, [step.body]),
					]),
				]),
			]
		})

		const stepButtons = STEP_CARDS.map((step, idx) => (
			new BrButton({
				variant: [BrButton.Variant.Outlined],
				size: BrButton.Size.Small,
				effect: (ref) => {
					ref.setAttribute('aria-pressed', activeStep.value === idx ? 'true' : 'false')
				},
				events: {
					click: () => activeStep.set(idx),
				},
			}, [step.title])
		))

		const modeButtons = MODE_CHOICES.map(choice => (
			new BrButton({
				variant: [BrButton.Variant.Outlined],
				size: BrButton.Size.Small,
				effect: (ref) => {
					ref.setAttribute('aria-pressed', switchMode.value === choice.value ? 'true' : 'false')
				},
				events: {
					click: () => switchMode.set(choice.value),
				},
			}, [choice.label])
		))

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [
					el('div', {
						style: {
							alignItems: 'center',
							display: 'flex',
							justifyContent: 'center',
							minHeight: '9rem',
							width: '100%',
						},
					}, [conditionalTr]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`when=${visible.value} • preset=${preset.value}`
							+ ` • keepMounted=${keepMounted.value} • mounts=${mountCount.value}`
						)),
					]),
				],
				controls: [
					controlField('Visibility', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: {
								click: () => visible.set(!visible.value),
							},
						}, [State.computed(() => visible.value ? 'Hide panel' : 'Show panel')]),
						new BrSwitch({
							name: 'demo-transition-keep-mounted',
							checked: keepMounted,
						}, ['keepMounted']),
					]),
					controlField('Preset', presetButtons),
				],
			}),
			sectionBlock(
				'Keyed Branch Switch',
				[
					new BrElement('p', {}, [
						'Switch between keyed views using simultaneous, out-in, or in-out coordination.',
					]),
					playground({
						preview: [
							el('div', {
								style: {
									alignItems: 'center',
									display: 'flex',
									justifyContent: 'center',
									minHeight: '7rem',
									width: '100%',
								},
							}, [switchTr]),
						],
						status: [
							new BrElement('p', {}, [
								State.computed(() => (
									`key=${STEP_CARDS[activeStep.value]?.id ?? 'overview'}`
									+ ` • mode=${switchMode.value} • preset=${switchPreset.value}`
								)),
							]),
						],
						controls: [
							controlField('Active Step (key)', stepButtons),
							controlField('Switch Mode', modeButtons),
						],
					}),
				]
			),
		])
	},
}
