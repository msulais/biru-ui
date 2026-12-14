import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { isValidEnumValue } from "../../utils/enums.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import './heading.css.ts'
import type { OptionalComponentChildren } from "../_utils.ts"

/** Numeric heading level (`1`–`6`) from `BrHeading.Level`. */
export type BrHeadingLevel = (typeof BrHeading.Level)[keyof typeof BrHeading.Level]

/** Semantic heading element tag (`h1` through `h6`). */
export type BrHeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

/**
 * Configuration options for `BrHeading`, supporting heading `level` (`1`–`6`)
 * alongside `BrElementOptions`.
 */
export type BrHeadingOptions = BrElementOptions<BrHeadingTag> & {
	level?: BrHeadingLevel
}

/** Scoped default options inherited by descendant `BrHeading` instances via `BrHeading.Default`. */
export type BrHeadingDefaultOptions = Pick<BrHeadingOptions, 'style' | 'level'>

const _headingDefault: BrDefaultScope<BrHeadingDefaultOptions> = createDefaultScope(
	'br:heading:default'
)

/**
 * Reactive `<h1>`–`<h6>` heading component supporting static or reactive child
 * component lists and semantic heading level selection.
 */
export class BrHeading extends BrElement<BrHeadingTag> {
	/** Creates a heading component with `BrHeadingOptions` and `children`. */
	constructor(
		options: BrHeadingOptions,
		children: OptionalComponentChildren
	) {
		super(
			() => {
				const opt = _headingDefault.resolve(options)
				const raw = opt?.level
				const level = isValidEnumValue(raw, BrHeading.Level)
					? raw
					: BrHeading.Level.H1
				return `h${level}` as BrHeadingTag
			},
			options,
			children,
			_headingDefault.key
		)
		super.onCreate((ref) => {
			ref.classList.add(BrHeading.Classes.Heading)
		})
	}

	/** Scoped default provider propagating `BrHeadingDefaultOptions` to descendant `BrHeading` components. */
	static Default: BrDefaultProvider<BrHeadingDefaultOptions> = _headingDefault.Default

	/** CSS class names applied by `BrHeading`. */
	static Classes = {
		Heading: 'br:heading'
	} as const

	/** Available heading levels (`<h1>` through `<h6>`). */
	static Level = {
		H1: 1,
		H2: 2,
		H3: 3,
		H4: 4,
		H5: 5,
		H6: 6,
	} as const
}
