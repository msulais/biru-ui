import type { ComponentChildren } from '../../components/_utils'
import type { DemoPage } from '../types'
import * as Icons from '../../enums/icons.enum'
import { BrConfig } from '../../components/config/config'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { BrInput } from '../../components/input/input'
import { BrSlider } from '../../components/slider/slider'
import { BrSwitch } from '../../components/switch/switch'
import { codeTag, controlField, el, playground, sectionBlock } from '../helpers'

type _ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
type _IconEntry = { name: string, path: string }

const ALL_ICONS: _IconEntry[] = Object.entries(Icons)
	.filter(([, path]) => typeof path === 'string')
	.sort(([a], [b]) => a.toLowerCase().localeCompare(b.toLowerCase(), 'en') || a.localeCompare(b, 'en'))
	.map(([name, path]) => ({ name, path }))

const DEFAULT_ICON: _IconEntry = (
	ALL_ICONS.find(entry => entry.name === 'StarShine')
	?? ALL_ICONS[0]!
)

/** Demo page definition for `BrIcon`. */
export const iconPage: DemoPage = {
	id: 'icon',
	category: 'Typography',
	title: 'Icon',
	subtitle: 'BrIcon',
	icon: Icons.StarShine,
	keywords: ['icon', 'svg', 'path', 'icons.enum', 'currentColor', 'vector'],
	description: 'Tree-shakeable 24x24 SVG icon component accepting named path constants '
		+ 'from src/enums/icons.enum.ts or custom reactive SVG path data.',
	api: {
		importFrom: './components/icon/icon',
		exports: ['BrIcon', 'type BrIconOptions'],
		signatures: [
			'new BrIcon(icon: OptionalStateData<string>, options?: BrIconOptions)',
		],
		extends: "BrElement<'svg'>",
		extendsPageId: 'element',
		domElement: '<svg viewBox="0 0 24 24">',
		rootClass: 'br:icon',
		stylesheet: 'src/components/icon/icon.scss',
	},
	example: [
		"import { StarShine } from './enums/icons.enum'",
		"import { BrConfig } from './components/config/config'",
		"import { State } from './utils/state'",
		"import { BrIcon } from './components/icon/icon'",
		'',
		'const highlighted = new State(true)',
		'',
		'const star = new BrIcon(StarShine, {',
		'\tstyle: {',
		"\t\twidth: '2rem',",
		"\t\theight: '2rem',",
		'\t\tfill: State.computed(() => (',
		'\t\t\thighlighted.value',
		'\t\t\t\t? `rgb(${BrConfig.Tokens.Colors.Accent})`',
		'\t\t\t\t: `rgb(${BrConfig.Tokens.Colors.OnSurface})`',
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
					+ 'containing SVG `<path d="...">` geometry normalized to a `24x24` viewBox. '
					+ 'Import individual icons directly so bundlers strip unused glyphs.',
				'When an icon is purely decorative inside a labeled `BrButton` or indicator, '
					+ '`icon.scss` applies `1.25rem` sizing and `fill: currentColor` automatically. '
					+ 'Icons always follow their surrounding text color without independent opacity '
					+ 'reduction (only dimming when surrounding text is also muted or disabled, '
					+ 'or when hidden at `opacity: 0`).',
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
	inheritsArgs: "BrElementOptions<'svg'>",
	options: [
		{
			name: 'icon',
			type: 'OptionalStateData<string>',
			description: 'SVG <path> d string (static or reactive State<string | undefined>); '
				+ 'omits the d attribute when undefined or empty.',
		},
	],
	constants: [
		{
			name: 'BrIcon.Classes',
			entries: [
				{
					key: 'Icon',
					value: "'br:icon'",
					note: '1.25rem x 1.25rem block SVG with fill: currentColor',
				},
			],
		},
	],
	related: ['button', 'theming', 'component', 'checkbox'],
	render: () => {
		const selected = new State<_IconEntry>(DEFAULT_ICON)
		const sizeScale = new State(4)
		const useAccent = new State(true)
		const searchQuery = new State('')

		const sizeRem = State.computed(() => `${sizeScale.value * 0.5}rem`)
		const iconPreview = new BrIcon(State.computed(() => selected.value.path), {
			style: {
				width: sizeRem,
				height: sizeRem,
				fill: State.computed(() => (
					useAccent.value
						? `rgb(${BrConfig.Tokens.Colors.Accent})`
						: `rgb(${BrConfig.Tokens.Colors.OnSurface})`
				)),
			},
		})

		const filteredIcons = State.computed(() => {
			const query = searchQuery.value.trim().toLowerCase()
			if (query === '') {
				return ALL_ICONS
			}

			return ALL_ICONS.filter(entry => entry.name.toLowerCase().includes(query))
		})

		const searchInput = new BrInput({
			name: 'demo-icon-search',
			type: BrInput.Type.Search,
			value: searchQuery,
			placeholder: `Filter ${ALL_ICONS.length} icons...`,
			ariaLabel: 'Filter icons',
			leading: new BrIcon(Icons.Search),
			trailing: State.computed<BrElement<any> | undefined>(() => (
				searchQuery.value !== ''
					? new BrButton({
						variant: [BrButton.Variant.Icon],
						onCreate: (ref) => ref.setAttribute('aria-label', 'Clear icon filter'),
						events: {
							click: () => {
								searchQuery.set('')
								searchInput.focus()
							},
						},
					}, [new BrIcon(Icons.Close)])
					: undefined
			)),
		})

		const countLabel = new BrElement('span', {}, [
			State.computed(() => (
				`Showing ${filteredIcons.value.length} of ${ALL_ICONS.length} icons`
			)),
		])

		const galleryContent = State.computed<ComponentChildren>(() => {
			const matches = filteredIcons.value
			if (matches.length === 0) {
				return [
					el('div', {
						attrs: { 'data-demo': 'nav-empty' },
					}, [
						new BrElement('p', {}, [
							`No icons match "${searchQuery.value.trim()}".`,
						]),
						new BrButton({
							variant: [BrButton.Variant.Outlined],
							events: { click: () => searchQuery.set('') },
						}, ['Clear filter']),
					]),
				]
			}

			return [
				el(
					'div',
					{ attrs: { 'data-demo': 'icon-grid' } },
					matches.map(sample => (
						new BrButton({
							variant: State.computed<_ButtonVariant[]>(() => (
								selected.value.name === sample.name
									? [BrButton.Variant.Tonal, BrButton.Variant.Colored]
									: [BrButton.Variant.Outlined]
							)),
							events: {
								click: () => selected.set(sample),
							},
						}, [
							new BrIcon(sample.path),
							sample.name,
						])
					))
				),
			]
		})

		return el('div', {
			attrs: { 'data-demo': 'stack' },
		}, [
			playground({
				preview: [
					el('div', {
						attrs: { 'data-demo': 'icon-stage' },
					}, [
						iconPreview,
						codeTag(State.computed(() => selected.value.name)),
					]),
				],
				status: [
					new BrElement('p', {}, [
						State.computed(() => (
							`Icon: ${selected.value.name} • Size: ${sizeRem.value}`
						)),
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
						}, ['Accent fill']),
					]),
				],
			}),
			sectionBlock('Icon Catalog', [
				el('div', { attrs: { 'data-demo': 'icon-toolbar' } }, [
					searchInput,
					countLabel,
				]),
				el('div', {}, galleryContent),
			], 'Filter and click any icon to inspect it reactively in the stage above.'),
		])
	},
}
