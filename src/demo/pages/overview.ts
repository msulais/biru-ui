import type { BrRouter } from '../../router'
import type { DemoCategory, DemoPage } from '../types'
import { ChevronRight, Home } from '../../enums/icons.enum'
import { BrHeading } from '../../components/heading'
import { BrIcon } from '../../components/icon'
import { BrLinkButton } from '../../components/link-button'
import { BrParagraph } from '../../components/paragraph'
import { BrText } from '../../components/text'
import { codeTag, el, sectionBlock } from '../helpers'

const COMPONENT_CATEGORIES: DemoCategory[] = [
	'Typography',
	'Actions',
	'Form Controls',
	'Overlays',
	'Control Flow',
	'Routing',
]

/** Creates the overview landing page displaying categorized component directory cards. */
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
		description: 'Lightweight, zero-VDOM reactive UI primitives built with vanilla '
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
				'const label = State.merge(() => `Count: ${count.value}`)',
				'',
				'const btn = new BrButton([new BrText(label)], {',
				'\tvariant: [BrButton.Variant.Filled],',
				'\tsize: BrButton.Size.Medium,',
				'\tevents: {',
				'\t\tclick: () => count.set(v => v + 1),',
				'\t},',
				'})',
				'',
				"const root = document.querySelector('#app') ?? document.body",
				'root.append(btn.element())',
			].join('\n'),
		},
		render: () => {
			const pages = getPages().filter(p => p.id !== 'overview')
			const sections = COMPONENT_CATEGORIES.map(cat => {
				const items = pages.filter(p => p.category === cat)
				const cards = items.map(page => (
					el('article', [
						el('div', [
							new BrIcon(page.icon),
							el('div', [
								new BrHeading([new BrText(page.title)], {
									level: BrHeading.Level.H5,
								}),
								...(page.subtitle ? [codeTag(page.subtitle)] : []),
							], {
								attrs: { 'data-demo': 'card-title' },
							}),
						], {
							attrs: { 'data-demo': 'card-head' },
						}),
						new BrParagraph([new BrText(page.description)]),
						el('div', [
							new BrLinkButton([
								new BrText('Explore'),
								new BrIcon(ChevronRight),
							], {
								router,
								href: `/${page.id}`,
								variant: [BrLinkButton.Variant.Tonal, BrLinkButton.Variant.Colored],
								size: BrLinkButton.Size.Small,
							}),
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
						codeTag(`${pages.length} Primitives`),
						codeTag('State / Effect / Batch'),
						codeTag('BrFragment / BrIf / BrFor'),
						codeTag('BrRouter / BrView / BrViews'),
						codeTag('Light / Dark / System'),
					], {
						attrs: { 'data-demo': 'pill-row' },
					}),
				], {
					attrs: { 'data-demo': 'overview-intro' },
				}),
				...sections,
			], {
				attrs: { 'data-demo': 'stack' },
			})
		},
	}
}
