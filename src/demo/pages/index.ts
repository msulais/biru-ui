import type { Router } from '../../router'
import type { DemoCategory, DemoPage } from '../types'
import { barChartPage } from './bar-chart'
import { breadcrumbPage } from './breadcrumb'
import { buttonPage } from './button'
import { cardPage } from './card'
import { checkboxPage } from './checkbox'
import { chipPage } from './chip'
import { circularProgressIndicatorPage } from './circular-progress-indicator'
import { colorPickerPage } from './color-picker'
import { colorPickerViewPage } from './color-picker-view'
import { comboboxPage } from './combobox'
import { componentPage } from './component'
import { configPage } from './config'
import { contextPage } from './context'
import { dateInputPage } from './date-input'
import { datePickerPage } from './date-picker'
import { datePickerViewPage } from './date-picker-view'
import { defaultPage } from './default'
import { dialogPage } from './dialog'
import { drawerPage } from './drawer'
import { elementPage } from './element'
import { expanderPage } from './expander'
import { filePickerAreaPage } from './file-picker-area'
import { forPage } from './for'
import { fragmentPage } from './fragment'
import { gaugeChartPage } from './gauge-chart'
import { gettingStartedPage } from './getting-started'
import { headingPage } from './heading'
import { heatmapChartPage } from './heatmap-chart'
import { iconPage } from './icon'
import { ifPage } from './if'
import { imagePage } from './image'
import { inputPage } from './input'
import { lineChartPage } from './line-chart'
import { linearProgressIndicatorPage } from './linear-progress-indicator'
import { linkButtonPage } from './link-button'
import { linkPage } from './link'
import { listPage } from './list'
import { menuPage } from './menu'
import { multiLineInputPage } from './multi-line-input'
import { navigationRailPage } from './navigation-rail'
import { createOverviewPage } from './overview'
import { paginationPage } from './pagination'
import { pieChartPage } from './pie-chart'
import { popoverPage } from './popover'
import { radarChartPage } from './radar-chart'
import { radioButtonPage } from './radio-button'
import { routerPage } from './router'
import { scatterChartPage } from './scatter-chart'
import { scrollAreaPage } from './scroll-area'
import { skeletonPage } from './skeleton'
import { sliderPage } from './slider'
import { snackbarPage } from './snackbar'
import { sparklinePage } from './sparkline'
import { statePage } from './state'
import { switchPage } from './switch'
import { tablePage } from './table'
import { tabsPage } from './tabs'
import { themingPage } from './theming'
import { timeInputPage } from './time-input'
import { timePickerPage } from './time-picker'
import { toggleButtonPage } from './toggle-button'
import { toolbarPage } from './toolbar'
import { tooltipPage } from './tooltip'
import { transitionPage } from './transition'
import { treePage } from './tree'
import { videoPage } from './video'
import { wysiwygEditorPage } from './wysiwyg-editor'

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
	'Charts',
	'Control Flow',
	'Routing',
] as const

/** Builds the complete ordered list of documentation and demo pages wired to `router`. */
export function createDemoPages(router?: Router): DemoPage[] {
	let pages: DemoPage[] = []
	const overview = createOverviewPage(() => pages, router)
	pages = [
		overview,
		gettingStartedPage,
		statePage,
		componentPage,
		elementPage,
		defaultPage,
		contextPage,
		configPage,
		themingPage,
		cardPage,
		breadcrumbPage,
		expanderPage,
		listPage,
		navigationRailPage,
		paginationPage,
		toolbarPage,
		treePage,
		scrollAreaPage,
		tablePage,
		tabsPage,
		headingPage,
		iconPage,
		buttonPage,
		linkPage,
		linkButtonPage,
		toggleButtonPage,
		chipPage,
		checkboxPage,
		radioButtonPage,
		switchPage,
		sliderPage,
		inputPage,
		multiLineInputPage,
		wysiwygEditorPage,
		comboboxPage,
		filePickerAreaPage,
		colorPickerViewPage,
		datePickerViewPage,
		dateInputPage,
		timeInputPage,
		popoverPage,
		tooltipPage,
		menuPage,
		colorPickerPage,
		datePickerPage,
		timePickerPage,
		dialogPage,
		drawerPage,
		circularProgressIndicatorPage,
		linearProgressIndicatorPage,
		skeletonPage,
		snackbarPage,
		imagePage,
		videoPage,
		barChartPage,
		lineChartPage,
		pieChartPage,
		scatterChartPage,
		radarChartPage,
		gaugeChartPage,
		heatmapChartPage,
		sparklinePage,
		fragmentPage,
		ifPage,
		forPage,
		transitionPage,
		routerPage,
	]
	return pages
}
