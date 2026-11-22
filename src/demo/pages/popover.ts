import type { DemoPage } from '../types'
import type { BrPopoverPosition } from '../../components/popover'
import { Cards, Close } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrHeading } from '../../components/heading'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrPopover } from '../../components/popover'
import { BrRadioButton } from '../../components/radio-button'
import { BrSlider } from '../../components/slider'
import { BrText } from '../../components/text'
import { controlField, el, playground } from '../helpers'

type _PopoverMode = (typeof BrPopover.Mode)[keyof typeof BrPopover.Mode]

const POSITIONS: { label: string, value: BrPopoverPosition }[] = [
	{ label: 'CenterBottom', value: BrPopover.Position.CenterBottom },
	{ label: 'CenterBottomToRight', value: BrPopover.Position.CenterBottomToRight },
	{ label: 'CenterTop', value: BrPopover.Position.CenterTop },
	{ label: 'LeftCenter', value: BrPopover.Position.LeftCenter },
	{ label: 'RightCenter', value: BrPopover.Position.RightCenter },
	{ label: 'CenterCenter', value: BrPopover.Position.CenterCenter },
]

/** Demo page definition for `BrPopover`. */
export const popoverPage: DemoPage = {
	id: 'popover',
	category: 'Overlays',
	title: 'Popover',
	subtitle: 'BrPopover',
	icon: Cards,
	description: 'Top-layer Popover API wrapper with 25 placement presets, anchor or '
		+ 'pointer positioning, viewport edge clamping, and lazy mount via BrPopover.open().',
	example: [
		"import { BrButton } from './components/button'",
		"import { BrParagraph } from './components/paragraph'",
		"import { BrPopover } from './components/popover'",
		"import { BrText } from './components/text'",
		'',
		'const popover: BrPopover = new BrPopover([',
		"\tnew BrParagraph([new BrText('Mounted only while open.')]),",
		"\tnew BrButton([new BrText('Close')], {",
		'\t\tvariant: [BrButton.Variant.Outlined],',
		'\t\tsize: BrButton.Size.Small,',
		'\t\tevents: { click: () => popover.hide() },',
		'\t}),',
		'], {',
		'\tmode: BrPopover.Mode.Auto,',
		'\tposition: BrPopover.Position.CenterBottomToRight,',
		'\tgap: 8,',
		'\trole: BrPopover.Role.Dialog,',
		'})',
		'',
		"const trigger = new BrButton([new BrText('Open Popover')], {",
		'\tvariant: [BrButton.Variant.Filled],',
		'\tevents: {',
		'\t\tclick: (ev) => BrPopover.open(popover, {',
		'\t\t\tanchor: ev.currentTarget as HTMLElement,',
		'\t\t}),',
		'\t},',
		'})',
		'',
		'document.body.append(trigger.element())',
	].join('\n'),
	options: [
		{
			name: 'mode',
			type: "OptionalStateData<'auto' | 'manual' | 'hint'>",
			defaultValue: "'auto'",
			description: 'Native popover attribute mode (auto light-dismiss vs manual).',
		},
		{
			name: 'position',
			type: 'OptionalStateData<BrPopoverPosition>',
			defaultValue: "'center-bottom'",
			description: 'One of the 25 BrPopover.Position placement presets.',
		},
		{
			name: 'anchor / pointer',
			type: 'OptionalStateData<BrPopoverAnchor | BrPopoverPoint>',
			description: 'Target element or viewport {x, y} coordinates (falls back to pointer).',
		},
		{
			name: 'gap / padding / margin',
			type: 'OptionalStateData<number>',
			defaultValue: '8 / 0 / 8',
			description: 'Pixel spacing from anchor, edge alignment offset, and viewport margin.',
		},
		{
			name: 'open',
			type: 'OptionalStateData<boolean>',
			defaultValue: 'false',
			description: 'Two-way reactive open state synchronized with native toggle events.',
		},
	],
	render: () => {
		const mode = new State<_PopoverMode>(BrPopover.Mode.Auto)
		const position = new State<BrPopoverPosition>(BrPopover.Position.CenterBottomToRight)
		const gap = new State(8)

		const anchoredPopover = new BrPopover([
			new BrHeading([new BrText('Anchored Popover')], { level: BrHeading.Level.H5 }),
			new BrParagraph([new BrText('Mounted lazily into document.body only while open.')]),
			new BrButton([new BrIcon(Close), new BrText('Close')], {
				variant: [BrButton.Variant.Filled],
				size: BrButton.Size.Small,
				style: { 'margin-top': '0.5rem' },
				events: { click: () => anchoredPopover.hide() },
			}),
		], {
			mode,
			position,
			gap,
			role: BrPopover.Role.Dialog,
			ariaLabel: 'Anchored popover demo',
		})

		const pointerPopover = new BrPopover([
			new BrHeading([new BrText('Pointer Popover')], { level: BrHeading.Level.H5 }),
			new BrParagraph([new BrText('Positioned at the pointer when no anchor is given.')]),
		], {
			mode,
			position,
			gap,
			role: BrPopover.Role.Dialog,
			ariaLabel: 'Pointer popover demo',
		})

		const modeAuto = new State(true)
		const modeManual = new State(false)
		modeAuto.subscribe(v => v && mode.set(BrPopover.Mode.Auto))
		modeManual.subscribe(v => v && mode.set(BrPopover.Mode.Manual))

		const posRadios = POSITIONS.map(p => {
			const checked = new State(p.value === BrPopover.Position.CenterBottomToRight)
			checked.subscribe(v => v && position.set(p.value))
			return new BrRadioButton([new BrText(p.label)], {
				name: 'demo-popover-position',
				value: p.value,
				checked,
			})
		})

		return el('div', [
			playground({
				preview: [
					new BrButton([new BrText('Open Anchored Popover')], {
						variant: [BrButton.Variant.Filled],
						events: {
							click: (ev) => BrPopover.open(anchoredPopover, {
								anchor: ev.currentTarget as HTMLElement,
							}),
						},
					}),
					new BrButton([new BrText('Open Pointer Popover')], {
						variant: [BrButton.Variant.Outlined],
						events: {
							click: () => BrPopover.open(pointerPopover),
						},
					}),
				],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`mode=${mode.value} • position=${position.value} • gap=${gap.value}px`
						))),
					]),
				],
				controls: [
					controlField('Mode', [
						new BrRadioButton([new BrText('auto (light dismiss)')], {
							name: 'demo-popover-mode',
							value: 'auto',
							checked: modeAuto,
						}),
						new BrRadioButton([new BrText('manual')], {
							name: 'demo-popover-mode',
							value: 'manual',
							checked: modeManual,
						}),
					]),
					controlField('Position Preset', posRadios),
					controlField('Gap (px)', [
						new BrSlider({
							name: 'demo-popover-gap',
							min: 0,
							max: 24,
							step: 2,
							value: gap,
							ariaLabel: 'Popover gap',
						}),
					]),
				],
			}),
		], {
			attrs: { 'data-demo': 'stack' },
			onRemove: () => {
				anchoredPopover.remove()
				pointerPopover.remove()
			},
		})
	},
}
