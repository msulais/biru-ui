import type { OptionalStateData } from "../../utils/state.ts"
import type { BrElementOptions } from "../element/element.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { createDefaultScope } from "../default/default.ts"
import { BrElement } from "../element/element.ts"
import './icon.css.ts'

/** Configuration options for `BrIcon`. */
export type BrIconOptions = BrElementOptions<'svg'>

/** Scoped default options inherited by descendant `BrIcon` instances via `BrIcon.Default`. */
export type BrIconDefaultOptions = Pick<BrIconOptions, 'style'>

const _iconDefault: BrDefaultScope<BrIconDefaultOptions> = createDefaultScope('br:icon:default')

/**
 * Reactive 24x24 `<svg>` icon component rendering a `<path>` from
 * `src/enums/icons.enum.ts` or a custom SVG path string.
 */
export class BrIcon extends BrElement<'svg'> {
	#ref        ?: SVGSVGElement
	#ref_path   ?: SVGPathElement
	#icon        : OptionalStateData<string>
	#subscribers : (() => void)[] = []

	/** Creates an SVG icon component bound to static or reactive SVG path data `icon`. */
	constructor(icon: OptionalStateData<string>, options?: BrIconOptions) {
		super('svg', options, undefined, _iconDefault.key)
		this.#icon = icon
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#setPath(d: string | undefined): void {
		if (!this.#ref_path) {
			return
		}

		if (d && d.trim() !== '') {
			this.#ref_path.setAttribute('d', d)
		}
		else {
			this.#ref_path.removeAttribute('d')
		}
	}

	#onCreate(ref: SVGSVGElement): void {
		this.#ref = ref
		this.#ref.classList.add(BrIcon.Classes.Icon)
		this.#ref.setAttribute('viewBox', '0 0 24 24')

		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
		this.#ref_path = path

		if (this.#icon instanceof State) {
			const sb = this.#icon.subscribe(v => {
				this.#setPath(v)
			}, true)
			this.#subscribers.push(sb)
		}
		else {
			this.#setPath(this.#icon)
		}

		this.#ref.replaceChildren(path)
	}

	#onRemove(): void {
		this.#ref_path?.remove()
		this.#ref_path = undefined
		this.#ref = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	/** Scoped default provider propagating `BrIconDefaultOptions` to descendant `BrIcon` components. */
	static Default: BrDefaultProvider<BrIconDefaultOptions> = _iconDefault.Default

	/** CSS class names applied by `BrIcon`. */
	static Classes = {
		Icon: 'br:icon'
	} as const
}