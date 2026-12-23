import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	BrBreadcrumb,
	BrBreadcrumbItem,
	type BrBreadcrumbSeparator,
} from "../components/breadcrumb/breadcrumb"
import { BrButton } from "../components/button/button"
import { BrFor } from "../components/for/for"
import { BrIcon } from "../components/icon/icon"
import { BrIf } from "../components/if/if"
import { Home } from "../enums/icons.enum"
import { css as breadcrumbCss } from "../components/breadcrumb/breadcrumb.css"
import { State } from "../utils/state"

function findFirst(root: MockElement, pred: (el: MockElement) => boolean): MockElement | undefined {
	if (pred(root)) {
		return root
	}

	for (const child of root.children) {
		if (child instanceof MockElement) {
			const hit = findFirst(child, pred)
			if (hit) {
				return hit
			}
		}
	}

	return undefined
}

describe("BrBreadcrumb", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes and Attributes constants", () => {
		expect(BrBreadcrumb.Classes.Breadcrumb).toBe("br:breadcrumb")
		expect(BrBreadcrumb.Attributes.Wrap).toBe("br:wrap")
		expect(BrBreadcrumb.Attributes.Separator).toBe("br:separator")
		expect(BrBreadcrumb.Attributes.Ellipsis).toBe("br:ellipsis")
		expect(BrBreadcrumbItem.Classes.Item).toBe("br:breadcrumb-item")
		expect(breadcrumbCss).toContain("br\\:breadcrumb")
		expect(breadcrumbCss).toContain("aria-current")
	})

	it("renders semantic <nav><ol> with ChevronRight separators and auto-current last item", () => {
		const clickSpy = vi.fn()
		const crumb = new BrBreadcrumb({}, [
			new BrBreadcrumbItem({ href: "/", leading: new BrIcon(Home) }, ["Home"]),
			new BrBreadcrumbItem({ onClick: clickSpy }, ["Docs"]),
			new BrBreadcrumbItem({}, ["Breadcrumb"]),
		])
		const nav = crumb.element() as unknown as MockElement

		expect(nav.tagName).toBe("NAV")
		expect(nav.classList.contains("br:breadcrumb")).toBe(true)
		expect(nav.getAttribute("aria-label")).toBe("Breadcrumb")
		expect(nav.getAttribute("br:wrap")).toBe("true")

		const ol = nav.children[0] as MockElement
		expect(ol.tagName).toBe("OL")
		// 3 items + 2 separators = 5 <li> elements
		expect(ol.children.length).toBe(5)

		const firstLi = ol.children[0] as MockElement
		const firstControl = firstLi.children[0] as MockElement
		expect(firstControl.tagName).toBe("A")
		expect(firstControl.classList.contains("br:button")).toBe(true)
		expect(firstControl.getAttribute("href")).toBe("/")
		expect(firstControl.getAttribute("aria-current")).toBeNull()

		const sep1 = ol.children[1] as MockElement
		expect(sep1.getAttribute("br:separator")).toBe("")
		expect(sep1.getAttribute("aria-hidden")).toBe("true")
		expect((sep1.children[0] as MockElement).classList.contains("br:icon")).toBe(true)

		const secondLi = ol.children[2] as MockElement
		const secondControl = secondLi.children[0] as MockElement
		expect(secondControl.tagName).toBe("BUTTON")
		expect(secondControl.classList.contains("br:button")).toBe(true)
		secondControl.dispatchEvent({ type: "click" })
		expect(clickSpy).toHaveBeenCalledTimes(1)

		const lastLi = ol.children[4] as MockElement
		const lastControl = lastLi.children[0] as MockElement
		expect(lastControl.tagName).toBe("SPAN")
		expect(lastControl.getAttribute("aria-current")).toBe("page")
		expect(lastControl.textContent).toBe("Breadcrumb")

		crumb.remove()
	})

	it("supports custom string and factory separators reactively", () => {
		const sep = new State<BrBreadcrumbSeparator>("/")
		const crumb = new BrBreadcrumb({ separator: sep }, [
			new BrBreadcrumbItem({ href: "/" }, ["Home"]),
			new BrBreadcrumbItem({}, ["Page"]),
		])
		const nav = crumb.element() as unknown as MockElement
		const ol = nav.children[0] as MockElement

		expect((ol.children[1] as MockElement).textContent).toBe("/")

		sep.set(">")
		expect((ol.children[1] as MockElement).textContent).toBe(">")

		crumb.remove()
	})

	it("collapses middle items into a BrMenu dropdown when exceeding maxItems", () => {
		const hiddenClick = vi.fn()
		const crumb = new BrBreadcrumb({ maxItems: 3 }, [
			new BrBreadcrumbItem({ href: "/" }, ["Home"]),
			new BrBreadcrumbItem({ onClick: hiddenClick }, ["Docs"]),
			new BrBreadcrumbItem({ href: "/components" }, ["Components"]),
			new BrBreadcrumbItem({ href: "/nav" }, ["Navigation"]),
			new BrBreadcrumbItem({}, ["Breadcrumb"]),
		])
		const nav = crumb.element() as unknown as MockElement
		document.body.append(nav as unknown as Node)

		const ol = nav.children[0] as MockElement
		// Home, sep, ellipsis, sep, Navigation, sep, Breadcrumb = 7 <li>
		expect(ol.children.length).toBe(7)

		const ellipsisLi = ol.children[2] as MockElement
		expect(ellipsisLi.getAttribute("br:ellipsis")).toBe("")
		const ellipsisBtn = ellipsisLi.children[0] as MockElement
		expect(ellipsisBtn.tagName).toBe("BUTTON")
		expect(ellipsisBtn.classList.contains("br:button")).toBe(true)
		expect(ellipsisBtn.getAttribute("br:variant")).toBe("icon")
		expect(ellipsisBtn.getAttribute("aria-haspopup")).toBe("menu")
		expect(ellipsisBtn.getAttribute("aria-expanded")).toBe("false")

		// Open dropdown menu
		ellipsisBtn.dispatchEvent({ type: "click" })
		expect(ellipsisBtn.getAttribute("aria-expanded")).toBe("true")

		const body = document.body as unknown as MockElement
		const menuEl = findFirst(
			body,
			c => c.classList.contains("br:menu")
		)
		expect(menuEl).toBeDefined()
		// Hidden items: Docs, Components
		expect(menuEl!.children.length).toBe(2)
		expect((menuEl!.children[0] as MockElement).textContent).toBe("Docs")
		expect((menuEl!.children[1] as MockElement).textContent).toBe("Components")

		// Selecting hidden item triggers its onClick
		;(menuEl!.children[0] as MockElement).dispatchEvent({ type: "click" })
		expect(hiddenClick).toHaveBeenCalledTimes(1)

		crumb.remove()
	})

	it("blocks clicks on disabled items and respects scoped BrBreadcrumb.Default", () => {
		const spy = vi.fn()
		const def = new BrBreadcrumb.Default({ wrap: false }, {}, [
			new BrBreadcrumb({}, [
				new BrBreadcrumbItem({ onClick: spy, disabled: true }, ["Locked"]),
				new BrBreadcrumbItem({}, ["Current"]),
			]),
		])
		const host = document.createElement("div")
		host.append(...def.nodes())

		const nav = (host as unknown as MockElement).children.find(
			c => c instanceof MockElement && c.tagName === "NAV"
		) as MockElement
		expect(nav.getAttribute("br:wrap")).toBe("false")

		const ol = nav.children[0] as MockElement
		const firstLi = ol.children[0] as MockElement
		const btn = firstLi.children[0] as MockElement
		expect(firstLi.getAttribute("aria-disabled")).toBe("true")
		expect(btn.disabled).toBe(true)
		btn.dispatchEvent({ type: "click" })
		expect(spy).not.toHaveBeenCalled()

		def.remove()
	})

	it("inherits BrButton.Default size into BrBreadcrumbItem buttons and ellipsis", () => {
		const def = new BrButton.Default({ size: BrButton.Size.Small }, {}, [
			new BrBreadcrumb({ maxItems: 3 }, [
				new BrBreadcrumbItem({ onClick: () => {} }, ["Home"]),
				new BrBreadcrumbItem({ onClick: () => {} }, ["Docs"]),
				new BrBreadcrumbItem({ onClick: () => {} }, ["Components"]),
				new BrBreadcrumbItem({}, ["Breadcrumb"]),
			]),
		])
		const host = document.createElement("div")
		host.append(...def.nodes())

		const nav = (host as unknown as MockElement).children.find(
			c => c instanceof MockElement && c.tagName === "NAV"
		) as MockElement
		const ol = nav.children[0] as MockElement
		const firstBtn = (ol.children[0] as MockElement).children[0] as MockElement
		const ellipsisBtn = (ol.children[2] as MockElement).children[0] as MockElement

		expect(firstBtn.getAttribute("br:size")).toBe("small")
		expect(ellipsisBtn.getAttribute("br:size")).toBe("small")

		def.remove()
	})

	it("supports size option and BrBreadcrumb.Default size scaling item buttons and ellipsis", () => {
		const size = new State<(typeof BrBreadcrumb.Size)[keyof typeof BrBreadcrumb.Size]>(
			BrBreadcrumb.Size.Small
		)
		const def = new BrBreadcrumb.Default({ size }, {}, [
			new BrBreadcrumb({ maxItems: 3 }, [
				new BrBreadcrumbItem({ onClick: () => {} }, ["Home"]),
				new BrBreadcrumbItem({ onClick: () => {} }, ["Docs"]),
				new BrBreadcrumbItem({ onClick: () => {} }, ["Components"]),
				new BrBreadcrumbItem({}, ["Breadcrumb"]),
			]),
		])
		const host = document.createElement("div")
		host.append(...def.nodes())

		const nav = (host as unknown as MockElement).children.find(
			c => c instanceof MockElement && c.tagName === "NAV"
		) as MockElement
		const ol = nav.children[0] as MockElement
		const firstBtn = (ol.children[0] as MockElement).children[0] as MockElement
		const ellipsisBtn = (ol.children[2] as MockElement).children[0] as MockElement

		expect(nav.getAttribute("br:size")).toBe("small")
		expect(firstBtn.getAttribute("br:size")).toBe("small")
		expect(ellipsisBtn.getAttribute("br:size")).toBe("small")

		size.set(BrBreadcrumb.Size.Medium)
		expect(nav.getAttribute("br:size")).toBe("medium")
		expect(firstBtn.getAttribute("br:size")).toBe("medium")
		expect(ellipsisBtn.getAttribute("br:size")).toBe("medium")

		def.remove()
	})

	it("renders separators, auto-current, and collapsing for items inside BrFor", () => {
		const segments = new State([
			{ id: "home", label: "Home", href: "/" },
			{ id: "docs", label: "Docs", href: "/docs" },
			{ id: "crumb", label: "Breadcrumb" },
		])
		const sep = new State<BrBreadcrumbSeparator>("/")
		const maxItems = new State<number | undefined>(undefined)

		const crumb = new BrBreadcrumb({ separator: sep, maxItems }, [
			new BrFor(segments, { key: s => s.id }, (seg) => (
				new BrBreadcrumbItem({ href: seg.value.href }, [seg.value.label])
			)),
		])
		const nav = crumb.element() as unknown as MockElement
		const ol = nav.children[0] as MockElement

		// Home, sep, Docs, sep, Breadcrumb = 5 <li>
		expect(ol.children.length).toBe(5)
		expect((ol.children[0] as MockElement).textContent).toBe("Home")
		expect((ol.children[1] as MockElement).getAttribute("br:separator")).toBe("")
		expect((ol.children[1] as MockElement).textContent).toBe("/")
		expect((ol.children[2] as MockElement).textContent).toBe("Docs")
		expect((ol.children[3] as MockElement).getAttribute("br:separator")).toBe("")
		expect((ol.children[4] as MockElement).textContent).toBe("Breadcrumb")
		expect(((ol.children[4] as MockElement).children[0] as MockElement).getAttribute("aria-current"))
			.toBe("page")

		// Reactive separator update keeps BrFor items intact
		sep.set(">")
		expect(ol.children.length).toBe(5)
		expect((ol.children[1] as MockElement).textContent).toBe(">")

		// Reactive BrFor append updates separators and moves auto-current
		segments.set([
			{ id: "home", label: "Home", href: "/" },
			{ id: "docs", label: "Docs", href: "/docs" },
			{ id: "nav", label: "Navigation", href: "/docs/nav" },
			{ id: "crumb", label: "Breadcrumb" },
		])
		expect(ol.children.length).toBe(7)
		expect((ol.children[5] as MockElement).getAttribute("br:separator")).toBe("")
		expect(((ol.children[4] as MockElement).children[0] as MockElement).getAttribute("aria-current"))
			.toBeNull()
		expect(((ol.children[6] as MockElement).children[0] as MockElement).getAttribute("aria-current"))
			.toBe("page")

		// Collapsing works on BrFor items
		maxItems.set(3)
		// Home, sep, ellipsis, sep, Navigation, sep, Breadcrumb = 7 <li>
		expect(ol.children.length).toBe(7)
		expect((ol.children[2] as MockElement).getAttribute("br:ellipsis")).toBe("")

		// Clearing BrFor removes all items and separators
		segments.set([])
		expect(ol.children.length).toBe(0)

		crumb.remove()
	})

	it("renders separators for mixed static, BrIf, and BrFor items", () => {
		const showMiddle = new State(false)
		const tail = new State(["Components", "Breadcrumb"])

		const crumb = new BrBreadcrumb({ separator: "/" }, [
			new BrBreadcrumbItem({ href: "/" }, ["Home"]),
			new BrIf(showMiddle, {}, () => [
				new BrBreadcrumbItem({ href: "/docs" }, ["Docs"]),
			]),
			new BrFor(tail, { key: v => v }, (label) => (
				new BrBreadcrumbItem({}, [label])
			)),
		])
		const nav = crumb.element() as unknown as MockElement
		const ol = nav.children[0] as MockElement

		// Home, /, Components, /, Breadcrumb = 5
		expect(ol.children.length).toBe(5)
		expect((ol.children[1] as MockElement).getAttribute("br:separator")).toBe("")
		expect((ol.children[3] as MockElement).getAttribute("br:separator")).toBe("")

		showMiddle.set(true)
		// Home, /, Docs, /, Components, /, Breadcrumb = 7
		expect(ol.children.length).toBe(7)
		expect((ol.children[2] as MockElement).textContent).toBe("Docs")
		expect((ol.children[3] as MockElement).getAttribute("br:separator")).toBe("")

		crumb.remove()
	})
})
