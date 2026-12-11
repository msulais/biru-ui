import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	BrExpander,
	type BrExpanderSize,
	type BrExpanderVariant,
} from "../components/expander/expander"
import { BrElement } from "../components/element/element"
import { BrIcon } from "../components/icon/icon"
import { Settings } from "../enums/icons.enum"
import { css as expanderCss } from "../components/expander/expander.css"
import { State } from "../utils/state"

describe("BrExpander", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, Variant, and Size constants", () => {
		expect(BrExpander.Classes.Expander).toBe("br:expander")
		expect(BrExpander.Attributes.Variant).toBe("br:variant")
		expect(BrExpander.Attributes.Size).toBe("br:size")
		expect(BrExpander.Attributes.Indicator).toBe("br:indicator")
		expect(BrExpander.Variant.Elevated).toBe("elevated")
		expect(BrExpander.Variant.Outlined).toBe("outlined")
		expect(BrExpander.Variant.Tonal).toBe("tonal")
		expect(BrExpander.Variant.Transparent).toBe("transparent")
		expect(BrExpander.Size.Small).toBe("small")
		expect(BrExpander.Size.Medium).toBe("medium")
		expect(expanderCss).toContain("rotate(180deg)")
		expect(expanderCss).toContain("interpolate-size:allow-keywords")
		expect(expanderCss).toContain("::details-content")
		expect(expanderCss).toContain("transition-behavior:allow-discrete")
	})

	it("renders native <details> with <summary>, slots, chevron icon, and [name]", () => {
		const exp = new BrExpander({
			name    : "faq-group",
			leading : new BrIcon(Settings),
			title   : "General",
			subtitle: "Application defaults",
			trailing: "3 items",
		}, [
			new BrElement("p", {}, ["Body content"]),
		])
		const el = exp.element() as unknown as MockElement

		expect(el.tagName).toBe("DETAILS")
		expect(el.classList.contains("br:expander")).toBe(true)
		expect(el.getAttribute("name")).toBe("faq-group")
		expect(el.getAttribute("br:variant")).toBe("elevated")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.open).toBe(false)
		expect(el.children.length).toBe(2)

		const summary = el.children[0] as MockElement
		const content = el.children[1] as MockElement
		expect(summary.tagName).toBe("SUMMARY")
		expect(content.getAttribute("br:content")).toBe("")
		expect(content.textContent).toBe("Body content")

		// leading, header, trailing, indicator
		expect(summary.children.length).toBe(4)
		expect((summary.children[0] as MockElement).getAttribute("br:leading")).toBe("")
		const header = summary.children[1] as MockElement
		expect(header.getAttribute("br:header")).toBe("")
		expect((header.children[0] as MockElement).textContent).toBe("General")
		expect((header.children[1] as MockElement).textContent).toBe("Application defaults")
		expect((summary.children[2] as MockElement).textContent).toBe("3 items")
		const indicator = summary.children[3] as MockElement
		expect(indicator.getAttribute("br:indicator")).toBe("")
		expect(indicator.getAttribute("aria-hidden")).toBe("true")

		exp.remove()
	})

	it("hides the chevron indicator when hideIcon is true (static or reactive)", () => {
		const hideIcon = new State(true)
		const exp = new BrExpander({
			title: "No icon",
			hideIcon,
		}, ["Body"])
		const el = exp.element() as unknown as MockElement
		const summary = el.children[0] as MockElement

		expect(
			summary.children.some(
				c => c instanceof MockElement && c.getAttribute("br:indicator") !== null
			)
		).toBe(false)

		hideIcon.set(false)
		expect(
			summary.children.some(
				c => c instanceof MockElement && c.getAttribute("br:indicator") !== null
			)
		).toBe(true)

		exp.remove()
	})

	it("syncs reactive open state, programmatic methods, and native toggle events", () => {
		const open = new State(false)
		const onToggle = vi.fn()
		const exp = new BrExpander({
			title: "Toggle me",
			open,
			onToggle,
		}, ["Hidden body"])
		const el = exp.element() as unknown as MockElement

		expect(el.open).toBe(false)
		expect(el.getAttribute("open")).toBeNull()

		open.set(true)
		expect(el.open).toBe(true)
		expect(el.getAttribute("open")).toBe("")

		exp.collapse()
		expect(el.open).toBe(false)
		expect(open.value).toBe(false)

		exp.toggle()
		expect(el.open).toBe(true)
		expect(open.value).toBe(true)

		// Simulate browser native toggle closing <details>
		el.open = false
		el.removeAttribute("open")
		el.dispatchEvent({ type: "toggle" })
		expect(open.value).toBe(false)
		expect(onToggle).toHaveBeenCalledTimes(1)
		expect(onToggle).toHaveBeenLastCalledWith(false, expect.any(Object))

		exp.remove()
	})

	it("blocks interaction and methods when disabled", () => {
		const disabled = new State(true)
		const exp = new BrExpander({
			title: "Locked",
			disabled,
		}, ["Content"])
		const el = exp.element() as unknown as MockElement
		const summary = el.children[0] as MockElement

		expect(el.getAttribute("aria-disabled")).toBe("true")
		expect(summary.getAttribute("aria-disabled")).toBe("true")
		expect(summary.getAttribute("tabindex")).toBe("-1")

		const clickEv = { type: "click", preventDefault: vi.fn() }
		summary.dispatchEvent(clickEv)
		expect(clickEv.preventDefault).toHaveBeenCalledTimes(1)

		exp.expand()
		expect(el.open).toBe(false)

		disabled.set(false)
		expect(el.getAttribute("aria-disabled")).toBeNull()
		exp.expand()
		expect(el.open).toBe(true)

		exp.remove()
	})

	it("inherits scoped defaults via BrExpander.Default and validates enums", () => {
		const variant = new State<BrExpanderVariant | undefined>("bad" as BrExpanderVariant)
		const size = new State<BrExpanderSize | undefined>(BrExpander.Size.Small)

		const provider = new BrExpander.Default(
			{
				variant : BrExpander.Variant.Outlined,
				hideIcon: true,
			},
			{},
			[
				new BrExpander({ title: "A" }, ["A"]),
				new BrExpander({ title: "B", variant, size }, ["B"]),
			]
		)
		const frag = provider.element()
		const elements = Array.from(frag.children as unknown as MockElement[]).filter(
			(n): n is MockElement => n instanceof MockElement
		)
		const a = elements[0]!
		const b = elements[1]!

		expect(a.getAttribute("br:variant")).toBe("outlined")
		expect(
			(a.children[0] as MockElement).children.some(
				c => c instanceof MockElement && c.getAttribute("br:indicator") !== null
			)
		).toBe(false)

		expect(b.getAttribute("br:variant")).toBe("elevated")
		expect(b.getAttribute("br:size")).toBe("small")

		provider.remove()
	})
})
