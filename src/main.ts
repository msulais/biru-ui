import { BrButton } from "./components/component"
import { State } from "./utils/state"

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	const count = new State(0)
	const btn = new BrButton(State.merge(() => `Count: ${count.value}`), {
		variant: BrButton.Variant.Colored,
		size: BrButton.Size.Medium,
		onclick: () => count.set(v => v + 1),
	})

	root.append(btn.element())
}

main()
