import type { StateData } from "../../utils/state.ts"
import type { ComponentArgs } from "../component/component.ts"
import type { BrDefaultProvider, BrDefaultScope } from "../default/default.ts"
import { State } from "../../utils/state.ts"
import { BrComponent } from "../component/component.ts"
import { createDefaultScope } from "../default/default.ts"
import './icon.css.ts'

/** Configuration options for `BrIcon`. */
export type BrIconOptions = ComponentArgs<SVGSVGElement>

/** Scoped default options inherited by descendant `BrIcon` instances via `BrIcon.Default`. */
export type BrIconDefaultOptions = Pick<BrIconOptions, 'style'>

const _iconDefault: BrDefaultScope<BrIconDefaultOptions> = createDefaultScope('br:icon:default')

/**
 * Reactive 24x24 `<svg>` icon component rendering a `<path>` from
 * `src/enums/icons.enum.ts` or a custom SVG path string.
 */
export class BrIcon extends BrComponent<SVGSVGElement> {
	#ref        ?: SVGSVGElement
	#ref_path   ?: SVGPathElement
	#icon        : StateData<string>
	#subscribers : (() => void)[] = []

	/** Creates an SVG icon component bound to static or reactive SVG path data `icon`. */
	constructor(icon: StateData<string>, options?: BrIconOptions) {
		super(
			() => document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
			options,
			_iconDefault.key
		)
		this.#icon = icon
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: SVGSVGElement): void {
		this.#ref = ref
		this.#ref.classList.add(BrIcon.Classes.Icon)
		this.#ref.setAttribute('viewBox', '0 0 24 24')

		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
		this.#ref_path = path

		if (this.#icon instanceof State) {
			path.setAttribute('d', this.#icon.value)
			const sb = this.#icon.subscribe(v => {
				this.#ref_path?.setAttribute('d', v)
			})
			this.#subscribers.push(sb)
		}
		else {
			path.setAttribute('d', this.#icon)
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