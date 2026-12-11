import type { DemoPage } from '../types'
import { Add, DeleteSweep, RestartAlt, SwapVert, ViewColumn } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrComponent } from '../../components/component/component'
import { BrFragment } from '../../components/fragment/fragment'
import { BrIcon } from '../../components/icon/icon'
import { codeTag, controlField, el, playground } from '../helpers'
import type { ComponentChildren } from '../../components/_utils'
import { BrElement } from '../../components/element/element'

/** Demo page definition for `BrFragment`. */
export const fragmentPage: DemoPage = {
	id: 'fragment',
	category: 'Control Flow',
	title: 'Fragment',
	subtitle: 'BrFragment',
	icon: ViewColumn,
	keywords: ['fragment', 'comment', 'DocumentFragment', 'markers', 'slot', 'nodes', 'zero-wrapper'],
	description: 'Zero-wrapper multi-node grouping primitive anchored by Comment '
		+ 'boundary markers, preserving CSS combinators and supporting reactive child slots.',
	api: {
		importFrom: './components/fragment/fragment',
		exports: ['BrFragment', 'type BrFragmentOptions'],
		signatures: [
			'new BrFragment(options: BrFragmentOptions, children?: OptionalComponentChildren)',
		],
		extends: 'BrComponent<DocumentFragment>',
		extendsPageId: 'component',
		domElement: '<!-- br:fragment --> ... <!-- /br:fragment -->',
	},
	example: [
		"import type { BrComponent } from './components/component/component'",
		"import { State } from './utils/state'",
		"import { BrElement } from './components/element/element'",
		"import { BrFragment } from './components/fragment/fragment'",
		'',
		"const statusSlot = new State<BrComponent<any>>(new BrElement('span', {}, ['Draft']))",
		'const items = new State([',
		"\tnew BrElement('span', {}, ['Overview']),",
		'\tstatusSlot,',
		'])',
		'',
		"const fragment = new BrFragment({ label: 'chips' }, items)",
		'',
		"const container = document.createElement('div')",
		'container.append(',
		"\tdocument.createTextNode('Before '),",
		'\tfragment.element(),',
		"\tdocument.createTextNode(' After')",
		')',
		'',
		'// Update a slot in place or swap the child array reactively',
		"statusSlot.set(new BrElement('span', {}, ['Published']))",
	].join('\n'),
	guides: [
		{
			title: 'Comment Boundary Markers & Preserving CSS Selectors',
			paragraphs: [
				'When `.element()` returns a `DocumentFragment` populated with `[startMarker, '
					+ '...childNodes, endMarker]`, appending it moves those live nodes directly into '
					+ 'the parent without creating an intermediate wrapper element. CSS direct-child '
					+ 'combinators (`>`), `:first-child`, `:last-child`, and adjacent sibling (`+`) '
					+ 'selectors continue to match child elements naturally.',
				'Nested `BrFragment`, `BrIf`, `BrFor`, `BrView`, and `BrViews` primitives compose '
					+ 'inside each other because `.nodes()` flattens multi-node children recursively.',
			],
			callouts: [
				{
					variant: 'info',
					title: '.element() vs .nodes()',
					text: 'Standard DOM empties a `DocumentFragment` when appended. Use '
						+ '`fragment.nodes()` when inspecting or moving currently mounted boundary '
						+ 'markers and child nodes after initial creation.',
				},
			],
		},
	],
	inheritsArgs: "Omit<ComponentArgs<DocumentFragment>, 'style' | 'events'>",
	options: [
		{
			name: 'children',
			type: 'OptionalComponentChildren',
			description: 'Static or State-wrapped array of components (and reactive State<BrComponent> slots).',
		},
		{
			name: 'label',
			type: 'string',
			defaultValue: "'br:fragment'",
			description: 'Text used for the opening (`<!-- label -->`) and closing (`<!-- /label -->`) Comment markers.',
		},
	],
	methods: [
		{ name: 'element', signature: 'fragment.element()', returns: 'DocumentFragment', description: 'Lazily creates the `DocumentFragment` containing `[startMarker, ...childNodes, endMarker]`.' },
		{ name: 'nodes', signature: 'fragment.nodes()', returns: 'Node[]', description: 'Lazily instantiates if needed and returns `[startMarker, ...childNodes, endMarker]` (flattened).' },
		{ name: 'startMarker', signature: 'fragment.startMarker', returns: 'Comment | undefined', description: 'Opening `Comment` boundary marker when mounted, or `undefined`.' },
		{ name: 'endMarker', signature: 'fragment.endMarker', returns: 'Comment | undefined', description: 'Closing `Comment` boundary marker when mounted, or `undefined`.' },
		{ name: 'remove', signature: 'fragment.remove()', returns: 'void', description: 'Unsubscribes child/slot listeners, removes child components and boundary markers, and stops effects so `.element()` can reopen cleanly.' },
	],
	related: ['if', 'for', 'component', 'router'],
	render: () => {
		const slotVersion = new State(1)
		const extraCount = new State(1)
		const slotChip = new State<BrComponent<any>>(codeTag('Slot #1'))
		const initialList = (): ComponentChildren => [
			codeTag('Alpha'),
			slotChip,
			codeTag('Chip 1'),
		]
		const children = new State<ComponentChildren | undefined>(initialList())

		const fragment = new BrFragment({ label: 'demo-chips' }, children)

		const addChip = () => {
			const next = extraCount.value + 1
			extraCount.set(next)
			const current = children.value ?? [codeTag('Alpha'), slotChip]
			children.set([...current, codeTag(`Chip ${next}`)])
		}

		const swapSlot = () => {
			const next = slotVersion.value + 1
			slotVersion.set(next)
			slotChip.set(codeTag(`Slot #${next}`))
		}

		const reset = () => {
			extraCount.set(1)
			slotVersion.set(1)
			slotChip.set(codeTag('Slot #1'))
			children.set(initialList())
		}

		const stageContent = el('div', {
			attrs: { 'data-demo': 'pill-row' },
		}, [
			codeTag('Before'),
			fragment,
			codeTag('After'),
		])

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [stageContent],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`marker=<!-- demo-chips --> • fragment children=${
								children.value?.length ?? 0
							} • slot=#${slotVersion.value}`
						)),
					]),
				],
				controls: [
					controlField('Fragment Children', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							events: { click: addChip },
						}, [new BrIcon(Add), 'Add chip']),
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							events: { click: swapSlot },
						}, [new BrIcon(SwapVert), 'Swap reactive slot']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => children.set(undefined) },
						}, [new BrIcon(DeleteSweep), 'Clear (undefined)']),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: reset },
						}, [new BrIcon(RestartAlt), 'Reset']),
					]),
				],
			}),
		])
	},
}
