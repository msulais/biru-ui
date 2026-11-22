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
	description: 'Zero-wrapper multi-node grouping primitive anchored by Comment '
		+ 'boundary markers, preserving CSS combinators and supporting reactive child slots.',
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
		"const fragment = new BrFragment(items, { label: 'chips' })",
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
	options: [
		{
			name: 'children',
			type: 'OptionalStateData<StateData<BrComponent<any>>[]>',
			description: 'Static or State-wrapped array of components (and State<BrComponent> slots).',
		},
		{
			name: 'label',
			type: 'string',
			defaultValue: 'br:fragment',
			description: 'Text used for the opening and closing Comment boundary markers.',
		},
		{
			name: 'onCreate / onRemove',
			type: '(ref: DocumentFragment) => unknown',
			description: 'Lifecycle callbacks invoked when fragment nodes are created or removed.',
		},
		{
			name: 'effect',
			type: '(ref: DocumentFragment) => unknown',
			description: 'Auto-tracked reactive effect tied to the fragment mount lifecycle.',
		},
	],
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

		const fragment = new BrFragment(children, { label: 'demo-chips' })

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
					new BrParagraph([
						new BrText(State.merge(() => (
							`marker=<!-- demo-chips --> • fragment children=${
								children.value?.length ?? 0
							} • slot=#${slotVersion.value}`
						))),
					]),
				],
				controls: [
					controlField('Fragment Children', [
						new BrButton([new BrIcon(Add), new BrText('Add chip')], {
							variant: [BrButton.Variant.Filled],
							size: BrButton.Size.Small,
							events: { click: addChip },
						}),
						new BrButton([new BrIcon(SwapVert), new BrText('Swap reactive slot')], {
							variant: [BrButton.Variant.Tonal],
							size: BrButton.Size.Small,
							events: { click: swapSlot },
						}),
						new BrButton([new BrIcon(DeleteSweep), new BrText('Clear (undefined)')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: () => children.set(undefined) },
						}),
						new BrButton([new BrIcon(RestartAlt), new BrText('Reset')], {
							variant: [BrButton.Variant.Outlined],
							size: BrButton.Size.Small,
							events: { click: reset },
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
