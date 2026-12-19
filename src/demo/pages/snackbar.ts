import type { DemoPage } from '../types'
import type {
	BrSnackBarPosition,
	BrSnackBarRole,
	BrSnackBarVariant,
} from '../../components/snackbar/snackbar'
import { Info, Notifications } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrIcon } from '../../components/icon/icon'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSlider } from '../../components/slider/slider'
import { BrSnackBar } from '../../components/snackbar/snackbar'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const POSITION_OPTIONS: { label: string, value: BrSnackBarPosition }[] = [
	{ label: 'Top Left', value: BrSnackBar.Position.TopLeft },
	{ label: 'Top Center', value: BrSnackBar.Position.TopCenter },
	{ label: 'Top Right', value: BrSnackBar.Position.TopRight },
	{ label: 'Bottom Left', value: BrSnackBar.Position.BottomLeft },
	{ label: 'Bottom Center', value: BrSnackBar.Position.BottomCenter },
	{ label: 'Bottom Right', value: BrSnackBar.Position.BottomRight },
]

const VARIANT_OPTIONS: { label: string, value: BrSnackBarVariant }[] = [
	{ label: 'Default', value: BrSnackBar.Variant.Default },
	{ label: 'Accent', value: BrSnackBar.Variant.Accent },
	{ label: 'Error', value: BrSnackBar.Variant.Error },
]

const ROLE_OPTIONS: { label: string, value: BrSnackBarRole }[] = [
	{ label: 'Status (polite)', value: BrSnackBar.Role.Status },
	{ label: 'Alert (assertive)', value: BrSnackBar.Role.Alert },
]

