import type { DemoPage } from '../types'
import type { BrPaginationSize, BrPaginationVariant } from '../../components/pagination/pagination'
import { LastPage } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrElement } from '../../components/element/element'
import { BrPagination } from '../../components/pagination/pagination'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground, sectionBlock } from '../helpers'

const VARIANTS: { label: string, value: BrPaginationVariant }[] = [
	{ label: 'Outlined', value: BrPagination.Variant.Outlined },
	{ label: 'Tonal', value: BrPagination.Variant.Tonal },
	{ label: 'Transparent', value: BrPagination.Variant.Transparent },
]

const SIZES: { label: string, value: BrPaginationSize }[] = [
	{ label: 'Small', value: BrPagination.Size.Small },
	{ label: 'Medium', value: BrPagination.Size.Medium },
]

/** Demo page definition for `BrPagination`. */
export const paginationPage: DemoPage = {
	id: 'pagination',
	category: 'Layout',
	title: 'Pagination',
	subtitle: 'BrPagination',
	icon: LastPage,
	keywords: [
		'pagination',
		'pager',
		'pages',
		'navigation',
		'pageSize',
		'totalItems',
		'table',
		'list',
	],
	description: 'Accessible page navigation supporting direct totalPages or computed '
		+ 'totalItems + pageSize, optional item-range summary, page-size selector, and '
		+ 'ellipsis truncation.',
	api: {
		importFrom: './components/pagination/pagination',
		exports: [
			'BrPagination',
			'type BrPaginationVariant',
			'type BrPaginationSize',
			'type BrPaginationLabels',
			'type BrPaginationParts',
			'type BrPaginationOptions',
			'type BrPaginationDefaultOptions',
		],
		signatures: [
			'new BrPagination(options?: BrPaginationOptions)',
			'new BrPagination.Default(defaults: BrPaginationDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'nav'>",
		extendsPageId: 'element',
		domElement: '<nav class="br:pagination">',
		rootClass: 'br:pagination',
		stylesheet: 'src/components/pagination/pagination.scss',
	},
	example: [
		{
			title: 'Pagination with totalItems & pageSize',
			code: [
				"import { State } from './utils/state'",
				"import { BrPagination } from './components/pagination/pagination'",
				'',
				'const page = new State(1)',
				'const pageSize = new State(10)',
				'',
				'const pagination = new BrPagination({',
				'\tpage,',
				'\ttotalItems: 145,',
				'\tpageSize,',
				'\tpageSizeOptions: [10, 20, 50],',
				'\tshowPageInput: true,',
				'\tshowSummary: true,',
				'\tshowFirstLast: true,',
				'})',
				'',
				'document.body.append(pagination.element())',
			].join('\n'),
		},
	],
	options: [
		{ name: 'page', type: 'OptionalStateData<number>', description: '1-based active page; two-way synced when passed as State<number> (default 1).' },
		{ name: 'totalPages', type: 'OptionalStateData<number>', description: 'Explicit total page count (takes precedence over totalItems/pageSize).' },
		{ name: 'totalItems', type: 'OptionalStateData<number>', description: 'Total number of items used with pageSize to compute totalPages and item ranges.' },
		{ name: 'pageSize', type: 'OptionalStateData<number>', description: 'Items per page (default 10); two-way synced when passed as State<number>.' },
		{ name: 'pageSizeOptions', type: 'OptionalStateData<number[]>', description: 'Renders a page-size selector when non-empty.' },
		{ name: 'showPageInput', type: 'OptionalStateData<boolean>', description: 'Replaces the active page button with an inline numeric BrInput to jump directly to a page (default false).' },
		{ name: 'showSummary', type: 'OptionalStateData<boolean>', description: 'Displays an item-range or page summary alongside controls (default false).' },
		{ name: 'siblingCount', type: 'OptionalStateData<number>', description: 'Number of sibling pages rendered on each side of the current page (default 1).' },
		{ name: 'boundaryCount', type: 'OptionalStateData<number>', description: 'Number of boundary pages always shown at start and end (default 1).' },
		{ name: 'showPrevNext', type: 'OptionalStateData<boolean>', description: 'Shows previous/next buttons (default true).' },
		{ name: 'showFirstLast', type: 'OptionalStateData<boolean>', description: 'Shows first/last jump buttons (default false).' },
		{ name: 'hideOnSinglePage', type: 'OptionalStateData<boolean>', description: 'Hides the navigation bar when totalPages <= 1 (default false).' },
		{ name: 'variant', type: 'OptionalStateData<BrPaginationVariant>', description: 'Visual button preset: outlined (default), tonal, or transparent.' },
		{ name: 'size', type: 'OptionalStateData<BrPaginationSize>', description: 'Control size preset: small or medium (default).' },
		{ name: 'disabled', type: 'OptionalStateData<boolean>', description: 'Disables all pagination controls (default false).' },
		{ name: 'onChange', type: '(page: number) => unknown', description: 'Callback invoked whenever the active page changes.' },
		{ name: 'onPageSizeChange', type: '(pageSize: number) => unknown', description: 'Callback invoked whenever pageSize changes.' },
	],
	related: ['breadcrumb', 'table', 'list', 'tabs'],
	render() {
		const page = new State(4)
		const pageSize = new State(10)
		const variant = new State<BrPaginationVariant>(BrPagination.Variant.Outlined)
		const size = new State<BrPaginationSize>(BrPagination.Size.Medium)
		const showFirstLast = new State(true)
		const showPageInput = new State(true)
		const showSummary = new State(true)
		const disabled = new State(false)

		const variantRadios = VARIANTS.map(v => {
			const checked = new State(v.value === BrPagination.Variant.Outlined)
			checked.subscribe(on => on && variant.set(v.value))
			return new BrRadioButton({
				name: 'demo-pagination-variant',
				value: v.value,
				checked,
			}, [v.label])
		})

		const sizeRadios = SIZES.map(s => {
			const checked = new State(s.value === BrPagination.Size.Medium)
			checked.subscribe(on => on && size.set(s.value))
			return new BrRadioButton({
				name: 'demo-pagination-size',
				value: s.value,
				checked,
			}, [s.label])
		})

		const pager = new BrPagination({
			page,
			totalItems: 145,
			pageSize,
			pageSizeOptions: [10, 20, 50],
			variant,
			size,
			showFirstLast,
			showPageInput,
			showSummary,
			disabled,
		})

		const stateInfo = new BrElement('p', {
			style: {
				color: 'rgba(var(--br-config-color-on-surface), 0.72)',
				fontSize: 'var(--br-config-font-size-xs)',
				margin: '0.5rem 0 0',
			},
		}, ['Page ', page, ' · ', pageSize, ' items per page'])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [el('div', { style: { width: '100%' } }, [pager, stateInfo])],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Size', sizeRadios),
					controlField('Options', [
						new BrSwitch({ checked: showSummary }, ['Summary']),
						new BrSwitch({ checked: showPageInput }, ['Page Input']),
						new BrSwitch({ checked: showFirstLast }, ['First / Last']),
						new BrSwitch({ checked: disabled }, ['Disabled']),
					]),
				],
			}),
			sectionBlock(
				'Direct totalPages Mode',
				[
					new BrPagination({
						totalPages: 8,
						page: 2,
						variant: BrPagination.Variant.Tonal,
					}),
				],
				'Use totalPages directly when total item counts are not needed.'
			),
		])
	},
}
