import type { DemoCategory, DemoPage } from '../types'
import { buttonPage } from './button'
import { checkboxPage } from './checkbox'
import { dialogPage } from './dialog'
import { drawerPage } from './drawer'
import { headingPage } from './heading'
import { iconPage } from './icon'
import { linkButtonPage } from './link-button'
import { linkPage } from './link'
import { createOverviewPage } from './overview'
import { paragraphPage } from './paragraph'
import { popoverPage } from './popover'
import { radioButtonPage } from './radio-button'
import { sliderPage } from './slider'
import { switchPage } from './switch'
import { textSpanPage } from './text-span'

/** Ordered sidebar navigation categories for the Biru UI demo. */
export const DEMO_CATEGORIES: readonly DemoCategory[] = [
	'Overview',
	'Typography',
	'Actions',
	'Form Controls',
	'Overlays',
] as const

/** Builds the complete ordered list of demo pages wired to `onNavigate`. */
export function createDemoPages(onNavigate: (id: string) => void): DemoPage[] {
	let pages: DemoPage[] = []
	const overview = createOverviewPage(() => pages, onNavigate)
	pages = [
		overview,
		headingPage,
		paragraphPage,
		textSpanPage,
		iconPage,
		buttonPage,
		linkPage,
		linkButtonPage,
		checkboxPage,
		radioButtonPage,
		switchPage,
		sliderPage,
		popoverPage,
		dialogPage,
		drawerPage,
	]
	return pages
}
