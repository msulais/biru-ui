import './styles/variables.css.ts'
import './styles/global.css.ts'
import { createDemoApp } from './demo/app'

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	root.replaceChildren(createDemoApp().element())
}

main()
