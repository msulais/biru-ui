import { beforeEach, describe, expect, it } from "vitest"
import { MockElement } from "./_mock-dom"
import { DEMO_CATEGORIES, createDemoPages } from "../demo/pages"
import { createDemoApp } from "../demo/app"

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement[] {
	const results: MockElement[] = []
	const visit = (node: MockElement) => {
		if (predicate(node)) {
			results.push(node)
		}

		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}

	visit(root)
	return results
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe("Biru UI Demo", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		document.documentElement.setAttribute("data-theme", "system")
		document.documentElement.setAttribute("data-animation", "system")
	})

	it("registers unique valid pages and renders/removes every page cleanly", () => {
		const navigated: string[] = []
		const pages = createDemoPages((id) => navigated.push(id))
		const ids = new Set<string>()

		expect(pages.length).toBeGreaterThanOrEqual(15)

		for (const page of pages) {
			expect(page.id.trim().length).toBeGreaterThan(0)
			expect(ids.has(page.id)).toBe(false)
			ids.add(page.id)

			expect(DEMO_CATEGORIES.includes(page.category)).toBe(true)
			expect(page.title.trim().length).toBeGreaterThan(0)
			expect(page.description.trim().length).toBeGreaterThan(0)
			expect(page.icon.trim().length).toBeGreaterThan(0)

			if (page.id !== "overview") {
				expect(page.options).toBeDefined()
				expect(page.options!.length).toBeGreaterThan(0)
				for (const opt of page.options!) {
					expect(opt.name.trim().length).toBeGreaterThan(0)
					expect(opt.type.trim().length).toBeGreaterThan(0)
					expect(opt.description.trim().length).toBeGreaterThan(0)
				}
			}

			const comp = page.render()
			const el = comp.element() as unknown as MockElement
			expect(el.tagName).toBe("DIV")
			comp.remove()
		}

		// Overview page contains clickable Explore buttons that navigate
		const overviewComp = pages[0]!.render()
		const overviewEl = overviewComp.element() as unknown as MockElement
		const exploreBtn = findFirst(
			overviewEl,
			el => el.tagName === "BUTTON" && el.textContent.includes("Explore")
		)
		expect(exploreBtn).toBeDefined()
		exploreBtn!.dispatchEvent({ type: "click" })
		expect(navigated.length).toBe(1)
		overviewComp.remove()
	})

	it("mounts sidebar, topbar, active page, options table, and Prev/Next navigation", () => {
		const app = createDemoApp({ initialPage: "overview", syncHash: false })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const topbar = findFirst(shell, el => el.getAttribute("data-demo") === "topbar")
		const sidebar = findFirst(shell, el => el.getAttribute("data-demo") === "sidebar")
		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")

		expect(topbar).toBeDefined()
		expect(sidebar).toBeDefined()
		expect(main).toBeDefined()

		const heading = findFirst(main!, el => el.tagName === "H1")
		expect(heading?.textContent).toBe("Overview")

		const activeNav = findFirst(
			sidebar!,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-current") === "page"
		)
		expect(activeNav?.textContent).toBe("Overview")

		// Click Button item in left sidebar
		const buttonNav = findFirst(
			sidebar!,
			el => el.tagName === "BUTTON" && el.textContent === "Button"
		)
		expect(buttonNav).toBeDefined()
		buttonNav!.dispatchEvent({ type: "click" })

		const nextHeading = findFirst(main!, el => el.tagName === "H1")
		expect(nextHeading?.textContent).toBe("Button")
		expect(buttonNav!.getAttribute("aria-current")).toBe("page")
		expect(activeNav!.getAttribute("aria-current")).toBeNull()

		const optionsTable = findFirst(
			main!,
			el => el.getAttribute("data-demo") === "options-table"
		)
		expect(optionsTable).toBeDefined()
		expect(optionsTable!.textContent).toContain("variant")
		expect(optionsTable!.textContent).toContain("disabled")

		// Navigate forward via footer Next button ("Link")
		const footer = findFirst(main!, el => el.getAttribute("data-demo") === "page-footer")
		const nextBtn = findFirst(
			footer!,
			el => el.tagName === "BUTTON" && el.textContent === "Link"
		)
		expect(nextBtn).toBeDefined()
		nextBtn!.dispatchEvent({ type: "click" })
		expect(findFirst(main!, el => el.tagName === "H1")?.textContent).toBe("Link")

		// Navigate back via footer Prev button ("Button")
		const footer2 = findFirst(main!, el => el.getAttribute("data-demo") === "page-footer")
		const prevBtn = findFirst(
			footer2!,
			el => el.tagName === "BUTTON" && el.textContent === "Button"
		)
		expect(prevBtn).toBeDefined()
		prevBtn!.dispatchEvent({ type: "click" })
		expect(findFirst(main!, el => el.tagName === "H1")?.textContent).toBe("Button")

		app.remove()
	})

	it("opens mobile BrDrawer from topbar, navigates, closes, and reopens cleanly", () => {
		const app = createDemoApp({ initialPage: "overview", syncHash: false })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const menuBtn = findFirst(
			shell,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Open navigation"
		)
		expect(menuBtn).toBeDefined()
		expect(menuBtn!.getAttribute("aria-expanded")).toBe("false")

		// Open mobile drawer
		menuBtn!.dispatchEvent({ type: "click" })
		expect(menuBtn!.getAttribute("aria-expanded")).toBe("true")

		const body = document.body as unknown as MockElement
		const drawerEl = findFirst(body, el => el.classList.contains("br:drawer"))
		expect(drawerEl).toBeDefined()
		expect(drawerEl!.open).toBe(true)

		// Click Slider inside drawer navigation
		const sliderNav = findFirst(
			drawerEl!,
			el => el.tagName === "BUTTON" && el.textContent === "Slider"
		)
		expect(sliderNav).toBeDefined()
		sliderNav!.dispatchEvent({ type: "click" })

		expect(drawerEl!.open).toBe(false)
		expect(menuBtn!.getAttribute("aria-expanded")).toBe("false")

		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")
		expect(findFirst(main!, el => el.tagName === "H1")?.textContent).toBe("Slider")

		// Reopen drawer a second time and verify nav is still intact
		menuBtn!.dispatchEvent({ type: "click" })
		const reopenedDrawer = findFirst(body, el => el.classList.contains("br:drawer"))
		expect(reopenedDrawer).toBeDefined()
		expect(reopenedDrawer!.open).toBe(true)
		const activeDrawerNav = findFirst(
			reopenedDrawer!,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-current") === "page"
		)
		expect(activeDrawerNav?.textContent).toBe("Slider")

		app.remove()
	})

	it("updates root data-theme and data-animation attributes from sidebar controls", () => {
		const app = createDemoApp({ initialPage: "overview", syncHash: false })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const sidebar = findFirst(shell, el => el.getAttribute("data-demo") === "sidebar")!
		const darkBtn = findFirst(
			sidebar,
			el => el.tagName === "BUTTON" && el.textContent === "Dark"
		)
		const lightBtn = findFirst(
			sidebar,
			el => el.tagName === "BUTTON" && el.textContent === "Light"
		)

		expect(darkBtn).toBeDefined()
		expect(lightBtn).toBeDefined()

		darkBtn!.dispatchEvent({ type: "click" })
		expect(document.documentElement.getAttribute("data-theme")).toBe("dark")
		expect(darkBtn!.getAttribute("aria-pressed")).toBe("true")
		expect(lightBtn!.getAttribute("aria-pressed")).toBe("false")

		lightBtn!.dispatchEvent({ type: "click" })
		expect(document.documentElement.getAttribute("data-theme")).toBe("light")
		expect(lightBtn!.getAttribute("aria-pressed")).toBe("true")

		const animSwitch = findFirst(
			sidebar,
			el => el.tagName === "INPUT" && el.getAttribute("role") === "switch"
		)
		expect(animSwitch).toBeDefined()
		expect(document.documentElement.getAttribute("data-animation")).toBe("system")

		animSwitch!.checked = false
		animSwitch!.dispatchEvent({ type: "change" })
		expect(document.documentElement.getAttribute("data-animation")).toBe("off")

		app.remove()
	})

	it("increments button counter after toggling Leading icon without recreating text nodes", () => {
		const app = createDemoApp({ initialPage: "button", syncHash: false })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")!
		const iconSwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-btn-icon"
		)
		const actionBtn = findFirst(
			main,
			el => el.tagName === "BUTTON" && el.textContent.startsWith("Action (")
		)
		expect(iconSwitch).toBeDefined()
		expect(actionBtn).toBeDefined()

		iconSwitch!.checked = false
		iconSwitch!.dispatchEvent({ type: "change" })

		const origCreateTextNode = document.createTextNode
		let textNodesCreated = 0
		document.createTextNode = ((text: string) => {
			textNodesCreated++
			return origCreateTextNode(text)
		}) as typeof document.createTextNode

		try {
			for (let i = 1; i <= 20; i++) {
				actionBtn!.dispatchEvent({ type: "click" })
			}

			expect(actionBtn!.textContent).toBe("Action (20)")
			expect(textNodesCreated).toBe(0)
		}
		finally {
			document.createTextNode = origCreateTextNode
			app.remove()
		}
	})
})
