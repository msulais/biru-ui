import type { DemoCategory, DemoPage } from '../types'
import { ChevronRight, Home } from '../../enums/icons.enum'
import { BrButton } from '../../components/button'
import { BrHeading } from '../../components/heading'
import { BrIcon } from '../../components/icon'
import { BrParagraph } from '../../components/paragraph'
import { BrText } from '../../components/text'
import { codeTag, el, sectionBlock } from '../helpers'

const COMPONENT_CATEGORIES: DemoCategory[] = [
	'Typography',
	'Actions',
	'Form Controls',
	'Overlays',
]

/** Creates the overview landing page displaying categorized component directory cards. */
export function createOverviewPage(
	getPages: () => DemoPage[],
	onNavigate: (id: string) => void
): DemoPage {
	return {
		id: 'overview',
		category: 'Overview',
		title: 'Overview',
		subtitle: 'Biru UI · Zero-VDOM',
		icon: Home,
		description: 'Lightweight, zero-VDOM reactive UI primitives built with vanilla '
			+ 'TypeScript, native DOM APIs, fine-grained State bindings, and SCSS design tokens.',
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
							new BrButton([
								new BrText('Explore'),
								new BrIcon(ChevronRight),
							], {
								variant: [BrButton.Variant.Tonal, BrButton.Variant.Colored],
								size: BrButton.Size.Small,
								events: {
									click: () => onNavigate(page.id),
								},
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
						codeTag(`${pages.length} Components`),
						codeTag('State / Effect / Batch'),
						codeTag('Light / Dark / System'),
						codeTag('Responsive BrDrawer'),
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
