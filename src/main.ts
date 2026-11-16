import './styles/variables.scss'
import { BrButton } from "./components/component"
import { State } from "./utils/state"

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	const count = new State(0)
	const a = State.merge(() => `Count: ${count.value}`)
	const btn = new BrButton(a, {
		variant: BrButton.Variant.Colored,
		size: BrButton.Size.Medium,
		onclick: () => count.set(v => v + 1),
	})

	const h1 = document.createElement('h1')
	count.subscribe(v => {
		h1.textContent = '<tada>: ' + v
	})
	root.append(btn.element(), h1)
}

main()
