import type { BrElementChildren, BrElementOptions } from "./element"
import { createDefaultScope } from "./default"
import { BrElement } from "./element"
import './paragraph.scss'

/** Configuration options for `BrParagraph`. */
export type BrParagraphOptions = BrElementOptions<'p'>

/** Scoped default options inherited by descendant `BrParagraph` instances via `BrParagraph.Default`. */
export type BrParagraphDefaultOptions = Pick<BrParagraphOptions, 'style'>

const _paragraphDefault = createDefaultScope<BrParagraphDefaultOptions>('br:paragraph:default')

/**
 * Reactive `<p>` component supporting static or reactive child component lists.
 */
export class BrParagraph extends BrElement<'p'> {
	/** Creates a paragraph component with `BrParagraphOptions` and `children`. */
	constructor(
		options: BrParagraphOptions,
		children: BrElementChildren
	) {
		super('p', options, children, _paragraphDefault.key)
		super.onCreate((ref) => {
			ref.classList.add(BrParagraph.Classes.Paragraph)
		})
	}

	/** Scoped default provider propagating `BrParagraphDefaultOptions` to descendant `BrParagraph` components. */
	static Default = _paragraphDefault.Default

	/** CSS class names applied by `BrParagraph`. */
	static Classes = {
		Paragraph: 'br:paragraph'
	} as const
}
