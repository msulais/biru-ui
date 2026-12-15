import { describe, expect, it } from "vitest"
import type { ComponentChildValue, ComponentChildren } from "../components/_utils"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { BrButton } from "../components/button/button"
import { css as buttonCss } from "../components/button/button.css"
import { State } from "../utils/state"

describe("BrButton", () => {
	it("exports Variant, Size, Type, Attributes, and Classes constants", () => {
		expect(BrButton.Attributes.Variant).toBe("br:variant")
		expect(BrButton.Attributes.Size).toBe("br:size")
		expect(BrButton.Classes.Button).toBe("br:button")

		expect(BrButton.Variant.Filled).toBe("filled")
		expect(BrButton.Variant.Tonal).toBe("tonal")
		expect(BrButton.Variant.Colored).toBe("colored")
		expect(BrButton.Variant.Outlined).toBe("outlined")
		expect(BrButton.Variant.Icon).toBe("icon")

		expect(BrButton.Size.Small).toBe("small")
		expect(BrButton.Size.Medium).toBe("medium")
		expect(BrButton.Size.Large).toBe("large")

		expect(BrButton.Type.Button).toBe("button")
		expect(BrButton.Type.Submit).toBe("submit")
		expect(BrButton.Type.Reset).toBe("reset")
	})

	it("renders button element with class br:button and child components", () => {
		const btn = new BrButton({}, ["Click me"])
		const el = btn.element() as unknown as MockElement

		expect(el.tagName).toBe("BUTTON")
		expect(el.type).toBe("button")
		expect(el.classList.contains("br:button")).toBe(true)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:size")).toBeNull()
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Click me")
	})

	it("applies static variant array, size, and type options", () => {
		const btn = new BrButton({
			variant: [BrButton.Variant.Outlined, BrButton.Variant.Colored],
			size: BrButton.Size.Large,
			type: BrButton.Type.Submit,
		}, ["Multi"])
		const el = btn.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("outlined colored")
		expect(el.getAttribute("br:size")).toBe("large")
		expect(el.type).toBe("submit")

		const iconBtn = new BrButton({
			variant: [BrButton.Variant.Icon, BrButton.Variant.Filled],
			size: BrButton.Size.Small,
		}, [])
		const iconEl = iconBtn.element() as unknown as MockElement

		expect(iconEl.getAttribute("br:variant")).toBe("icon filled")
		expect(iconEl.getAttribute("br:size")).toBe("small")
	})

	it("reactively updates type via State and cleans up on remove()", () => {
		type ButtonType = (typeof BrButton.Type)[keyof typeof BrButton.Type]
		const type = new State<ButtonType | undefined>(BrButton.Type.Submit)
		const btn = new BrButton({ type }, ["Submit"])
		const el = btn.element() as unknown as MockElement

		expect(el.type).toBe("submit")

		type.set(BrButton.Type.Reset)
		expect(el.type).toBe("reset")

		type.set(undefined)
		expect(el.type).toBe("button")

		btn.remove()
		type.set(BrButton.Type.Submit)
		expect(el.type).toBe("button")
	})

	it("reactively updates variant and size attributes via State", () => {
		type VariantValue = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
		type SizeValue = (typeof BrButton.Size)[keyof typeof BrButton.Size]
		const variant = new State<VariantValue[]>([BrButton.Variant.Tonal])
		const size = new State<SizeValue | undefined>(BrButton.Size.Small)
		const btn = new BrButton({ variant, size }, ["Reactive"])
		const el = btn.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:size")).toBe("small")

		variant.set([BrButton.Variant.Outlined, BrButton.Variant.Filled])
		size.set(BrButton.Size.Medium)
		expect(el.getAttribute("br:variant")).toBe("outlined filled")
		expect(el.getAttribute("br:size")).toBe("medium")

		variant.set([])
		size.set(undefined)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:size")).toBeNull()
	})

	it("replaces and cleans up an individual reactive child State", () => {
		let firstRemoved = false
		const first = new BrComponent(() => document.createTextNode("First"), {
			onRemove: () => {
				firstRemoved = true
			},
		})
		const second = new BrComponent(() => document.createTextNode("Second"))
		const childState = new State<BrComponent<any>>(first)
		const btn = new BrButton({}, [childState])
		const el = btn.element() as unknown as MockElement

		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("First")

		childState.set(second)
		expect(firstRemoved).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Second")
	})

	it("subscribes to initial State children inside a State children array, replaces arrays cleanly, and clears on undefined", () => {
		let oldChildRemoved = false
		const oldLabel = new State("One")
		const oldChild = new BrComponent(() => document.createTextNode(oldLabel.value), {
			effect: (ref) => {
				ref.nodeValue = oldLabel.value
			},
			onRemove: () => {
				oldChildRemoved = true
			},
		})
		const dynamicSlot = new State<ComponentChildValue>(oldChild)
		const childrenState = new State<ComponentChildren | undefined>([
			dynamicSlot,
		])

		const btn = new BrButton({}, childrenState)
		const el = btn.element() as unknown as MockElement

		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("One")

		// Verify initial child State inside the outer State array is subscribed
		const replacement = new BrComponent(() => document.createTextNode("Two"))
		dynamicSlot.set(replacement)
		expect(oldChildRemoved).toBe(true)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Two")

		// Replace outer array; old dynamicSlot subscription must be cleared
		let replacementRemoved = false
		replacement.onRemove(() => {
			replacementRemoved = true
		})
		const finalChild = new BrComponent(() => document.createTextNode("Three"))
		childrenState.set([finalChild])
		expect(replacementRemoved).toBe(true)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Three")

		// Old dynamicSlot updates must not overwrite current children
		dynamicSlot.set("Stale")
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Three")

		// Clearing to undefined removes children and empties DOM
		let finalRemoved = false
		finalChild.onRemove(() => {
			finalRemoved = true
		})
		childrenState.set(undefined)
		expect(finalRemoved).toBe(true)
		expect(el.children.length).toBe(0)
	})

	it("cleans up children and subscriptions on remove()", () => {
		type VariantValue = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]
		const label = new State("Active")
		const variant = new State<VariantValue[]>([BrButton.Variant.Filled])
		const btn = new BrButton({ variant }, [label])
		const el = btn.element() as unknown as MockElement
		const textNode = el.children[0] as MockTextNode

		expect(textNode.nodeValue).toBe("Active")
		btn.remove()

		expect(el.removed).toBe(true)
		expect(textNode.removed).toBe(true)

		label.set("After remove")
		expect(textNode.nodeValue).toBe("Active")

		variant.set([BrButton.Variant.Outlined])
		expect(el.getAttribute("br:variant")).toBe("filled")
	})

	it("scopes compact and comfortable density tokens to .br:config[br:density]", () => {
		expect(buttonCss).toContain(".br\\:config[br\\:density=compact]{")
		expect(buttonCss).toContain(".br\\:config[br\\:density=comfortable]{")
		expect(buttonCss).toContain("@media(pointer: coarse){.br\\:config[br\\:density=auto]{")
		expect(buttonCss).toContain("--br-button-size: var(--br-button-size-medium, var(--br-config-size-md))")
		expect(buttonCss).toContain("border-radius:var(--br-button-border-radius, var(--br-config-radius-pill))")
		expect(buttonCss).toContain("--br-button-font-size: var(--br-config-font-size-xxs)")
		expect(buttonCss).toContain("height:var(--br-button-icon-size-small, var(--br-config-size-icon-sm))")
	})
})
