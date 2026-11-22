import type { DemoPage } from '../types'
import {
	Add,
	Check,
	Close,
	Delete,
	Download,
	Edit,
	Filter,
	Folder,
	Home,
	Info,
	Menu,
	Notifications,
	Palette,
	Refresh,
	Save,
	Search,
	Settings,
	StarShine,
	Visibility,
} from '../../enums/icons.enum'
import { Colors } from '../../enums/css-variables'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrSlider } from '../../components/slider'
import { BrSwitch } from '../../components/switch'
import { BrText } from '../../components/text'
import { codeTag, controlField, el, playground, sectionBlock } from '../helpers'

type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

const ICON_SAMPLES: { name: string, path: string }[] = [
	{ name: 'StarShine', path: StarShine },
	{ name: 'Home', path: Home },
	{ name: 'Menu', path: Menu },
	{ name: 'Close', path: Close },
	{ name: 'Check', path: Check },
	{ name: 'Add', path: Add },
	{ name: 'Edit', path: Edit },
	{ name: 'Delete', path: Delete },
	{ name: 'Search', path: Search },
	{ name: 'Settings', path: Settings },
	{ name: 'Palette', path: Palette },
	{ name: 'Filter', path: Filter },
	{ name: 'Folder', path: Folder },
	{ name: 'Save', path: Save },
	{ name: 'Download', path: Download },
	{ name: 'Refresh', path: Refresh },
	{ name: 'Info', path: Info },
	{ name: 'Visibility', path: Visibility },
	{ name: 'Notifications', path: Notifications },
]

/** Demo page definition for `BrIcon`. */
export const iconPage: DemoPage = {
	id: 'icon',
	category: 'Typography',
	title: 'Icon',
	subtitle: 'BrIcon',
	icon: StarShine,
	description: 'Tree-shakeable 16x16 SVG icon component accepting named path constants '
		+ 'from src/enums/icons.enum.ts or custom reactive SVG path data.',
	example: [
		"import { StarShine } from './enums/icons.enum'",
		"import { Colors } from './enums/css-variables'",
		"import { State } from './utils/state'",
		"import { BrIcon } from './components/icon'",
		'',
		'const highlighted = new State(true)',
		'',
		'const star = new BrIcon(StarShine, {',
		'\tstyle: {',
		"\t\twidth: '2rem',",
		"\t\theight: '2rem',",
		'\t\tfill: State.merge(() => (',
		'\t\t\thighlighted.value',
		'\t\t\t\t? `rgb(${Colors.Accent})`',
		'\t\t\t\t: `rgb(${Colors.OnSurface})`',
		'\t\t)),',
		'\t},',
		'})',
		'',
		'document.body.append(star.element())',
	].join('\n'),
	options: [
		{
			name: 'icon',
			type: 'StateData<string>',
			description: 'SVG <path> d string (static or reactive State<string>).',
		},
		{
			name: 'style',
			type: 'OptionalStateData<Record<string, OptionalStateData<string>>>',
			description: 'Inline CSS styles such as width, height, or fill.',
		},
		{
			name: 'events',
			type: 'GlobalEventHandlersEventMap',
			description: 'Declarative DOM event listeners on the <svg> element.',
		},
	],
	render: () => {
		const selected = new State(ICON_SAMPLES[0]!)
		const sizeScale = new State(4)
		const useAccent = new State(true)

		const sizeRem = State.merge(() => `${sizeScale.value * 0.5}rem`)
		const iconPreview = new BrIcon(State.merge(() => selected.value.path), {
			style: {
				width: sizeRem,
				height: sizeRem,
				fill: State.merge(() => (
					useAccent.value ? `rgb(${Colors.Accent})` : `rgb(${Colors.OnSurface})`
				)),
			},
		})

		const gallery = ICON_SAMPLES.map(sample => (
			new BrButton([
				new BrIcon(sample.path),
				new BrText(sample.name),
			], {
				variant: State.merge<_ButtonVariant[]>(() => (
					selected.value.name === sample.name
						? [BrButton.Variant.Tonal, BrButton.Variant.Colored]
						: [BrButton.Variant.Outlined]
				)),
				size: BrButton.Size.Small,
				events: {
					click: () => selected.set(sample),
				},
			})
		))

		return el('div', [
			playground({
				preview: [
					el('div', [
						iconPreview,
						codeTag(State.merge(() => selected.value.name)),
					], {
						attrs: { 'data-demo': 'icon-stage' },
					}),
				],
				status: [
					new BrParagraph([
						new BrText(State.merge(() => (
							`Icon: ${selected.value.name} • Size: ${sizeRem.value}`
						))),
					]),
				],
				controls: [
					controlField('Size (rem)', [
						new BrSlider({
							name: 'demo-icon-size',
							min: 2,
							max: 8,
							step: 1,
							value: sizeScale,
							ariaLabel: 'Icon size',
						}),
					]),
					controlField('Color', [
						new BrSwitch([new BrText('Accent fill')], {
							name: 'demo-icon-accent',
							checked: useAccent,
						}),
					]),
				],
			}),
			sectionBlock('Icon Catalog Sample', [
				el('div', gallery, { attrs: { 'data-demo': 'icon-grid' } }),
			], 'Click any icon button to inspect it reactively in the stage above.'),
		], {
			attrs: { 'data-demo': 'stack' },
		})
	},
}
