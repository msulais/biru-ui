import type { BrRouter } from '../../router'
import type { DemoCategory, DemoPage } from '../types'
import { buttonPage } from './button'
import { checkboxPage } from './checkbox'
import { comboboxPage } from './combobox'
import { componentPage } from './component'
import { defaultPage } from './default'
import { dialogPage } from './dialog'
import { drawerPage } from './drawer'
import { elementPage } from './element'
import { forPage } from './for'
import { fragmentPage } from './fragment'
import { gettingStartedPage } from './getting-started'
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
import { statePage } from './state'
import { switchPage } from './switch'
import { textPage } from './text'
import { themingPage } from './theming'

/** Ordered sidebar navigation categories for the Biru UI documentation. */
export const DEMO_CATEGORIES: readonly DemoCategory[] = [
	'Overview',
	'Foundations',
	'Typography',
	'Actions',
	'Form Controls',
	'Overlays',
	'Control Flow',
	'Routing',
] as const

/** Builds the complete ordered list of documentation and demo pages wired to `router`. */
export function createDemoPages(router?: BrRouter): DemoPage[] {
	let pages: DemoPage[] = []
	const overview = createOverviewPage(() => pages, router)
	pages = [
		overview,
		gettingStartedPage,
		statePage,
		componentPage,
		elementPage,
		defaultPage,
		themingPage,
		headingPage,
		paragraphPage,
		textPage,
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
