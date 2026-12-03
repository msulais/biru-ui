import type { BrRouter } from '../../router'
import type { DemoCategory, DemoPage } from '../types'
import { buttonPage } from './button'
import { cardPage } from './card'
import { checkboxPage } from './checkbox'
import { circularProgressIndicatorPage } from './circular-progress-indicator'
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
import { imagePage } from './image'
import { inputPage } from './input'
import { linearProgressIndicatorPage } from './linear-progress-indicator'
import { linkButtonPage } from './link-button'
import { linkPage } from './link'
import { menuPage } from './menu'
import { multiLineInputPage } from './multi-line-input'
import { createOverviewPage } from './overview'
import { popoverPage } from './popover'
import { radioButtonPage } from './radio-button'
import { routerPage } from './router'
import { sliderPage } from './slider'
import { statePage } from './state'
import { switchPage } from './switch'
import { themingPage } from './theming'
import { toggleButtonPage } from './toggle-button'
import { tooltipPage } from './tooltip'
import { videoPage } from './video'

/** Ordered sidebar navigation categories for the Biru UI documentation. */
export const DEMO_CATEGORIES: readonly DemoCategory[] = [
	'Overview',
	'Foundations',
	'Layout',
	'Typography',
	'Actions',
	'Form Controls',
	'Overlays',
	'Feedback',
	'Media',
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
		cardPage,
		headingPage,
		iconPage,
		buttonPage,
		linkPage,
		linkButtonPage,
		toggleButtonPage,
		checkboxPage,
		radioButtonPage,
		switchPage,
		sliderPage,
		inputPage,
		multiLineInputPage,
		comboboxPage,
		popoverPage,
		tooltipPage,
		menuPage,
		dialogPage,
		drawerPage,
		circularProgressIndicatorPage,
		linearProgressIndicatorPage,
		imagePage,
		videoPage,
		fragmentPage,
		ifPage,
		forPage,
		routerPage,
	]
	return pages
}
