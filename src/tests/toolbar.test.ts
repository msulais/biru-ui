import { beforeEach, describe, expect, it, vi } from "vitest"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrComponent } from "../components/component/component"
import { BrToolBar, type BrToolBarOrientation } from "../components/toolbar/toolbar"
import { css as toolbarCss } from "../components/toolbar/toolbar.css"
import { State } from "../utils/state"

describe("BrToolBar", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, CSSVars, and Orientation constants", () => {
		expect(BrToolBar.Classes.ToolBar).toBe("br:toolbar")
		expect(BrToolBar.Attributes.Leading).toBe("br:leading")
		expect(BrToolBar.Attributes.Content).toBe("br:content")
		expect(BrToolBar.Attributes.Trailing).toBe("br:trailing")
		expect(BrToolBar.CSSVars).toEqual({ Gap: "--br-toolbar-gap" })
		expect(BrToolBar.Orientation.Horizontal).toBe("horizontal")
		expect(BrToolBar.Orientation.Vertical).toBe("vertical")
	})

	it("renders empty <div> with br:toolbar, role=toolbar, and horizontal orientation", () => {
		const bar = new BrToolBar()
		const el = bar.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:toolbar")).toBe(true)
		expect(el.getAttribute("role")).toBe("toolbar")
		expect(el.getAttribute("aria-orientation")).toBe("horizontal")
		expect(bar.orientation).toBe("horizontal")
		expect(el.children.length).toBe(0)
	})

	it("renders leading, middle children, and trailing slots in exact DOM order", () => {
		const bar = new BrToolBar({
			leading: new BrButton({}, ["Menu"]),
			trailing: [
				new BrButton({}, ["Search"]),
				new BrButton({}, ["More"]),
			],
		}, ["App Title"])
		const el = bar.element() as unknown as MockElement

		expect(el.children.length).toBe(3)
		const leadingEl = el.children[0] as MockElement
		const contentEl = el.children[1] as MockElement
		const trailingEl = el.children[2] as MockElement

		expect(leadingEl.tagName).toBe("DIV")
		expect(leadingEl.getAttribute("br:leading")).toBe("")
		expect(leadingEl.textContent).toBe("Menu")

		expect(contentEl.tagName).toBe("DIV")
		expect(contentEl.getAttribute("br:content")).toBe("")
		expect((contentEl.children[0] as MockTextNode).nodeValue).toBe("App Title")

		expect(trailingEl.tagName).toBe("DIV")
		expect(trailingEl.getAttribute("br:trailing")).toBe("")
		expect(trailingEl.children.length).toBe(2)
		expect(trailingEl.textContent).toBe("SearchMore")
	})

	it("omits empty slot wrappers for partial slot combinations", () => {
		const leadTrail = new BrToolBar({
			leading: new BrButton({}, ["Back"]),
			trailing: new BrButton({}, ["Save"]),
		})
		const el1 = leadTrail.element() as unknown as MockElement
		expect(el1.children.length).toBe(2)
		expect((el1.children[0] as MockElement).getAttribute("br:leading")).toBe("")
		expect((el1.children[1] as MockElement).getAttribute("br:trailing")).toBe("")

		const trailingOnly = new BrToolBar({
			trailing: "Done",
		})
		const el2 = trailingOnly.element() as unknown as MockElement
		expect(el2.children.length).toBe(1)
		expect((el2.children[0] as MockElement).getAttribute("br:trailing")).toBe("")

		const middleOnly = new BrToolBar({}, ["Title"])
		const el3 = middleOnly.element() as unknown as MockElement
		expect(el3.children.length).toBe(1)
		expect((el3.children[0] as MockElement).getAttribute("br:content")).toBe("")
	})

	it("updates reactive leading, children, and trailing slots in place without detaching siblings", () => {
		const leading = new State<BrComponent<any> | undefined>(undefined)
		const middle = new State<BrComponent<any>[] | undefined>([new BrButton({}, ["Center"])])
		const trailing = new State<BrComponent<any> | undefined>(undefined)

		const bar = new BrToolBar({ leading, trailing }, middle)
		const el = bar.element() as unknown as MockElement

		expect(el.children.length).toBe(1)
		const initialContentEl = el.children[0] as MockElement
		expect(initialContentEl.getAttribute("br:content")).toBe("")

		leading.set(new BrButton({}, ["Menu"]))
		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockElement).getAttribute("br:leading")).toBe("")
		expect(el.children[1]).toBe(initialContentEl)

		trailing.set(new BrButton({}, ["Actions"]))
		expect(el.children.length).toBe(3)
		expect(el.children[1]).toBe(initialContentEl)
		expect((el.children[2] as MockElement).getAttribute("br:trailing")).toBe("")

		leading.set(undefined)
		expect(el.children.length).toBe(2)
		expect(el.children[0]).toBe(initialContentEl)
		expect((el.children[1] as MockElement).getAttribute("br:trailing")).toBe("")

		middle.set(undefined)
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockElement).getAttribute("br:trailing")).toBe("")

		trailing.set(undefined)
		expect(el.children.length).toBe(0)
	})

	it("supports static and reactive orientation with horizontal fallback", () => {
		const orientation = new State<BrToolBarOrientation | undefined>(
			BrToolBar.Orientation.Vertical
		)
		const bar = new BrToolBar({ orientation }, ["Tools"])
		const el = bar.element() as unknown as MockElement

		expect(bar.orientation).toBe("vertical")
		expect(el.getAttribute("aria-orientation")).toBe("vertical")

		orientation.set(BrToolBar.Orientation.Horizontal)
		expect(bar.orientation).toBe("horizontal")
		expect(el.getAttribute("aria-orientation")).toBe("horizontal")

		orientation.set("diagonal" as BrToolBarOrientation)
		expect(bar.orientation).toBe("horizontal")
		expect(el.getAttribute("aria-orientation")).toBe("horizontal")

		orientation.set(undefined)
		expect(bar.orientation).toBe("horizontal")
		expect(el.getAttribute("aria-orientation")).toBe("horizontal")
	})

	it("handles default, explicit, reactive, empty, and attributes.role", () => {
		const role = new State<string | undefined>("region")
		const bar = new BrToolBar({ role }, ["Bar"])
		const el = bar.element() as unknown as MockElement
		expect(el.getAttribute("role")).toBe("region")

		role.set("   ")
		expect(el.getAttribute("role")).toBeNull()

		role.set("menubar")
		expect(el.getAttribute("role")).toBe("menubar")

		role.set(undefined)
		expect(el.getAttribute("role")).toBeNull()

		const attrBar = new BrToolBar({
			attributes: { role: "navigation" },
		}, ["Nav"])
		const attrEl = attrBar.element() as unknown as MockElement
		expect(attrEl.getAttribute("role")).toBe("navigation")
	})

	it("syncs static and reactive ariaLabel, ariaLabelledBy, and ariaDescribedBy", () => {
		const ariaLabel = new State<string | undefined>("Primary actions")
		const ariaLabelledBy = new State<string | undefined>("title-id")
		const ariaDescribedBy = new State<string | undefined>("desc-id")

		const bar = new BrToolBar({
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
		})
		const el = bar.element() as unknown as MockElement

		expect(el.getAttribute("aria-label")).toBe("Primary actions")
		expect(el.getAttribute("aria-labelledby")).toBe("title-id")
		expect(el.getAttribute("aria-describedby")).toBe("desc-id")

		ariaLabel.set("")
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set("next-desc")

		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBe("next-desc")
	})

	it("applies parts options while preserving br:leading, br:content, and br:trailing", () => {
		const onLeadingClick = vi.fn()
		const bar = new BrToolBar({
			leading: ["L"],
			trailing: ["R"],
			parts: {
				leading: {
					className: "custom-leading",
					style: { gap: "1rem" },
					attributes: { "data-slot": "lead" },
					events: { click: onLeadingClick },
				},
				content: {
					className: "custom-content",
				},
				trailing: {
					attributes: { "data-slot": "trail" },
				},
			},
		}, ["M"])
		const el = bar.element() as unknown as MockElement

		const leadingEl = el.children[0] as MockElement
		const contentEl = el.children[1] as MockElement
		const trailingEl = el.children[2] as MockElement

		expect(leadingEl.getAttribute("br:leading")).toBe("")
		expect(leadingEl.classList.contains("custom-leading")).toBe(true)
		expect(leadingEl.style.getPropertyValue("gap")).toBe("1rem")
		expect(leadingEl.getAttribute("data-slot")).toBe("lead")
		leadingEl.dispatchEvent({ type: "click" })
		expect(onLeadingClick).toHaveBeenCalledTimes(1)

		expect(contentEl.getAttribute("br:content")).toBe("")
		expect(contentEl.classList.contains("custom-content")).toBe(true)

		expect(trailingEl.getAttribute("br:trailing")).toBe("")
		expect(trailingEl.getAttribute("data-slot")).toBe("trail")
	})

	it("inherits BrToolBar.Default scoped defaults and supports per-instance overrides", () => {
		const container = new BrToolBar.Default({
			orientation: BrToolBar.Orientation.Vertical,
			role: "navigation",
			style: { padding: "0.25rem" },
		}, {}, [
			new BrToolBar({}, ["Inherited"]),
			new BrToolBar({
				orientation: BrToolBar.Orientation.Horizontal,
				role: "toolbar",
			}, ["Overridden"]),
		])

		const rootEl = container.element() as unknown as MockElement
		const elements = rootEl.children.filter(
			(node): node is MockElement => node instanceof MockElement
		)
		const first = elements[0]!
		const second = elements[1]!

		expect(first.getAttribute("aria-orientation")).toBe("vertical")
		expect(first.getAttribute("role")).toBe("navigation")
		expect(first.style.getPropertyValue("padding")).toBe("0.25rem")

		expect(second.getAttribute("aria-orientation")).toBe("horizontal")
		expect(second.getAttribute("role")).toBe("toolbar")
		expect(second.style.getPropertyValue("padding")).toBe("0.25rem")

		container.remove()
	})

	it("cleans up subscriptions on remove() and supports reopening via element()", () => {
		const orientation = new State<BrToolBarOrientation>(BrToolBar.Orientation.Horizontal)
		const leading = new State<string | undefined>("Lead")
		const removedChild = vi.fn()

		const childBtn = new BrButton({
			onRemove: removedChild,
		}, ["Action"])

		const bar = new BrToolBar({
			orientation,
			leading,
		}, [childBtn])

		const firstEl = bar.element() as unknown as MockElement
		expect(firstEl.children.length).toBe(2)

		bar.remove()
		expect(firstEl.removed).toBe(true)
		expect(removedChild).toHaveBeenCalledTimes(1)

		// Updates while removed do not throw or mutate detached element
		orientation.set(BrToolBar.Orientation.Vertical)
		leading.set("Updated")
		expect(firstEl.getAttribute("aria-orientation")).toBe("horizontal")

		const reopenedEl = bar.element() as unknown as MockElement
		expect(reopenedEl).not.toBe(firstEl)
		expect(reopenedEl.getAttribute("aria-orientation")).toBe("vertical")
		expect((reopenedEl.children[0] as MockElement).textContent).toBe("Updated")
		expect((reopenedEl.children[1] as MockElement).textContent).toBe("Action")

		bar.remove()
	})

	it("compiles expected flexbox and vertical orientation CSS rules", () => {
		expect(toolbarCss).toContain(".br\\:toolbar{")
		expect(toolbarCss).toContain("display:flex")
		expect(toolbarCss).toContain("padding:var(--br-toolbar-density-padding, var(--br-config-space-sm))")
		expect(toolbarCss).toContain("justify-content:center")
		expect(toolbarCss).toMatch(/aria-orientation="?vertical"?/)
		expect(toolbarCss).toContain("[br\\:leading]")
		expect(toolbarCss).toContain("[br\\:content]")
		expect(toolbarCss).toContain("[br\\:trailing]")
		expect(toolbarCss).toContain("margin-inline-start:auto")
		expect(toolbarCss).toContain("margin-block-start:auto")
		expect(toolbarCss).not.toContain("background-color")
		expect(toolbarCss).not.toContain("box-shadow")
		expect(toolbarCss).not.toContain("--br-toolbar-padding")
		expect(toolbarCss).not.toContain("--br-toolbar-size")
	})
})
