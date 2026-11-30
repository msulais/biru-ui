import type { DemoPage } from '../types'
import {
	Add,
	Delete,
	DeleteSweep,
	Edit,
	FormatListBulleted,
	RestartAlt,
	SwapVert,
} from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrFor } from '../../components/for'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrText } from '../../components/text'
import { codeTag, controlField, el, playground } from '../helpers'

type _ListItem = {
	id   : number
	label: string
}

const INITIAL_ITEMS: _ListItem[] = [
	{ id: 1, label: 'Design tokens' },
	{ id: 2, label: 'Lazy lifecycle' },
	{ id: 3, label: 'Keyed lists' },
]

/** Demo page definition for `BrFor`. */
export const forPage: DemoPage = {
	id: 'for',
	category: 'Control Flow',
	title: 'Keyed List',
	subtitle: 'BrFor',
	icon: FormatListBulleted,
	keywords: ['for', 'list', 'each', 'key', 'keyed', 'array', 'loop', 'fallback', 'reorder'],
	description: 'Keyed reactive list primitive that reuses DOM subtrees across additions, '
		+ 'removals, and reorders while updating reactive item and index states in batches.',
	api: {
		importFrom: './components/for',
		exports: [
			'BrFor',
			'type BrForEach',
			'type BrForItem',
			'type BrForRender',
			'type BrForFallback',
			'type BrForOptions',
		],
		signatures: [
			'new BrFor<T>(each: BrForEach<T>, options: BrForOptions<T>, render: BrForRender<T>)',
		],
		extends: 'BrComponent<DocumentFragment>',
		extendsPageId: 'component',
		domElement: '<!-- br:for --> ... <!-- /br:for -->',
	},
	example: [
		"import { State } from './utils/state'",
		"import { BrFor } from './components/for'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrText } from './components/text'",
		'',
		'type Todo = { id: number, label: string }',
		'const todos = new State<Todo[]>([',
		"\t{ id: 1, label: 'Write tests' },",
		"\t{ id: 2, label: 'Ship release' },",
		'])',
		'',
		'const list = new BrFor(todos, {',
		'\tkey: todo => todo.id,',
		"\tfallback: () => [new BrParagraph({}, [new BrText('No items yet.')])],",
		'}, (item, index) => (',
		'\tnew BrParagraph({}, [',
		'\t\tnew BrText(State.computed(() => `#${index.value + 1}: ${item.value.label}`)),',
		'\t])',
		'))',
		'',
		'document.body.append(list.element())',
	].join('\n'),
	guides: [
		{
			title: 'Keyed Subtree Reuse & Multi-Node Rows',
			paragraphs: [
				'When `each` updates, `BrFor` pools mounted entries by key (using per-key FIFO '
					+ 'queues so duplicate keys reuse cleanly in order), reorders DOM nodes via '
					+ '`syncRange()`, unmounts removed rows, and updates reused rows\' reactive '
					+ '`item` and `index` `State`s inside a single `State.batch()`.',
				'`render(item, index)` may return either a single `BrComponent` (or `State<BrComponent>`) '
					+ 'or an array `[termComp, defComp]` to render multiple sibling nodes per entry without '
					+ 'an extra wrapper DOM element.',
			],
			callouts: [
				{
					variant: 'tip',
					title: 'Immutable object updates need a key function',
					text: 'By default, `BrFor` keys entries by item identity (`Object.is`). When '
						+ 'updating immutable objects (`{ ...row, label }`), pass `key: row => row.id` '
						+ '(or `(_, i) => i` for index keying) so rows update in place instead of remounting.',
				},
			],
		},
	],
	inheritsArgs: "Omit<ComponentArgs<DocumentFragment>, 'style' | 'events'>",
	options: [
		{
			name: 'each',
			type: 'BrForEach<T>',
			description: 'Static or State-wrapped array (T[], readonly T[], or undefined).',
		},
		{
			name: 'render',
			type: '(item: State<T>, index: State<number>) => BrForItem',
			description: 'Row renderer returning a single component or array of components.',
		},
		{
			name: 'key',
			type: '(item: T, index: number) => unknown',
			defaultValue: 'item identity',
			description: 'Key selector matching entries across updates (defaults to item identity).',
		},
		{
			name: 'fallback',
			type: 'BrForFallback',
			description: 'Static component list or factory rendered when each is [] or undefined.',
		},
		{
			name: 'label',
			type: 'string',
			defaultValue: "'br:for'",
			description: 'Text used for the opening and closing Comment boundary markers.',
		},
	],
	methods: [
		{ name: 'element', signature: 'list.element()', returns: 'DocumentFragment', description: 'Lazily creates the fragment populated with `[startMarker, ...activeChildNodes, endMarker]`.' },
		{ name: 'nodes', signature: 'list.nodes()', returns: 'Node[]', description: 'Lazily reconciles and returns `[startMarker, ...activeChildNodes, endMarker]`.' },
		{ name: 'startMarker / endMarker', signature: 'list.startMarker / list.endMarker', returns: 'Comment | undefined', description: 'Opening and closing `Comment` boundary markers when mounted.' },
		{ name: 'remove', signature: 'list.remove()', returns: 'void', description: 'Unsubscribes `each`, tears down entries, fallback, and markers cleanly for later reopening.' },
	],
	related: ['fragment', 'if', 'state', 'component'],
	render: () => {
		let nextId = INITIAL_ITEMS.length + 1
		let edits = 0
		const items = new State<_ListItem[]>([...INITIAL_ITEMS])
		const rowCreations = new State(0)

		const renameItem = (id: number) => {
			edits++
			items.set(prev => prev.map(it => (
				it.id === id
					? { ...it, label: `${it.label.split(' #')[0]} #${edits}` }
					: it
			)))
		}

		const removeItem = (id: number) => {
			items.set(prev => prev.filter(it => it.id !== id))
		}

		const listView = el('div', [
			new BrFor(items, {
				key: it => it.id,
				fallback: () => [
					el('div', [
						new BrParagraph({}, [new BrText('List is empty (fallback mounted).')]),
					], {
						attrs: { 'data-demo': 'scale-row' },
					}),
				],
			}, (item, index) => {
				const mountId = rowCreations.value + 1
				rowCreations.set(mountId)
				const rowId = item.value.id

				return el('div', [
					el('div', [
						codeTag(State.computed(() => `#${index.value + 1}`)),
						new BrText(State.computed(() => item.value.label)),
					], {
						attrs: { 'data-demo': 'row-wrap' },
					}),
					el('div', [
						codeTag(`mount #${mountId}`),
						new BrButton({
							variant: [BrButton.Variant.Icon, BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							onCreate: ref => ref.setAttribute('aria-label', `Rename ${item.value.label}`),
							events: { click: () => renameItem(rowId) },
						}, [new BrIcon(Edit)]),
						new BrButton({
							variant: [BrButton.Variant.Icon, BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							onCreate: ref => ref.setAttribute('aria-label', `Remove ${item.value.label}`),
							events: { click: () => removeItem(rowId) },
						}, [new BrIcon(Delete)]),
					], {
						attrs: { 'data-demo': 'row-wrap' },
					}),
				], {
					attrs: { 'data-demo': 'scale-row' },
				})
			}),
		], {
			attrs: { 'data-demo': 'scale-list for-list' },
		})

		const appendItem = () => {
			const id = nextId++
			items.set(prev => [...prev, { id, label: `Item ${id}` }])
		}

		const prependItem = () => {
			const id = nextId++
			items.set(prev => [{ id, label: `Item ${id}` }, ...prev])
		}

		const reverseItems = () => {
			items.set(prev => [...prev].reverse())
		}

		const resetItems = () => {
			nextId = INITIAL_ITEMS.length + 1
			edits = 0
			items.set([...INITIAL_ITEMS])
		}

		return el('div', [
			playground({
				preview: [listView],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`items=${items.value.length} • total row mounts=${rowCreations.value}`
						))),
					]),
				],
				controls: [
					controlField('List Mutations', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							size: BrButton.Size.Small,
							events: { click: appendItem },
						}, [new BrIcon(Add), new BrText('Append')]),
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							size: BrButton.Size.Small,
							events: { click: prependItem },
						}, [new BrIcon(Add), new BrText('Prepend')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: reverseItems },
						}, [new BrIcon(SwapVert), new BrText('Reverse')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => items.set([]) },
						}, [new BrIcon(DeleteSweep), new BrText('Clear (fallback)')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: resetItems },
						}, [new BrIcon(RestartAlt), new BrText('Reset')]),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
