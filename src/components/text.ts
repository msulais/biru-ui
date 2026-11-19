import type { StateData } from "../utils/state"
import type { ComponentArgs } from "./component"
import { State } from "../utils/state"
import { BrComponent } from "./component"


/** Reactive DOM `Text` node component bound to a static or `State`-wrapped string. */
export class BrText extends BrComponent<Text> {
	#ref        ?: Text
	#text       ?: StateData<string>
	#subscribers : (() => void)[] = []

	/** Creates a text node component bound to `text` and optional `ComponentArgs<Text>`. */
	constructor(text: StateData<string>, options?: Omit<ComponentArgs<Text>, 'style'>) {
		super(() => document.createTextNode(''), options)
		this.#text = text
		super.onCreate((ref) => this.#onCreate(ref))
		super.onRemove(() => this.#onRemove())
	}

	#onCreate(ref: Text): void {
		this.#ref = ref
		const text = this.#text
		if (text instanceof State) {
			this.#ref.nodeValue = text.value
			const sb = text.subscribe(v => this.#ref && (this.#ref.nodeValue = v))
			this.#subscribers.push(sb)
		}
		else if (text !== undefined) {
			this.#ref.nodeValue = text
		}
	}

	#onRemove(): void {
		this.#ref = undefined
		this.#subscribers.forEach(fn => fn())
		this.#subscribers.length = 0
	}
}
