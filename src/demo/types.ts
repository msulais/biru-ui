import type { BrComponent } from '../components/component'

/** Sidebar navigation category for grouping demo pages. */
export type DemoCategory =
	| 'Overview'
	| 'Typography'
	| 'Actions'
	| 'Form Controls'
	| 'Overlays'

/** Option documentation entry rendered in each component page's options table. */
export type DemoOptionDoc = {
	name         : string
	type         : string
	defaultValue?: string
	description  : string
}

/** Definition for a single page in the Biru UI interactive demo. */
export type DemoPage = {
	id         : string
	category   : DemoCategory
	title      : string
	subtitle  ?: string
	icon       : string
	description: string
	options   ?: DemoOptionDoc[]
	render     : () => BrComponent<any>
}
