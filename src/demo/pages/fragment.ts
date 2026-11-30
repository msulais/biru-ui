import type { StateData } from '../../utils/state'
import type { DemoPage } from '../types'
import { Add, DeleteSweep, RestartAlt, SwapVert, ViewColumn } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrComponent } from '../../components/component'
import { BrFragment } from '../../components/fragment'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrText } from '../../components/text'
import { codeTag, controlField, el, playground } from '../helpers'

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
		importFrom: './components/fragment',
		exports: ['BrFragment', 'type BrFragmentOptions'],
		signatures: [
			'new BrFragment(options: BrFragmentOptions, children?: OptionalStateData<StateData<BrComponent<any>>[]>)',
		],
		extends: 'BrComponent<DocumentFragment>',
		extendsPageId: 'component',
		domElement: '<!-- br:fragment --> ... <!-- /br:fragment -->',
	},
	example: [
		"import type { BrComponent } from './components/component'",
		"import { State } from './utils/state'",
		"import { BrFragment } from './components/fragment'",
		"import { BrSpan } from './components/span'",
		"import { BrText } from './components/text'",
		'',
		"const statusSlot = new State<BrComponent<any>>(new BrSpan('Draft'))",
		'const items = new State([',
		"\tnew BrSpan('Overview'),",
		'\tstatusSlot,',
		'])',
		'',
		"const fragment = new BrFragment({ label: 'chips' }, items)",
		'',
		"const container = document.createElement('div')",
		'container.append(',
		"\tnew BrText('Before ').element(),",
		'\tfragment.element(),',
		"\tnew BrText(' After').element()",
		')',
		'',
		'// Update a slot in place or swap the child array reactively',
		"statusSlot.set(new BrSpan('Published'))",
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
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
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
		const initialList = (): StateData<BrComponent<any>>[] => [
			codeTag('Alpha'),
			slotChip,
			codeTag('Chip 1'),
		]
		const children = new State<StateData<BrComponent<any>>[] | undefined>(initialList())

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

		const stageContent = el('div', [
			codeTag('Before'),
			fragment,
			codeTag('After'),
		], {
			attrs: { 'data-demo': 'pill-row' },
		})

		return el('div', [
			playground({
				preview: [stageContent],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
							`marker=<!-- demo-chips --> • fragment children=${
								children.value?.length ?? 0
							} • slot=#${slotVersion.value}`
						))),
					]),
				],
				controls: [
					controlField('Fragment Children', [
						new BrButton({
							variant: [BrButton.Variant.Filled],
							size: BrButton.Size.Small,
							events: { click: addChip },
						}, [new BrIcon(Add), new BrText('Add chip')]),
						new BrButton({
							variant: [BrButton.Variant.Tonal],
							size: BrButton.Size.Small,
							events: { click: swapSlot },
						}, [new BrIcon(SwapVert), new BrText('Swap reactive slot')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => children.set(undefined) },
						}, [new BrIcon(DeleteSweep), new BrText('Clear (undefined)')]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: reset },
						}, [new BrIcon(RestartAlt), new BrText('Reset')]),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
