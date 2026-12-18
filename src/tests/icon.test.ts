import { describe, expect, it } from "vitest"
import type { MockElement } from "./_mock-dom"
import "./_mock-dom"
import { BrIcon } from "../components/icon/icon"
import { css as iconCss } from "../components/icon/icon.css"
import { Add, Check, Close } from "../enums/icons.enum"
import { State } from "../utils/state"

describe("BrIcon", () => {
	it("exports Classes constants", () => {
		expect(BrIcon.Classes.Icon).toBe("br:icon")
	})

	it("renders 24x24 svg and path from icons.enum.ts or custom SVG path string", () => {
		const builtIn = new BrIcon(Add)
		const builtInEl = builtIn.element() as unknown as MockElement
		const builtInPath = builtInEl.children[0] as MockElement

		expect(builtInEl.tagName).toBe("SVG")
		expect(builtInEl.classList.contains("br:icon")).toBe(true)
		expect(builtInEl.getAttribute("viewBox")).toBe("0 0 24 24")
		expect(builtInEl.children.length).toBe(1)
		expect(builtInPath.tagName).toBe("PATH")
		expect(builtInPath.getAttribute("d")).toBe(Add)

		const customPath = "M2 2h12v12H2z"
		const custom = new BrIcon(customPath)
		const customEl = custom.element() as unknown as MockElement
		expect((customEl.children[0] as MockElement).getAttribute("d")).toBe(customPath)
	})

	it("updates path reactively with State and unsubscribes on remove()", () => {
		const pathState = new State<string>(Add)
		const icon = new BrIcon(pathState)
		const el = icon.element() as unknown as MockElement
		const pathEl = el.children[0] as MockElement

		expect(pathEl.getAttribute("d")).toBe(Add)

		pathState.set(Check)
		expect(pathEl.getAttribute("d")).toBe(Check)

		icon.remove()
		expect(el.removed).toBe(true)
		expect(pathEl.removed).toBe(true)

		pathState.set(Close)
		expect(pathEl.getAttribute("d")).toBe(Check)
	})

	it("omits or removes the d attribute when icon path is undefined or empty", () => {
		const emptyStatic = new BrIcon(undefined)
		const emptyStaticEl = emptyStatic.element() as unknown as MockElement
		const emptyStaticPath = emptyStaticEl.children[0] as MockElement
		expect(emptyStaticPath.getAttribute("d")).toBeNull()

		const pathState = new State<string | undefined>(undefined)
		const reactive = new BrIcon(pathState)
		const reactiveEl = reactive.element() as unknown as MockElement
		const reactivePath = reactiveEl.children[0] as MockElement
		expect(reactivePath.getAttribute("d")).toBeNull()

		pathState.set(Add)
		expect(reactivePath.getAttribute("d")).toBe(Add)

		pathState.set("")
		expect(reactivePath.getAttribute("d")).toBeNull()

		pathState.set(Check)
		expect(reactivePath.getAttribute("d")).toBe(Check)

		pathState.set(undefined)
		expect(reactivePath.getAttribute("d")).toBeNull()
	})

	it("uses density-aware --br-config-space-xl fallback in icon stylesheet", () => {
		expect(iconCss).toContain(".br\\:icon{")
		expect(iconCss).toContain("height:var(--br-icon-size, var(--br-config-space-xl))")
		expect(iconCss).toContain("width:var(--br-icon-size, var(--br-config-space-xl))")
	})
})
