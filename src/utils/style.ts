import { State, type StateData } from "./state"

export type StyleDeclarations = {
	[K in keyof CSSStyleDeclaration as K extends string ? (CSSStyleDeclaration[K] extends string ? K : never) : never]?: StateData<string>
} & {
	[customProp: `--${string}`]: StateData<string | number>
}

export class Style {
	#sheet?: CSSStyleSheet
	#declarations?: StyleDeclarations

	constructor(init?: string | StyleDeclarations) {
		if (typeof init === 'string') {
			this.#sheet = new CSSStyleSheet()
			this.#sheet.replaceSync(init)
		}
		else if (init && typeof init === 'object') {
			this.#declarations = init
		}
	}

	get sheet(): CSSStyleSheet | undefined {
		return this.#sheet
	}

	public applyTo(element: Element): () => void {
		if (this.#sheet && !document.adoptedStyleSheets.includes(this.#sheet)) {
			document.adoptedStyleSheets.push(this.#sheet)
		}

		const unsubscribers: (() => void)[] = []

		if (this.#declarations && (element instanceof HTMLElement || element instanceof SVGElement)) {
			const setProperty = (prop: string, value: string | number) => {
				if (prop.startsWith('--') || prop.includes('-')) {
					element.style.setProperty(prop, String(value))
				}
				else {
					(element.style as unknown as Record<string, string>)[prop] = String(value)
				}
			}

			for (const [prop, val] of Object.entries(this.#declarations)) {
				if (val === undefined) {
					continue
				}

				if (val instanceof State) {
					setProperty(prop, val.value)
					unsubscribers.push(val.subscribe(v => setProperty(prop, v)))
				}
				else {
					setProperty(prop, val)
				}
			}
		}

		return () => {
			unsubscribers.forEach(fn => fn())
			unsubscribers.length = 0
		}
	}
}