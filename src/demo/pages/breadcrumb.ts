import type { DemoPage } from '../types'
import type { BrBreadcrumbSeparator } from '../../components/breadcrumb/breadcrumb'
import { ChevronRight, Folder, Home } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrBreadcrumb, BrBreadcrumbItem } from '../../components/breadcrumb/breadcrumb'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrIcon } from '../../components/icon/icon'
import { BrLinkButton } from '../../components/link-button/link-button'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

type _ButtonSize = (typeof BrButton.Size)[keyof typeof BrButton.Size]

const BUTTON_SIZES: { label: string, value: _ButtonSize }[] = [
	{ label: 'Small', value: BrButton.Size.Small },
	{ label: 'Medium', value: BrButton.Size.Medium },
	{ label: 'Large', value: BrButton.Size.Large },
]

/** Demo page definition for `BrBreadcrumb` and `BrBreadcrumbItem`. */
export const breadcrumbPage: DemoPage = {
	id: 'breadcrumb',
	category: 'Layout',
	title: 'Breadcrumb',
	subtitle: 'BrBreadcrumb',
	icon: ChevronRight,
	keywords: [
		'breadcrumb',
		'breadcrumbs',
		'navigation',
		'trail',
		'hierarchy',
		'path',
		'collapse',
		'menu',
	],
	description: 'Hierarchical navigation trail with a ChevronRight default separator, '
		+ 'BrButton / BrLinkButton items that inherit scoped button defaults, leading/trailing '
		+ 'slots, and maxItems collapsing into a BrMenu dropdown.',
	api: {
		importFrom: './components/breadcrumb/breadcrumb',
		exports: [
			'BrBreadcrumb',
			'BrBreadcrumbItem',
			'type BrBreadcrumbSeparator',
			'type BrBreadcrumbSlot',
			'type BrBreadcrumbLabels',
			'type BrBreadcrumbParts',
			'type BrBreadcrumbOptions',
			'type BrBreadcrumbDefaultOptions',
			'type BrBreadcrumbItemParts',
			'type BrBreadcrumbItemOptions',
			'type BrBreadcrumbItemDefaultOptions',
		],
		signatures: [
			'new BrBreadcrumb(options?: BrBreadcrumbOptions, children?: OptionalComponentChildren)',
			'new BrBreadcrumbItem(options?: BrBreadcrumbItemOptions, children?: OptionalComponentChildren)',
			'new BrBreadcrumb.Default(defaults: BrBreadcrumbDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'nav'>",
		extendsPageId: 'element',
		domElement: '<nav class="br:breadcrumb">',
		rootClass: 'br:breadcrumb',
		stylesheet: 'src/components/breadcrumb/breadcrumb.scss',
	},
	example: [
		{
			title: 'Basic & Collapsed Breadcrumb',
			code: [
				"import { BrBreadcrumb, BrBreadcrumbItem } from './components/breadcrumb/breadcrumb'",
				"import { BrIcon } from './components/icon/icon'",
				"import { Home } from './enums/icons.enum'",
				'',
				'const breadcrumb = new BrBreadcrumb({ maxItems: 4 }, [',
				'\tnew BrBreadcrumbItem({ href: \'#/\', leading: new BrIcon(Home) }, [\'Home\']),',
				'\tnew BrBreadcrumbItem({ href: \'#/docs\' }, [\'Docs\']),',
				'\tnew BrBreadcrumbItem({ href: \'#/docs/components\' }, [\'Components\']),',
				'\tnew BrBreadcrumbItem({ href: \'#/docs/components/navigation\' }, [\'Navigation\']),',
				'\tnew BrBreadcrumbItem({}, [\'Breadcrumb\']),',
				'])',
				'',
				'document.body.append(breadcrumb.element())',
			].join('\n'),
		},
	],
	options: [
		{ name: 'separator', type: 'OptionalStateData<BrBreadcrumbSeparator>', description: 'Custom separator string or component factory (default ChevronRight icon).' },
		{ name: 'maxItems', type: 'OptionalStateData<number>', description: 'Collapses middle items into a BrMenu dropdown when item count exceeds maxItems.' },
		{ name: 'itemsBeforeCollapse', type: 'OptionalStateData<number>', description: 'Number of leading items kept visible when collapsed (default 1).' },
		{ name: 'itemsAfterCollapse', type: 'OptionalStateData<number>', description: 'Number of trailing items kept visible when collapsed (default 2).' },
		{ name: 'wrap', type: 'OptionalStateData<boolean>', description: 'Allows wrapping onto multiple lines (default true).' },
		{ name: 'labels', type: 'BrBreadcrumbLabels', description: 'Localizable ARIA labels for nav and collapsed ellipsis trigger.' },
		{ name: 'parts', type: 'BrBreadcrumbParts', description: 'Optional BrElementOptions overrides for list, separator, and ellipsis.' },
	],
	related: ['button', 'link-button', 'menu', 'pagination', 'tabs'],
	render() {
		const buttonSize = new State<_ButtonSize>(BrButton.Size.Medium)
		const collapsed = new State(true)
		const useSlash = new State(false)
		const wrap = new State(true)
		const lastSelected = new State('None')

		const maxItems = new State<number | undefined>(4)
		collapsed.subscribe(on => maxItems.set(on ? 4 : undefined))

		const separator = new State<BrBreadcrumbSeparator | undefined>(undefined)
		useSlash.subscribe(on => separator.set(on ? '/' : undefined))

		const sizeRadios = BUTTON_SIZES.map(s => {
			const checked = new State(s.value === BrButton.Size.Medium)
			checked.subscribe(on => on && buttonSize.set(s.value))
			return new BrRadioButton({
				name: 'demo-breadcrumb-btn-size',
				value: s.value,
				checked,
			}, [s.label])
		})

		const demoBreadcrumb = new BrButton.Default({ size: buttonSize }, {}, [
			new BrLinkButton.Default({ size: buttonSize }, {}, [
				new BrBreadcrumb({
					maxItems,
					separator,
					wrap,
				}, [
					new BrBreadcrumbItem({
						leading: new BrIcon(Home),
						onClick: () => lastSelected.set('Home'),
					}, ['Home']),
					new BrBreadcrumbItem({
						leading: new BrIcon(Folder),
						onClick: () => lastSelected.set('Workspace'),
					}, ['Workspace']),
					new BrBreadcrumbItem({
						onClick: () => lastSelected.set('Components'),
					}, ['Components']),
					new BrBreadcrumbItem({
						onClick: () => lastSelected.set('Navigation'),
					}, ['Navigation']),
					new BrBreadcrumbItem({
						onClick: () => lastSelected.set('Trails'),
					}, ['Trails']),
					new BrBreadcrumbItem({}, ['Breadcrumb']),
				]),
			]),
		])

		const statusText = new BrElement('p', {
			style: {
				color: 'rgba(var(--br-config-color-on-surface), 0.72)',
				fontSize: 'var(--br-config-font-size-xs)',
				margin: '0.5rem 0 0',
			},
		}, ['Last clicked: ', lastSelected])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [el('div', { style: { width: '100%' } }, [demoBreadcrumb, statusText])],
				controls: [
					controlField('BrButton.Default size', sizeRadios),
					controlField('Options', [
						new BrSwitch({ checked: collapsed }, ['Collapse (maxItems: 4)']),
						new BrSwitch({ checked: useSlash }, ['Slash separator']),
						new BrSwitch({ checked: wrap }, ['Wrap']),
					]),
				],
			}),
			sectionBlock(
				'Custom Separator',
				[
					new BrBreadcrumb({ separator: '/' }, [
						new BrBreadcrumbItem({ href: '#/' }, ['Home']),
						new BrBreadcrumbItem({ href: '#/docs' }, ['Docs']),
						new BrBreadcrumbItem({}, ['Breadcrumb']),
					]),
				],
				'Pass any string or component factory to separator to override the default ChevronRight icon.'
			),
		])
	},
}
