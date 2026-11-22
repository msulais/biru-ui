import type { BrComponent } from '../components/component'
import type { BrRouter } from '../router'

/** Sidebar navigation category for grouping demo pages. */
export type DemoCategory =
	| 'Overview'
	| 'Typography'
	| 'Actions'
	| 'Form Controls'
	| 'Overlays'
	| 'Control Flow'
	| 'Routing'

/** Option documentation entry rendered in each component page's options table. */
export type DemoOptionDoc = {
	name         : string
	type         : string
	defaultValue?: string
	description  : string
}

/** Code snippet entry rendered in a demo page's Implementation Example section. */
export type DemoExampleDoc = {
	title      ?: string
	description?: string
	code        : string
}

/** Definition for a single page in the Biru UI interactive demo. */
export type DemoPage = {
	id         : string
	category   : DemoCategory
	title      : string
	subtitle  ?: string
	icon       : string
	description: string
	example   ?: string | DemoExampleDoc | DemoExampleDoc[]
	options   ?: DemoOptionDoc[]
	render     : (router?: BrRouter) => BrComponent<any>
}
