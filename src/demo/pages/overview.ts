import type { BrRouter } from '../../router'
import type { DemoCategory, DemoPage } from '../types'
import { ChevronRight, Home, RocketLaunch } from '../../enums/icons.enum'
import { BrHeading } from '../../components/heading'
import { BrIcon } from '../../components/icon'
import { BrLinkButton } from '../../components/link-button'
import { BrParagraph } from '../../components/paragraph'
import { BrText } from '../../components/text'
import { codeTag, el, sectionBlock } from '../helpers'

const COMPONENT_CATEGORIES: DemoCategory[] = [
	'Foundations',
	'Typography',
	'Actions',
	'Form Controls',
	'Overlays',
	'Control Flow',
	'Routing',
]

/** Creates the overview landing page displaying categorized documentation directory cards. */
export function createOverviewPage(
	getPages: () => DemoPage[],
	router?: BrRouter
): DemoPage {
	return {
		id: 'overview',
		category: 'Overview',
		title: 'Overview',
		subtitle: 'Biru UI · Zero-VDOM',
		icon: Home,
		keywords: [
			'overview',
			'home',
			'directory',
			'index',
			'biru',
			'components',
			'documentation',
		],
		description: 'Lightweight, zero-VDOM reactive UI library built with vanilla '
			+ 'TypeScript, native DOM APIs, fine-grained State bindings, and SCSS design tokens.',
		example: {
			title: 'Quick Start · src/main.ts',
			code: [
				"import './styles/variables.scss'",
				"import './styles/global.scss'",
				"import { State } from './utils/state'",
				"import { BrButton } from './components/button'",
				"import { BrText } from './components/text'",
				'',
				'const count = new State(0)',
				'const label = State.computed(() => `Count: ${count.value}`)',
				'',
				'const btn = new BrButton({',
				'\tvariant: [BrButton.Variant.Filled],',
				'\tsize: BrButton.Size.Medium,',
				'\tevents: {',
				'\t\tclick: () => count.set(v => v + 1),',
				'\t},',
				'}, [new BrText(label)])',
				'',
				"const root = document.querySelector('#app') ?? document.body",
				'root.append(btn.element())',
			].join('\n'),
		},
		guides: [
			{
				title: 'Core Architecture Highlights',
				bullets: [
					{
						term: 'Fine-grained reactivity',
						text: '`State<T>` containers with `State.batch()`, auto-tracked `State.effect()`, '
							+ 'and lazy sleep/wake `State.computed()` derived values.',
					},
					{
						term: 'Lazy DOM lifecycle',
						text: '`BrComponent` defers node creation until `.element()` and releases styles, '
							+ 'event listeners, and subscriptions cleanly on `.remove()`.',
					},
					{
						term: 'Zero-wrapper control flow & routing',
						text: '`BrFragment`, `BrIf`, `BrFor`, `BrView`, and `BrViews` reconcile DOM ranges '
							+ 'between `Comment` markers while keeping CSS selectors intact.',
					},
					{
						term: 'Native web platform primitives',
						text: 'Built directly on Popover API (`BrPopover`), modal `<dialog>` (`BrDialog`, '
							+ '`BrDrawer`), `field-sizing: content` (`BrMultiLineInput`), and History API (`BrRouter`).',
					},
				],
			},
		],
		related: ['getting-started', 'state', 'component', 'theming', 'router'],
		render: () => {
			const pages = getPages().filter(p => p.id !== 'overview' && p.id !== 'getting-started')
			const sections = COMPONENT_CATEGORIES.map(cat => {
				const items = pages.filter(p => p.category === cat)
				const cards = items.map(page => (
					el('article', [
						el('div', [
							new BrIcon(page.icon),
							el('div', [
								new BrHeading({
									level: BrHeading.Level.H5,
								}, [new BrText(page.title)]),
								...(page.subtitle ? [codeTag(page.subtitle)] : []),
							], {
								attrs: { 'data-demo': 'card-title' },
							}),
						], {
							attrs: { 'data-demo': 'card-head' },
						}),
						new BrParagraph({}, [new BrText(page.description)]),
						el('div', [
							new BrLinkButton({
								router,
								href: `/${page.id}`,
								variant: [BrLinkButton.Variant.Tonal, BrLinkButton.Variant.Colored],
								size: BrLinkButton.Size.Small,
							}, [
								new BrText('Explore'),
								new BrIcon(ChevronRight),
							]),
						], {
							attrs: { 'data-demo': 'card-actions' },
						}),
					], {
						attrs: { 'data-demo': 'overview-card' },
					})
				))

				return sectionBlock(cat, [
					el('div', cards, { attrs: { 'data-demo': 'overview-grid' } }),
				])
			})

			return el('div', [
				el('div', [
					el('div', [
						codeTag(`${pages.length} Documented Modules`),
						codeTag('State / Effect / Batch'),
						codeTag('BrFragment / BrIf / BrFor'),
						codeTag('BrRouter / BrView / BrViews'),
						codeTag('Light / Dark / System'),
					], {
						attrs: { 'data-demo': 'pill-row' },
					}),
					el('div', [
						new BrLinkButton({
							router,
							href: '/getting-started',
							variant: [BrLinkButton.Variant.Filled, BrLinkButton.Variant.Colored],
							size: BrLinkButton.Size.Small,
						}, [
							new BrIcon(RocketLaunch),
							new BrText('Getting Started Guide'),
							new BrIcon(ChevronRight),
						]),
						new BrLinkButton({
							router,
							href: '/state',
							variant: [BrLinkButton.Variant.Outlined],
							size: BrLinkButton.Size.Small,
						}, [
							new BrText('Reactivity (State)'),
						]),
						new BrLinkButton({
							router,
							href: '/theming',
							variant: [BrLinkButton.Variant.Outlined],
							size: BrLinkButton.Size.Small,
						}, [
							new BrText('Theming & Tokens'),
						]),
					], {
						attrs: { 'data-demo': 'row-wrap' },
					}),
				], {
					attrs: { 'data-demo': 'stack-tight' },
				}),
				...sections,
			], {
				attrs: { 'data-demo': 'stack' },
			})
		},
	}
}
