import type { StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { State } from "../utils/state"
import { BrComponent } from "./component"
import { createDefaultScope } from "./default"
import './span.scss'

/** Configuration options for `BrSpan`. */
export type BrSpanOptions = ComponentArgs<HTMLSpanElement>

/** Scoped default options inherited by descendant `BrSpan` instances via `BrSpan.Default`. */
export type BrSpanDefaultOptions = Pick<BrSpanOptions, 'style'>

const _spanDefault = createDefaultScope<BrSpanDefaultOptions>('br:span:default')

/** Reactive `<span>` element component bound to a static or `State`-wrapped string. */
export class BrSpan extends BrComponent<HTMLSpanElement> {
	#ref        ?: HTMLSpanElement
	#text        : StateData<string>
	#subscribers : (() => void)[] = []

	/** Creates a span element component bound to `text` and optional `BrSpanOptions`. */
	constructor(text: StateData<string>, options?: BrSpanOptions) {
		super(() => document.createElement('span'), options, _spanDefault.key)
		this.#text = text
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: HTMLSpanElement): void {
		this.#ref = ref
		this.#ref.classList.add(BrSpan.Classes.Span)

		const text = this.#text
		if (text instanceof State) {
			const sb = text.subscribe(v => {
				if (this.#ref) {
					this.#ref.textContent = v
				}
			}, true)
			this.#subscribers.push(sb)
		}
		else {
			this.#ref.textContent = text
		}
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}

	/** Scoped default provider propagating `BrSpanDefaultOptions` to descendant `BrSpan` components. */
	static Default = _spanDefault.Default

	/** CSS class names applied by `BrSpan`. */
	static Classes = {
		Span: 'br:span'
	} as const
}
