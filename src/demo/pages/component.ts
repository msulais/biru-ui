import type { OptionalStateData, StateData } from '../../utils/state'
import type { DemoPage } from '../types'
import { Add, Category, Delete, Refresh } from '../../enums/icons.enum'
import { Colors } from '../../enums/css-variables'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { codeTag, controlField, el, playground } from '../helpers'

/** Documentation and interactive lifecycle playground for `BrComponent` and `_utils.ts`. */
export const componentPage: DemoPage = {
	id: 'component',
	category: 'Foundations',
	title: 'Component Base',
	subtitle: 'BrComponent · ComponentArgs',
	icon: Category,
	keywords: [
		'BrComponent',
		'ComponentArgs',
		'lifecycle',
		'onCreate',
		'onRemove',
		'style',
		'effect',
		'events',
		'element',
		'nodes',
		'remove',
		'manageChildren',
		'renderChildren',
		'syncRange',
		'clearRange',
	],
	description: 'Lazy DOM component base class deferring node creation until `.element()` '
		+ 'or `.nodes()`, managing reactive inline styles, declarative DOM events, auto-tracked '
		+ 'effects, and teardown/reopen lifecycles.',
	api: {
		importFrom: './components/component',
		exports: ['BrComponent', 'type ComponentArgs'],
		signatures: [
			'new BrComponent<T extends Element | Text | Comment | DocumentFragment = Element>('
				+ 'element: () => T, args?: ComponentArgs<T>)',
		],
		domElement: 'Element | Text | Comment | DocumentFragment',
	},
	example: [
		{
			title: 'Custom BrComponent with Reactive Styles, Effect & Events',
			code: [
				"import { Colors } from './enums/css-variables'",
				"import { State } from './utils/state'",
				"import { BrComponent } from './components/component'",
				'',
				'const count = new State(0)',
				'',
				"const box = new BrComponent(() => document.createElement('div'), {",
				'\tstyle: {',
				"\t\tpadding: '0.75rem 1rem',",
				'\t\tborder: `1px solid rgb(${Colors.Accent})`,',
				"\t\t'border-radius': '0.25rem',",
				'\t\topacity: State.computed(() => count.value > 0 ? "1" : "0.75"),',
				'\t},',
				'\teffect: (ref) => {',
				'\t\tref.textContent = `Clicks: ${count.value}`',
				'\t},',
				'\tevents: {',
				'\t\tclick: () => count.set(v => v + 1),',
				'\t},',
				'\tonCreate: () => console.log("Created"),',
				'\tonRemove: () => console.log("Removed"),',
				'})',
				'',
				'document.body.append(box.element())',
				'// Later: box.remove() tears down DOM, styles, events, and effect',
			].join('\n'),
		},
		{
			title: 'Container Child Management · src/components/_utils.ts',
			description: 'Composite components use `manageChildren()` and `renderChildren()` '
				+ 'to track static or reactive child arrays and `State<BrComponent>` slots.',
			code: [
				"import type { OptionalStateData, StateData } from './utils/state'",
				"import type { State } from './utils/state'",
				"import { BrComponent } from './components/component'",
				"import { manageChildren, renderChildren } from './components/_utils'",
				'',
				'function createCard(children: OptionalStateData<StateData<BrComponent<any>>[]>) {',
				'\tconst refs: BrComponent<any>[] = []',
				'\tconst subs: (() => void)[] = []',
				'\tconst slotSubs = new Map<State<BrComponent<any>>, () => void>()',
				'\tlet root: HTMLDivElement | undefined',
				'',
				"\tconst card = new BrComponent(() => document.createElement('div'), {",
				'\t\tonCreate: (ref) => {',
				'\t\t\troot = ref',
				'\t\t\tmanageChildren(children, refs, subs, slotSubs, () => {',
				'\t\t\t\tif (root) { renderChildren(root, refs) }',
				'\t\t\t})',
				'\t\t\trenderChildren(ref, refs)',
				'\t\t},',
				'\t\tonRemove: () => {',
				'\t\t\troot = undefined',
				'\t\t\tsubs.forEach(fn => fn())',
				'\t\t\tsubs.length = 0',
				'\t\t\trefs.forEach(c => c.remove())',
				'\t\t\trefs.length = 0',
				'\t\t\tslotSubs.forEach(fn => fn())',
				'\t\t\tslotSubs.clear()',
				'\t\t},',
				'\t})',
				'\treturn card',
				'}',
			].join('\n'),
		},
	],
	guides: [
		{
			title: 'Lazy Instantiation & Reopenable Lifecycle',
			paragraphs: [
				'Constructing `new BrComponent(factory, args)` stores the factory without '
					+ 'touching the DOM. The node is created and cached on the first `.element()` '
					+ 'or `.nodes()` call, applying `style`, attaching `events`, invoking `onCreate` '
					+ 'listeners, and starting the auto-tracked `effect`.',
				'Calling `.remove()` runs `onRemove` hooks, removes managed inline style '
					+ 'properties, clears event listeners and `effect` subscriptions, detaches the '
					+ 'node, and clears the internal cache so a later `.element()` call cleanly '
					+ 'reinstantiates the component.',
			],
		},
		{
			title: 'Reactive Inline Style Bindings',
			paragraphs: [
				'Both `args.style` itself and individual CSS property entries accept `State` '
					+ 'instances. Setting a property value—or the entire `style` object—to `undefined` '
					+ 'automatically removes previously applied inline properties and releases stale '
					+ 'property subscriptions.',
			],
			callouts: [
				{
					variant: 'tip',
					title: 'Kebab-case CSS property names',
					text: 'Because `BrComponent` applies styles via `element.style.setProperty(key, val)`, '
						+ 'always write standard CSS property names such as `\'font-size\'` or '
						+ '`\'background-color\'` (as well as CSS custom properties like `--my-var`).',
				},
			],
		},
		{
			title: 'Shared Container & Range Utilities (`_utils.ts`)',
			table: {
				headers: ['Helper', 'Role'],
				rows: [
					['manageChildren()', 'Synchronizes static or `State`-wrapped child arrays and `State<BrComponent>` slots, removing displaced children'],
					['renderChildren()', 'Flattens child `.nodes()` and calls `container.replaceChildren(...)` so fragments mount seamlessly'],
					['syncRange()', 'Reconciles DOM nodes between `start` and `end` Comment markers without detaching unchanged in-place nodes'],
					['clearRange()', 'Removes leftover DOM nodes between `start` and `end` Comment markers during teardown'],
					['afterAnimations()', 'Resolves immediately or waits for `el.getAnimations()` before unmounting overlays (`BrPopover`, `BrDialog`, `BrDrawer`)'],
				],
			},
		},
	],
	options: [
		{
			name: 'style',
			type: 'OptionalStateData<Record<string, OptionalStateData<string>>>',
			description: 'Inline CSS property record applied to Element nodes; supports reactive record and property states.',
		},
		{
			name: 'effect',
			type: '(ref: T) => unknown',
			description: 'Auto-tracked `State.effect()` callback started on `.element()` and stopped on `.remove()`.',
		},
		{
			name: 'onCreate',
			type: '(ref: T) => unknown',
			description: 'Lifecycle callback invoked immediately after `.element()` creates the node and attaches events.',
		},
		{
			name: 'onRemove',
			type: '(ref: T) => unknown',
			description: 'Lifecycle callback invoked at the start of `.remove()` before styles and listeners are torn down.',
		},
		{
			name: 'events',
			type: '{ [K in keyof GlobalEventHandlersEventMap]?: (ev) => unknown }',
			description: 'Declarative DOM event map bound in `.element()` and detached automatically on `.remove()`.',
		},
	],
	methods: [
		{
			name: 'element',
			signature: 'component.element()',
			returns: 'T',
			description: 'Instantiates and caches the DOM node on first call, binding styles, events, hooks, and effect.',
		},
		{
			name: 'nodes',
			signature: 'component.nodes()',
			returns: 'Node[]',
			description: 'Returns all DOM nodes owned by the component (defaults to `[this.element()]`).',
		},
		{
			name: 'remove',
			signature: 'component.remove()',
			returns: 'void',
			description: 'Runs `onRemove`, removes managed styles, detaches the node, clears cache, and stops listeners/effect.',
		},
		{
			name: 'onCreate',
			signature: 'component.onCreate(fn: (ref: T) => unknown)',
			returns: '() => boolean',
			description: 'Registers an additional creation hook and returns an unsubscribe callback.',
		},
		{
			name: 'onRemove',
			signature: 'component.onRemove(fn: (ref: T) => unknown)',
			returns: '() => boolean',
			description: 'Registers an additional teardown hook and returns an unsubscribe callback.',
		},
	],
	related: ['state', 'default', 'fragment', 'theming', 'button'],
	render: () => {
		const mounted = new State(true)
		const highlighted = new State(true)
		const clicks = new State(0)
		const logs: string[] = []
		const logEntries = new State<string[]>([])
		let mountSequence = 0

		const pushLog = (entry: string) => {
			logs.push(entry)
			if (logs.length > 6) {
				logs.shift()
			}
			logEntries.set([...logs])
		}

		const sampleStyle = State.computed<Record<string, OptionalStateData<string>>>(() => (
			highlighted.value
				? {
					border: `2px solid rgb(${Colors.Accent})`,
					'background-color': `rgba(${Colors.Accent}, 0.1)`,
					'border-radius': '0.25rem',
					padding: '0.75rem 1rem',
					cursor: 'pointer',
				}
				: {
					border: `1px solid rgba(${Colors.OnSurface}, 0.25)`,
					'background-color': 'transparent',
					'border-radius': '0.25rem',
					padding: '0.75rem 1rem',
					cursor: 'pointer',
				}
		))

		const targetBox = new BrComponent(() => document.createElement('div'), {
			style: sampleStyle,
			onCreate: () => {
				mountSequence++
				pushLog(`onCreate #${mountSequence}`)
			},
			onRemove: () => {
				pushLog(`onRemove #${mountSequence}`)
			},
			effect: (ref) => {
				ref.textContent = `Interactive BrComponent (clicks: ${clicks.value})`
				pushLog(`effect -> clicks=${clicks.value}`)
			},
			events: {
				click: () => clicks.set(c => c + 1),
			},
		})

		const slotContainer = el(
			'div',
			State.computed<StateData<BrComponent<any>>[]>(() => (
				mounted.value ? [targetBox] : []
			)),
			{
				attrs: { 'data-demo': 'row-wrap' },
			}
		)

		const mountOrReopen = () => {
			mounted.set(true)
		}

		const unmountBox = () => {
			mounted.set(false)
		}

		const logView = el('div', [
			codeTag(State.computed(() => (
				logEntries.value.join(' → ') || 'No events yet'
			))),
		], {
			attrs: { 'data-demo': 'event-log' },
		})

		return el('div', [
			playground({
				preview: [slotContainer, logView],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`mounted=${mounted.value} • clicks=${clicks.value} • `
							+ `highlighted=${highlighted.value}`
						))),
					]),
				],
				controls: [
					controlField('Lifecycle', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							size: BrButton.Size.Small,
							events: { click: mountOrReopen },
						}, [new BrIcon(Refresh), new BrText('Mount / Reopen')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: unmountBox },
						}, [new BrIcon(Delete), new BrText('Remove (.remove())')]),
					]),
					controlField('Reactive Args', [
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							size: BrButton.Size.Small,
							events: { click: () => clicks.set(c => c + 1) },
						}, [new BrIcon(Add), new BrText('Increment state')]),
						new BrSwitch({
							name: 'demo-comp-style',
							checked: highlighted,
						}, [new BrText('Accent reactive style')]),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				targetBox.remove()
			},
		})
	},
}