/** Demo page definition for `BrSnackBar`. */
export const snackbarPage: DemoPage = {
	id: 'snackbar',
	category: 'Feedback',
	title: 'SnackBar',
	subtitle: 'BrSnackBar',
	icon: Notifications,
	keywords: [
		'snackbar',
		'toast',
		'notification',
		'feedback',
		'status',
		'alert',
		'stack',
		'queue',
	],
	description: 'Transient feedback snackbar rendered in a top-layer stack host with '
		+ 'maxVisible queueing, auto-dismiss timers, hover/focus pause, and a built-in close button.',
	api: {
		importFrom: './components/snackbar/snackbar',
		exports: [
			'BrSnackBar',
			'type BrSnackBarOptions',
			'type BrSnackBarParts',
			'type BrSnackBarOpenOptions',
			'type BrSnackBarPosition',
			'type BrSnackBarVariant',
			'type BrSnackBarRole',
			'type BrSnackBarDefaultOptions',
		],
		signatures: [
			'new BrSnackBar(options: BrSnackBarOptions, children?: OptionalComponentChildren)',
			'snackbar.open(): Promise<string>',
			'BrSnackBar.dismissAll(returnValue?: string): void',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:snackbar" role="status"> > [leading] + <section> + [<footer>]',
		rootClass: 'br:snackbar',
		stylesheet: 'src/components/snackbar/snackbar.scss',
	},
	example: [
		"import { BrButton } from './components/button/button'",
		"import { BrSnackBar } from './components/snackbar/snackbar'",
		'',
		'const snackbar: BrSnackBar = new BrSnackBar({',
		'\tposition: BrSnackBar.Position.BottomCenter,',
		'\tduration: 4000,',
		'\tactions: [',
		'\t\tnew BrButton({',
		"\t\t\tevents: { click: () => snackbar.close('undo') },",
		"\t\t}, ['Undo']),",
		'\t],',
		"}, ['Item moved to trash'])",
		'',
		'const result = await snackbar.open()',
		'console.log(result)',
	].join('\n'),
	guides: [
		{
			title: 'Stacked Top-Layer Hosts & Queueing',
			paragraphs: [
				'Mount `snackbar` in your component tree and call `snackbar.open()` (or toggle `open` `State`) to mount it into a shared '
					+ '`popover="manual"` host for its `position` inside the active `BrConfig`. Up to '
					+ '`maxVisible` snackbars (default `3`) display simultaneously per position; excess '
					+ 'snackbars queue automatically and promote as earlier ones close.',
				'Each snackbar includes a built-in close button by default (`dismissible: true`), '
					+ 'pauses its auto-dismiss timer on pointer hover or keyboard focus (`pauseOnHover: true`), '
					+ 'and resolves `snackbar.open()` with its `returnValue` (`\'timeout\'`, '
					+ '`\'dismiss\'`, `\'escape\'`, or any custom value passed to `.close(value)`).',
			],
		},
	],
	inheritsArgs: "BrElementOptions<'div'>",
	options: [
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Reactive two-way open state synchronized with show() and close().',
		},
		{
			name: 'duration',
			type: 'OptionalStateData<number>',
			defaultValue: '4000',
			description: 'Auto-dismiss delay in milliseconds; 0 or Infinity keeps the snackbar open.',
		},
		{
			name: 'pauseOnHover',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Pauses the auto-dismiss timer while hovered or containing keyboard focus.',
		},
		{
			name: 'position',
			type: 'OptionalStateData<BrSnackBarPosition>',
			defaultValue: "'bottom-center'",
			description: 'Viewport stack anchor preset (top/bottom + left/center/right).',
		},
		{
			name: 'variant',
			type: 'OptionalStateData<BrSnackBarVariant>',
			defaultValue: "'default'",
			description: "Surface styling preset ('default', 'accent', or 'error').",
		},
		{
			name: 'dismissible',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'true',
			description: 'Renders the built-in close icon button and enables Escape dismissal.',
		},
		{
			name: 'closeLabel',
			type: 'OptionalStateData<string>',
			defaultValue: "'Dismiss'",
			description: 'Accessible aria-label for the built-in close button.',
		},
		{
			name: 'maxVisible',
			type: 'OptionalStateData<number>',
			defaultValue: '3',
			description: 'Maximum concurrently visible snackbars in the position stack before queueing.',
		},
		{
			name: 'role',
			type: 'OptionalStateData<BrSnackBarRole>',
			defaultValue: "'status'",
			description: "ARIA live-region role ('status' -> polite, 'alert' -> assertive).",
		},
		{
			name: 'leading / actions',
			type: 'OptionalComponentChildren',
			description: 'Optional leading slot (e.g. icon) and trailing action buttons.',
		},
		{
			name: 'parts',
			type: 'BrSnackBarParts',
			description: 'Element options for internal leading, content, actions, footer, and close parts.',
		},
	],
	methods: [
		{ name: 'show', signature: 'snackbar.show()', returns: 'void', description: 'Opens the snackbar and starts its auto-dismiss timer.' },
		{ name: 'close', signature: 'snackbar.close(returnValue?)', returns: 'void', description: 'Closes the snackbar and records returnValue.' },
		{ name: 'toggle', signature: 'snackbar.toggle(force?)', returns: 'boolean', description: 'Toggles open state and returns the new state.' },
		{ name: 'pause / resume', signature: 'snackbar.pause()', returns: 'void', description: 'Pauses or resumes the active auto-dismiss timer.' },
		{ name: 'open', signature: 'snackbar.open()', returns: 'Promise<string>', description: 'Mounts into the stack host, opens, waits for exit animation, unmounts, and resolves with returnValue.' },
		{ name: 'BrSnackBar.dismissAll', signature: 'BrSnackBar.dismissAll(returnValue?)', returns: 'void', description: 'Closes all open and queued snackbars.' },
	],
	constants: [
		{
			name: 'BrSnackBar.Classes & Attributes',
			entries: [
				{ key: 'Classes.SnackBar / Classes.Host', value: "'br:snackbar' | 'br:snackbar-host'" },
				{ key: 'Attributes.Open', value: "'br:open'" },
				{ key: 'Attributes.Position', value: "'br:position'" },
				{ key: 'Attributes.Variant', value: "'br:variant'" },
			],
		},
		{
			name: 'BrSnackBar.Position',
			entries: [
				{ key: 'TopLeft / TopCenter / TopRight', value: "'top-left' | 'top-center' | 'top-right'" },
				{ key: 'BottomLeft / BottomCenter / BottomRight', value: "'bottom-left' | 'bottom-center' | 'bottom-right'" },
			],
		},
		{
			name: 'BrSnackBar.Variant & Role',
			entries: [
				{ key: 'Variant.Default / Accent / Error', value: "'default' | 'accent' | 'error'" },
				{ key: 'Role.Status / Alert', value: "'status' | 'alert'" },
			],
		},
	],
	related: ['dialog', 'drawer', 'popover', 'linear-progress-indicator'],
	render: () => {
		const position = new State<BrSnackBarPosition>(BrSnackBar.Position.BottomCenter)
		const variant = new State<BrSnackBarVariant>(BrSnackBar.Variant.Default)
		const role = new State<BrSnackBarRole>(BrSnackBar.Role.Status)
		const dismissible = new State(true)
		const pauseOnHover = new State(true)
		const withAction = new State(true)
		const withIcon = new State(true)
		const duration = new State(4000)
		const maxVisible = new State(3)
		const lastResult = new State('none')
		let counter = 0

		const activeBars = new State<BrSnackBar[]>([])
		const openOne = async () => {
			counter++
			const id = counter
			const bar: BrSnackBar = new BrSnackBar({
				position: position.value,
				variant: variant.value,
				role: role.value,
				dismissible: dismissible.value,
				pauseOnHover: pauseOnHover.value,
				duration: duration.value,
				maxVisible: maxVisible.value,
				leading: withIcon.value ? [new BrIcon(Info)] : undefined,
				actions: withAction.value
					? [
						new BrButton({
							events: { click: () => bar.close('undo') },
						}, ['Undo']),
					]
					: undefined,
			}, [`Notification #${id}: changes saved.`])

			activeBars.set(prev => [...prev, bar])
			const result = await bar.open()
			activeBars.set(prev => prev.filter(item => item !== bar))
			lastResult.set(`#${id} -> "${result}"`)
		}

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			el('div', { style: { display: 'contents' } }, activeBars),
			playground({
				preview: [
					el('div', { style: { display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' } }, [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: () => void openOne() },
						}, ['Open SnackBar']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: {
								click: () => {
									void openOne()
									void openOne()
									void openOne()
									void openOne()
								},
							},
						}, ['Open 4 (Test Stack)']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => BrSnackBar.dismissAll('dismiss-all') },
						}, ['Dismiss All']),
					]),
					el('p', {
						style: {
							'font-size': 'var(--br-config-font-size-xs)',
							opacity: '0.75',
						},
					}, [State.computed(() => `Last result: ${lastResult.value}`)]),
				],
				controls: [
					controlField('Position', [
						el('div', { style: { display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' } },
							POSITION_OPTIONS.map((opt) => new BrRadioButton({
								name: 'snackbar-pos',
								value: opt.value,
								checked: State.computed(() => position.value === opt.value),
								events: { change: () => position.set(opt.value) },
							}, [opt.label]))
						),
					]),
					controlField('Variant', [
						el('div', { style: { display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' } },
							VARIANT_OPTIONS.map((opt) => new BrRadioButton({
								name: 'snackbar-variant',
								value: opt.value,
								checked: State.computed(() => variant.value === opt.value),
								events: { change: () => variant.set(opt.value) },
							}, [opt.label]))
						),
					]),
					controlField('Role', [
						el('div', { style: { display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' } },
							ROLE_OPTIONS.map((opt) => new BrRadioButton({
								name: 'snackbar-role',
								value: opt.value,
								checked: State.computed(() => role.value === opt.value),
								events: { change: () => role.set(opt.value) },
							}, [opt.label]))
						),
					]),
					controlField('Duration (ms)', [
						new BrSlider({ min: 0, max: 10000, step: 500, value: duration }),
						el('span', { style: { 'font-size': 'var(--br-config-font-size-xs)' } }, [
							State.computed(() => `${duration.value}ms`),
						]),
					]),
					controlField('Max Visible', [
						new BrSlider({ min: 1, max: 6, step: 1, value: maxVisible }),
						el('span', { style: { 'font-size': 'var(--br-config-font-size-xs)' } }, [
							State.computed(() => `${maxVisible.value}`),
						]),
					]),
					controlField('Options', [
						el('div', { style: { display: 'flex', 'flex-wrap': 'wrap', gap: '0.75rem' } }, [
							new BrSwitch({ checked: dismissible }, ['Dismissible']),
							new BrSwitch({ checked: pauseOnHover }, ['Pause on hover']),
							new BrSwitch({ checked: withAction }, ['Action button']),
							new BrSwitch({ checked: withIcon }, ['Leading icon']),
						]),
					]),
				],
			}),
		])
	},
}
