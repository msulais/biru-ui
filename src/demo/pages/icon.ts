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
	keywords: ['icon', 'svg', 'path', 'icons.enum', 'currentColor', 'vector'],
	description: 'Tree-shakeable 16x16 SVG icon component accepting named path constants '
		+ 'from src/enums/icons.enum.ts or custom reactive SVG path data.',
	api: {
		importFrom: './components/icon',
		exports: ['BrIcon', 'type BrIconOptions'],
		signatures: [
			'new BrIcon(icon: StateData<string>, options?: BrIconOptions)',
		],
		extends: 'BrComponent<SVGSVGElement>',
		extendsPageId: 'component',
		domElement: '<svg viewBox="0 0 16 16">',
		rootClass: 'br:icon',
		stylesheet: 'src/components/icon.scss',
	},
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
		'\t\tfill: State.computed(() => (',
		'\t\t\thighlighted.value',
		'\t\t\t\t? `rgb(${Colors.Accent})`',
		'\t\t\t\t: `rgb(${Colors.OnSurface})`',
		'\t\t)),',
		'\t},',
		'})',
		'',
		'document.body.append(star.element())',
	].join('\n'),
	guides: [
		{
			title: 'Tree-Shakeable Named Exports & Custom Paths',
			paragraphs: [
				'`src/enums/icons.enum.ts` exports each glyph as a standalone constant string '
					+ 'containing SVG `<path d="...">` geometry normalized to a `16x16` viewBox. '
					+ 'Import individual icons directly so bundlers strip unused glyphs.',
				'When an icon is purely decorative inside a labeled `BrButton` or indicator, '
					+ '`icon.scss` applies `1rem` sizing and `fill: currentColor` automatically.',
			],
			callouts: [
				{
					variant: 'tip',
					title: 'Decorative vs standalone icons',
					text: 'For standalone icon-only buttons, add `aria-label` to the parent '
						+ '`BrButton` and optionally `aria-hidden="true"` on the icon `<svg>`.',
				},
			],
		},
	],
	inheritsArgs: 'ComponentArgs<SVGSVGElement>',
	options: [
		{
			name: 'icon',
			type: 'StateData<string>',
			description: 'SVG <path> d string (static or reactive State<string>).',
		},
	],
	constants: [
		{
			name: 'BrIcon.Classes',
			entries: [
				{ key: 'Icon', value: "'br:icon'", note: '1rem x 1rem block SVG with fill: currentColor' },
			],
		},
	],
	related: ['button', 'theming', 'component', 'checkbox'],
	render: () => {
		const selected = new State(ICON_SAMPLES[0]!)
		const sizeScale = new State(4)
		const useAccent = new State(true)

		const sizeRem = State.computed(() => `${sizeScale.value * 0.5}rem`)
		const iconPreview = new BrIcon(State.computed(() => selected.value.path), {
			style: {
				width: sizeRem,
				height: sizeRem,
				fill: State.computed(() => (
					useAccent.value ? `rgb(${Colors.Accent})` : `rgb(${Colors.OnSurface})`
				)),
			},
		})

		const gallery = ICON_SAMPLES.map(sample => (
			new BrButton({
				variant: State.computed<_ButtonVariant[]>(() => (
					selected.value.name === sample.name
						? [BrButton.Variant.Tonal, BrButton.Variant.Colored]
						: [BrButton.Variant.Outlined]
				)),
				size: BrButton.Size.Small,
				events: {
					click: () => selected.set(sample),
				},
			}, [
				new BrIcon(sample.path),
				new BrText(sample.name),
			])
		))

		return el('div', [
			playground({
				preview: [
					el('div', [
						iconPreview,
						codeTag(State.computed(() => selected.value.name)),
					], {
						attrs: { 'data-demo': 'icon-stage' },
					}),
				],
				status: [
					new BrParagraph({}, [
						new BrText(State.computed(() => (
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
						new BrSwitch({
							name: 'demo-icon-accent',
							checked: useAccent,
						}, [new BrText('Accent fill')]),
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
