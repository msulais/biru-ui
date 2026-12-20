import type { DemoPage } from '../types'
import { Add, Category, Delete, Refresh } from '../../enums/icons.enum'
import { BrConfig } from '../../components/config/config'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrComponent } from '../../components/component/component'
import { BrIcon } from '../../components/icon/icon'
import { BrSwitch } from '../../components/switch/switch'
import { codeTag, controlField, el, playground } from '../helpers'
import { BrElement } from '../../components/element/element'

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
		'ref',
		'onCreate',
		'onRemove',
		'effect',
		'element',
		'elementIfConnected',
		'nodes',
		'remove',
		'manageChildren',
		'renderChildren',
		'syncRange',
		'clearRange',
	],
	description: 'Node-agnostic lazy DOM component base class deferring node creation until '
		+ '`.element()` or `.nodes()`, managing callback refs, auto-tracked effects, and '
		+ 'teardown/reopen lifecycles.',
	api: {
		importFrom: './components/component/component',
		exports: ['BrComponent', 'type ComponentArgs'],
		signatures: [
			'new BrComponent<T extends Element | Text | Comment | DocumentFragment = Element>('
				+ 'element: () => T, args?: ComponentArgs<T>)',
		],
		domElement: 'Element | Text | Comment | DocumentFragment',
	},
	example: [
		{
			title: 'Custom BrComponent with Ref, Effect & Lifecycle Hooks',
			code: [
				"import { State } from './utils/state'",
				"import { BrComponent } from './components/component/component'",
				'',
				'const count = new State(0)',
				'',
				"const text = new BrComponent(() => document.createTextNode(''), {",
				'\tref: (node) => console.log("Mounted node:", node),',
				'\teffect: (node) => {',
				'\t\tnode.textContent = `Count: ${count.value}`',
				'\t},',
				'\tonCreate: () => console.log("Created"),',
				'\tonRemove: () => console.log("Removed"),',
				'})',
				'',
				'document.body.append(text.element())',
				'// Later: text.remove() detaches the node, stops effect, and calls ref(undefined)',
			].join('\n'),
		},
		{
			title: 'Container Child Management · src/components/_utils.ts',
			description: 'Composite components use `manageChildren()` and `renderChildren()` '
				+ 'to track static or reactive child arrays and `State<BrComponent>` slots.',
			code: [
				"import type { OptionalStateData, StateData } from './utils/state'",
				"import type { State } from './utils/state'",
				"import { BrComponent } from './components/component/component'",
				"import { manageChildren, renderChildren } from './components/_utils'",
				'',
				'function createCard(children: OptionalComponentChildren) {',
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
					+ 'or `.nodes()` call, invoking `onCreate` listeners, calling `ref(node)`, '
					+ 'and starting the auto-tracked `effect`.',
				'Calling `.remove()` runs `onRemove` hooks, detaches the node, clears the '
					+ 'internal cache, stops the `effect`, and invokes `ref(undefined)` so a later '
					+ '`.element()` call cleanly reinstantiates the component. For HTML/SVG elements '
					+ 'with reactive `style`, `events`, `className`, and `attributes`, use `BrElement`.',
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
			name: 'ref',
			type: '(e: T | undefined) => unknown',
			description: 'Callback ref invoked with the created node after `onCreate` (before `effect`), and with `undefined` on `.remove()`.',
		},
		{
			name: 'effect',
			type: '(ref: T) => unknown',
			description: 'Auto-tracked `State.effect()` callback started on `.element()` and stopped on `.remove()`.',
		},
		{
			name: 'onCreate',
			type: '(ref: T) => unknown',
			description: 'Lifecycle callback invoked immediately after `.element()` creates the node.',
		},
		{
			name: 'onRemove',
			type: '(ref: T) => unknown',
			description: 'Lifecycle callback invoked at the start of `.remove()` before the node is detached.',
		},
	],
	methods: [
		{
			name: 'element',
			signature: 'component.element()',
			returns: 'T',
			description: 'Instantiates and caches the DOM node on first call, running `onCreate`, `ref`, and `effect`.',
		},
		{
			name: 'elementIfConnected',
			signature: 'component.elementIfConnected()',
			returns: 'T | undefined',
			description: 'Returns the cached DOM node only if it has already been created and is connected (`isConnected === true`), without triggering lazy creation.',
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
			description: 'Runs `onRemove`, detaches the node, clears cache, stops `effect`, and calls `ref(undefined)`.',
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
	related: ['element', 'state', 'default', 'fragment', 'theming', 'button'],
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

		const targetBox = new BrComponent(() => document.createElement('div'), {
			onCreate: () => {
				mountSequence++
				pushLog(`onCreate #${mountSequence}`)
			},
			onRemove: () => {
				pushLog(`onRemove #${mountSequence}`)
			},
			effect: (ref) => {
				ref.style.border = highlighted.value
					? `2px solid rgb(${BrConfig.Tokens.Colors.Accent})`
					: `1px solid rgba(${BrConfig.Tokens.Colors.OnSurface}, 0.25)`
				ref.style.backgroundColor = highlighted.value
					? `rgba(${BrConfig.Tokens.Colors.Accent}, 0.1)`
					: 'transparent'
				ref.style.borderRadius = '0.25rem'
				ref.style.padding = '0.75rem 1rem'
				ref.textContent = `Interactive BrComponent (count: ${clicks.value})`
				pushLog(`effect -> count=${clicks.value}`)
			},
		})

		const slotContainer = el(
			'div',
			{
				attrs: { 'data-demo': 'row-wrap' },
			},
			State.computed(() => (
				mounted.value ? [targetBox] : ([] as any)
			))
		)

		const mountOrReopen = () => {
			mounted.set(true)
		}

		const unmountBox = () => {
			mounted.set(false)
		}

		const logView = el('div', {
			attrs: { 'data-demo': 'event-log' },
		}, [
			codeTag(State.computed(() => (
				logEntries.value.join(' → ') || 'No events yet'
			))),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				targetBox.remove()
			},
		}, [
			playground({
				preview: [slotContainer, logView],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`mounted=${mounted.value} • clicks=${clicks.value} • `
							+ `highlighted=${highlighted.value}`
						)),
					]),
				],
				controls: [
					controlField('Lifecycle', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: mountOrReopen },
						}, [new BrIcon(Refresh), 'Mount / Reopen']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: unmountBox },
						}, [new BrIcon(Delete), 'Remove (.remove())']),
					]),
					controlField('Reactive Args', [
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							events: { click: () => clicks.set(c => c + 1) },
						}, [new BrIcon(Add), 'Increment state']),
						new BrSwitch({
							name: 'demo-comp-style',
							checked: highlighted,
						}, ['Accent reactive style']),
					]),
				],
			}),
		])
	},
}
