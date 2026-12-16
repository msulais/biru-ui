import type { BrComponent } from '../components/component/component'
import type { Router } from '../router'

/** Sidebar navigation category for grouping documentation and demo pages. */
export type DemoCategory =
	| 'Overview'
	| 'Foundations'
	| 'Layout'
	| 'Typography'
	| 'Actions'
	| 'Form Controls'
	| 'Overlays'
	| 'Feedback'
	| 'Media'
	| 'Charts'
	| 'Control Flow'
	| 'Routing'

/** Option documentation entry rendered in each page's options reference table. */
export type DemoOptionDoc = {
	name         : string
	type         : string
	defaultValue?: string
	description  : string
}

/** Code snippet entry rendered in an example or guide section. */
export type DemoExampleDoc = {
	title      ?: string
	description?: string
	code        : string
}

/** Import path, constructor signatures, and DOM anatomy metadata for a documented API. */
export type DemoApiSummary = {
	importFrom    : string
	exports       : string[]
	signatures    : string[]
	extends      ?: string
	extendsPageId?: string
	domElement   ?: string
	stylesheet   ?: string
	rootClass    ?: string
}

/** Highlighted documentation callout (`info`, `tip`, or `warning`). */
export type DemoCallout = {
	variant: 'info' | 'tip' | 'warning'
	title  : string
	text   : string
}

/** Structured prose, list, table, callout, and code guide section. */
export type DemoGuideSection = {
	id        ?: string
	title      : string
	paragraphs?: string[]
	bullets   ?: { term?: string, text: string }[]
	callouts  ?: DemoCallout[]
	code      ?: DemoExampleDoc | DemoExampleDoc[]
	table     ?: { headers: string[], rows: string[][] }
}

/** Additional grouped option reference table (e.g. sub-components or method option types). */
export type DemoOptionGroup = {
	id         ?: string
	title       : string
	inherits   ?: string
	description?: string
	options     : DemoOptionDoc[]
}

/** Public method, getter, setter, or static helper documentation entry. */
export type DemoMethodDoc = {
	name       : string
	signature  : string
	returns   ?: string
	description: string
	isStatic  ?: boolean
}

/** Static constant object or CSS design-token table rendered on a page. */
export type DemoConstantGroup = {
	name       : string
	description?: string
	entries    : { key: string, value: string, note?: string }[]
}

/** Keyboard shortcut documentation entry rendered with `<kbd>` key caps. */
export type DemoKeyboardDoc = {
	keys       : string[]
	context   ?: string
	description: string
}

/** Accessibility semantics and keyboard interaction reference for a component page. */
export type DemoAccessibilityDoc = {
	summary ?: string
	aria    ?: { attr: string, description: string }[]
	keyboard?: DemoKeyboardDoc[]
}

/** On-this-page table of contents anchor descriptor. */
export type DemoTocEntry = {
	id   : string
	title: string
	getEl: () => HTMLElement | undefined
}

/** Definition for a single page in the Biru UI interactive documentation and showcase. */
export type DemoPage = {
	id           : string
	category     : DemoCategory
	title        : string
	subtitle    ?: string
	icon         : string
	description  : string
	keywords    ?: string[]
	api         ?: DemoApiSummary
	example     ?: string | DemoExampleDoc | DemoExampleDoc[]
	guides      ?: DemoGuideSection[]
	options     ?: DemoOptionDoc[]
	optionGroups?: DemoOptionGroup[]
	inheritsArgs?: string
	methods     ?: DemoMethodDoc[]
	constants   ?: DemoConstantGroup[]
	accessibility?: DemoAccessibilityDoc
	related     ?: string[]
	render       : (router?: Router) => BrComponent<any>
}
