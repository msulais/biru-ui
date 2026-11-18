import './styles/variables.scss'
import { BrButton } from "./components/button"
import { State } from "./utils/state"
import { BrText } from './components/text'

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	const count = new State(0)
	const a = State.merge(() => `Count: ${count.value}`)
	const btn = new BrButton([
		new BrText(a),
	], {
		style: {
			'font-size': State.merge(() => Math.max(14, count.value) + 'px')
		},
		variant: [BrButton.Variant.Colored],
		size: BrButton.Size.Small,
		events: {
			click: () => count.set(v => v + 1),
		}
	})

	const h1 = document.createElement('h1')
	count.subscribe(v => {
		h1.textContent = '<tada>: ' + v
	})
	root.append(btn.element(), h1)
}

main()
