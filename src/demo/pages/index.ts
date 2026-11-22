import type { BrRouter } from '../../router'
import type { DemoCategory, DemoPage } from '../types'
import { buttonPage } from './button'
import { checkboxPage } from './checkbox'
import { comboboxPage } from './combobox'
import { dialogPage } from './dialog'
import { drawerPage } from './drawer'
import { forPage } from './for'
import { fragmentPage } from './fragment'
import { headingPage } from './heading'
import { iconPage } from './icon'
import { ifPage } from './if'
import { inputPage } from './input'
import { linkButtonPage } from './link-button'
import { linkPage } from './link'
import { multiLineInputPage } from './multi-line-input'
import { createOverviewPage } from './overview'
import { paragraphPage } from './paragraph'
import { popoverPage } from './popover'
import { radioButtonPage } from './radio-button'
import { routerPage } from './router'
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
	'Control Flow',
	'Routing',
] as const

/** Builds the complete ordered list of demo pages wired to `router`. */
export function createDemoPages(router?: BrRouter): DemoPage[] {
	let pages: DemoPage[] = []
	const overview = createOverviewPage(() => pages, router)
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
		inputPage,
		multiLineInputPage,
		comboboxPage,
		popoverPage,
		dialogPage,
		drawerPage,
		fragmentPage,
		ifPage,
		forPage,
		routerPage,
	]
	return pages
}
