import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { Router } from "../router"
import { DEMO_CATEGORIES, createDemoPages } from "../demo/pages"
import { statePage } from "../demo/pages/state"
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

function getNavLabel(el: MockElement): string {
	return findFirst(el, node => node.getAttribute("br:label") !== null)?.textContent
		?? el.textContent
}

function findNavItem(root: MockElement, label: string): MockElement | undefined {
	return findFirst(
		root,
		el => el.classList.contains("br:navigation-rail-item")
			&& getNavLabel(el) === label
	)
}

describe("Biru UI Demo", () => {
	beforeEach(() => {
		document.body.replaceChildren()
		;(document as unknown as { title?: string }).title = ""
	})

	it("registers unique valid pages and renders/removes every page cleanly", () => {
		const router = new Router({ mode: Router.Mode.Memory, initialEntries: ["/"] })
		const pages = createDemoPages(router)
		const ids = new Set<string>()

		expect(pages.length).toBe(64)
		expect(DEMO_CATEGORIES.length).toBe(12)

		for (const page of pages) {
			expect(page.id.trim().length).toBeGreaterThan(0)
			expect(ids.has(page.id)).toBe(false)
			ids.add(page.id)

			expect(DEMO_CATEGORIES.includes(page.category)).toBe(true)
			expect(page.title.trim().length).toBeGreaterThan(0)
			expect(page.description.trim().length).toBeGreaterThan(0)
			expect(page.icon.trim().length).toBeGreaterThan(0)

			expect(page.example).toBeDefined()
			if (typeof page.example === "string") {
				expect(page.example.trim().length).toBeGreaterThan(0)
			}
			else if (Array.isArray(page.example)) {
				expect(page.example.length).toBeGreaterThan(0)
				for (const snippet of page.example) {
					expect(snippet.code.trim().length).toBeGreaterThan(0)
				}
			}
			else {
				expect(page.example!.code.trim().length).toBeGreaterThan(0)
			}

			if (page.id !== "overview") {
				expect(page.api).toBeDefined()
				expect(page.api!.importFrom.trim().length).toBeGreaterThan(0)
				expect(page.api!.signatures.length).toBeGreaterThan(0)
				expect(page.options).toBeDefined()
				expect(page.options!.length).toBeGreaterThan(0)
				for (const opt of page.options!) {
					expect(opt.name.trim().length).toBeGreaterThan(0)
					expect(opt.type.trim().length).toBeGreaterThan(0)
					expect(opt.description.trim().length).toBeGreaterThan(0)
				}
			}

			const comp = page.render(router)
			const el = comp.element() as unknown as MockElement
			expect(el.tagName).toBe("DIV")
			comp.remove()
		}

		for (const page of pages) {
			for (const relId of page.related ?? []) {
				expect(ids.has(relId)).toBe(true)
			}
		}

		// Overview page contains Explore BrLinkButtons wired to the router
		const overviewComp = pages[0]!.render(router)
		const overviewEl = overviewComp.element() as unknown as MockElement
		const exploreLink = findFirst(
			overviewEl,
			el => el.tagName === "A" && el.textContent.includes("Explore")
		)
		expect(exploreLink).toBeDefined()
		const targetHref = exploreLink!.getAttribute("href")
		expect(targetHref).toBeTruthy()
		exploreLink!.dispatchEvent({ type: "click" })
		expect(router.pathname.value).toBe(targetHref)

		overviewComp.remove()
		router.destroy()
	})

	it("mounts sidebar, topbar, active page, options table, and Prev/Next navigation", () => {
		const app = createDemoApp({ initialPage: "overview", syncUrl: false })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const topbar = findFirst(shell, el => el.getAttribute("data-demo") === "topbar")
		const sidebar = findFirst(shell, el => el.getAttribute("data-demo") === "sidebar")
		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")

		expect(topbar).toBeDefined()
		expect(sidebar).toBeDefined()
		expect(sidebar!.classList.contains("br:navigation-rail")).toBe(true)
		expect(sidebar!.getAttribute("br:mode")).toBe("expanded")
		expect(main).toBeDefined()

		const heading = findFirst(main!, el => el.tagName === "H1")
		expect(heading?.textContent).toBe("Overview")

		const overviewBlock = findFirst(
			main!,
			el => el.getAttribute("data-demo") === "code-block"
		)
		expect(overviewBlock).toBeDefined()
		const overviewCode = findFirst(
			overviewBlock!,
			el => el.tagName === "CODE"
		)
		expect(overviewCode?.textContent).toContain("new BrButton")

		const overviewItem = findNavItem(sidebar!, "Overview")
		expect(overviewItem).toBeDefined()
		expect(overviewItem!.getAttribute("br:selected")).toBe("")
		const activeNav = findFirst(
			overviewItem!,
			el => el.tagName === "A" && el.getAttribute("aria-current") === "page"
		)
		expect(activeNav).toBeDefined()
		expect(getNavLabel(activeNav!)).toBe("Overview")
		expect(activeNav!.getAttribute("href")).toBe("/")

		// Toggle rail collapsed <-> expanded
		const railToggle = findFirst(
			sidebar!,
			el => el.getAttribute("data-demo") === "rail-toggle"
		)
		expect(railToggle).toBeDefined()
		expect(railToggle!.getAttribute("aria-expanded")).toBe("true")
		railToggle!.dispatchEvent({ type: "click" })
		expect(sidebar!.getAttribute("br:mode")).toBe("collapsed")
		expect(railToggle!.getAttribute("aria-expanded")).toBe("false")
		railToggle!.dispatchEvent({ type: "click" })
		expect(sidebar!.getAttribute("br:mode")).toBe("expanded")
		expect(railToggle!.getAttribute("aria-expanded")).toBe("true")

		// Click Button link in left navigation rail
		const buttonItem = findNavItem(sidebar!, "Button")
		expect(buttonItem).toBeDefined()
		expect(buttonItem!.getAttribute("br:selected")).toBeNull()
		const buttonNav = findFirst(buttonItem!, el => el.tagName === "A")
		expect(buttonNav).toBeDefined()
		expect(buttonNav!.getAttribute("href")).toBe("/button")
		buttonNav!.dispatchEvent({ type: "click" })

		const nextHeading = findFirst(main!, el => el.tagName === "H1")
		expect(nextHeading?.textContent).toBe("Button")
		expect(buttonNav!.getAttribute("aria-current")).toBe("page")
		expect(buttonItem!.getAttribute("br:selected")).toBe("")
		expect(activeNav!.getAttribute("aria-current")).toBeNull()
		expect(overviewItem!.getAttribute("br:selected")).toBeNull()

		const optionsTable = findFirst(
			main!,
			el => el.getAttribute("data-demo") === "options-table"
		)
		expect(optionsTable).toBeDefined()
		expect(optionsTable!.textContent).toContain("variant")
		expect(optionsTable!.textContent).toContain("disabled")

		const codeBlock = findFirst(
			main!,
			el => el.getAttribute("data-demo") === "code-block"
		)
		expect(codeBlock).toBeDefined()
		const preEl = findFirst(codeBlock!, el => el.tagName === "PRE")
		const codeEl = preEl ? findFirst(preEl, el => el.tagName === "CODE") : undefined
		expect(codeEl?.textContent).toContain("BrButton.Variant.Filled")

		// Navigate forward via footer Next link ("Link")
		const footer = findFirst(main!, el => el.getAttribute("data-demo") === "page-footer")
		const nextLink = findFirst(
			footer!,
			el => el.tagName === "A" && el.textContent === "Link"
		)
		expect(nextLink).toBeDefined()
		expect(nextLink!.getAttribute("href")).toBe("/link")
		nextLink!.dispatchEvent({ type: "click" })
		expect(findFirst(main!, el => el.tagName === "H1")?.textContent).toBe("Link")

		// Navigate back via footer Prev link ("Button")
		const footer2 = findFirst(main!, el => el.getAttribute("data-demo") === "page-footer")
		const prevLink = findFirst(
			footer2!,
			el => el.tagName === "A" && el.textContent === "Button"
		)
		expect(prevLink).toBeDefined()
		expect(prevLink!.getAttribute("href")).toBe("/button")
		prevLink!.dispatchEvent({ type: "click" })
		expect(findFirst(main!, el => el.tagName === "H1")?.textContent).toBe("Button")

		app.remove()
	})

	it("opens mobile modal BrNavigationRail from topbar, navigates, closes, and reopens cleanly", () => {
		const win = window as unknown as {
			matchMedia?: (query: string) => {
				media: string
				matches: boolean
				addEventListener: () => void
				removeEventListener: () => void
			}
		}
		const prevMatchMedia = win.matchMedia
		win.matchMedia = (query: string) => ({
			media: query,
			matches: query.includes("max-width"),
			addEventListener: () => {},
			removeEventListener: () => {},
		})

		const app = createDemoApp({ initialPage: "overview", syncUrl: false })
		try {
			const shell = app.element() as unknown as MockElement
			document.body.append(shell as unknown as Node)

			const sidebar = findFirst(shell, el => el.getAttribute("data-demo") === "sidebar")!
			expect(sidebar.getAttribute("br:mode")).toBe("modal")

			const panelEl = findFirst(sidebar, el => el.getAttribute("br:panel") !== null)!
			expect(panelEl).toBeDefined()
			expect(panelEl.open).toBe(false)

			const menuBtn = findFirst(
				shell,
				el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Open navigation"
			)
			expect(menuBtn).toBeDefined()
			expect(menuBtn!.getAttribute("aria-expanded")).toBe("false")

			// Open modal navigation rail
			menuBtn!.dispatchEvent({ type: "click" })
			expect(menuBtn!.getAttribute("aria-expanded")).toBe("true")
			expect(panelEl.open).toBe(true)

			// Click Slider inside modal navigation rail
			const sliderItem = findNavItem(sidebar, "Slider")
			expect(sliderItem).toBeDefined()
			const sliderNav = findFirst(sliderItem!, el => el.tagName === "A")
			expect(sliderNav).toBeDefined()
			expect(sliderNav!.getAttribute("href")).toBe("/slider")
			sliderNav!.dispatchEvent({ type: "click" })

			expect(panelEl.open).toBe(false)
			expect(menuBtn!.getAttribute("aria-expanded")).toBe("false")

			const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")
			expect(findFirst(main!, el => el.tagName === "H1")?.textContent).toBe("Slider")

			// Reopen modal rail and verify active nav state is intact
			menuBtn!.dispatchEvent({ type: "click" })
			expect(panelEl.open).toBe(true)
			expect(sliderItem!.getAttribute("br:selected")).toBe("")
			expect(sliderNav!.getAttribute("aria-current")).toBe("page")
		}
		finally {
			app.remove()
			if (prevMatchMedia === undefined) {
				delete win.matchMedia
			}
			else {
				win.matchMedia = prevMatchMedia
			}
		}
	})

	it("supports browser history Back/Forward, document.title, and 404 fallback", () => {
		const router = new Router({ mode: Router.Mode.Memory, initialEntries: ["/"] })
		const app = createDemoApp({ router })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const topbar = findFirst(shell, el => el.getAttribute("data-demo") === "topbar")!
		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")!
		const topbarBadge = () => {
			const codes = findAll(topbar, el => el.tagName === "CODE")
			return codes[codes.length - 1]?.textContent
		}

		expect(document.title).toBe("Overview · Biru UI")
		expect(topbarBadge()).toBe("Overview")

		router.navigate("/dialog")
		expect(findFirst(main, el => el.tagName === "H1")?.textContent).toBe("Dialog")
		expect(document.title).toBe("Dialog · Biru UI")

		router.back()
		expect(findFirst(main, el => el.tagName === "H1")?.textContent).toBe("Overview")
		expect(document.title).toBe("Overview · Biru UI")

		router.forward()
		expect(findFirst(main, el => el.tagName === "H1")?.textContent).toBe("Dialog")

		// Unknown path renders 404 view with Back to Overview link
		router.navigate("/does-not-exist")
		expect(findFirst(main, el => el.tagName === "H1")?.textContent).toBe("Page Not Found")
		expect(document.title).toBe("Page Not Found · Biru UI")
		expect(topbarBadge()).toBe("Not Found")

		const backHome = findFirst(
			main,
			el => el.tagName === "A" && el.textContent === "Back to Overview"
		)
		expect(backHome).toBeDefined()
		backHome!.dispatchEvent({ type: "click" })
		expect(router.pathname.value).toBe("/")
		expect(findFirst(main, el => el.tagName === "H1")?.textContent).toBe("Overview")

		app.remove()
		router.destroy()
	})

	it("updates root BrConfig br:theme, br:density, dir, locale, and br:animation from options menu", () => {
		const app = createDemoApp({ initialPage: "overview", syncUrl: false })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const sidebar = findFirst(shell, el => el.getAttribute("data-demo") === "sidebar")!
		const optionsTrigger = findFirst(
			sidebar,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "Demo options"
		)

		expect(optionsTrigger).toBeDefined()
		expect(optionsTrigger!.getAttribute("aria-haspopup")).toBe("menu")
		expect(optionsTrigger!.getAttribute("aria-expanded")).toBe("false")
		expect(shell.classList.contains("br:config")).toBe(true)
		expect(shell.getAttribute("br:theme")).toBe("system")
		expect(shell.getAttribute("br:density")).toBe("auto")
		expect(shell.getAttribute("br:animation")).toBe("system")

		const openMenu = () => {
			optionsTrigger!.dispatchEvent({ type: "click" })
		}
		const findSubTrigger = (label: string) => findFirst(
			shell,
			el => el.getAttribute("role") === "menuitem"
				&& el.getAttribute("aria-haspopup") === "menu"
				&& el.textContent.includes(label)
		)
		const findRadio = (label: string) => findFirst(
			shell,
			el => el.getAttribute("role") === "menuitemradio" && el.textContent.includes(label)
		)

		// Theme -> Dark
		openMenu()
		expect(optionsTrigger!.getAttribute("aria-expanded")).toBe("true")
		const themeSub = findSubTrigger("Theme")
		expect(themeSub).toBeDefined()
		themeSub!.dispatchEvent({ type: "click" })
		const darkOpt = findRadio("Dark")
		expect(darkOpt).toBeDefined()
		darkOpt!.dispatchEvent({ type: "click" })
		expect(shell.getAttribute("br:theme")).toBe("dark")
		expect(optionsTrigger!.getAttribute("aria-expanded")).toBe("false")

		// Theme -> Light
		openMenu()
		findSubTrigger("Theme")!.dispatchEvent({ type: "click" })
		findRadio("Light")!.dispatchEvent({ type: "click" })
		expect(shell.getAttribute("br:theme")).toBe("light")

		// Accent -> open dialog, pick swatch, reset default, and close
		openMenu()
		const accentItem = findFirst(
			shell,
			el => el.getAttribute("role") === "menuitem"
				&& el.textContent.includes("Accent")
		)
		expect(accentItem).toBeDefined()
		accentItem!.dispatchEvent({ type: "click" })
		const accentDialog = findFirst(
			shell,
			el => el.getAttribute("data-demo") === "accent-dialog"
		)
		expect(accentDialog).toBeDefined()
		expect(accentDialog!.open).toBe(true)
		const emeraldSwatch = findFirst(
			accentDialog!,
			el => el.tagName === "BUTTON" && el.getAttribute("aria-label") === "#10b981"
		)
		expect(emeraldSwatch).toBeDefined()
		emeraldSwatch!.dispatchEvent({ type: "click" })
		expect(shell.style.getPropertyValue("--br-config-color-accent-light")).not.toBe("")
		const resetAccentBtn = findFirst(
			accentDialog!,
			el => el.tagName === "BUTTON" && el.textContent.includes("Reset default")
		)
		expect(resetAccentBtn).toBeDefined()
		resetAccentBtn!.dispatchEvent({ type: "click" })
		expect(shell.style.getPropertyValue("--br-config-color-accent-light")).toBe("")
		const doneBtn = findFirst(
			accentDialog!,
			el => el.tagName === "BUTTON" && el.textContent === "Done"
		)
		expect(doneBtn).toBeDefined()
		doneBtn!.dispatchEvent({ type: "click" })
		expect(accentDialog!.open).toBe(false)

		// Density -> Comfortable, then Compact
		openMenu()
		findSubTrigger("Density")!.dispatchEvent({ type: "click" })
		findRadio("Comfortable")!.dispatchEvent({ type: "click" })
		expect(shell.getAttribute("br:density")).toBe("comfortable")

		openMenu()
		findSubTrigger("Density")!.dispatchEvent({ type: "click" })
		findRadio("Compact")!.dispatchEvent({ type: "click" })
		expect(shell.getAttribute("br:density")).toBe("compact")

		// Direction -> RTL
		openMenu()
		findSubTrigger("Direction")!.dispatchEvent({ type: "click" })
		findRadio("RTL")!.dispatchEvent({ type: "click" })
		expect(shell.getAttribute("dir")).toBe("rtl")

		// Language -> Bahasa Indonesia
		openMenu()
		findSubTrigger("Language")!.dispatchEvent({ type: "click" })
		findRadio("Bahasa Indonesia")!.dispatchEvent({ type: "click" })
		openMenu()
		expect(findSubTrigger("Language")!.textContent).toContain("id-ID")

		// Animation -> Off, then On
		const animSub = findSubTrigger("Animation")
		expect(animSub).toBeDefined()
		animSub!.dispatchEvent({ type: "click" })
		findRadio("Off")!.dispatchEvent({ type: "click" })
		expect(shell.getAttribute("br:animation")).toBe("off")

		openMenu()
		findSubTrigger("Animation")!.dispatchEvent({ type: "click" })
		findRadio("On")!.dispatchEvent({ type: "click" })
		expect(shell.getAttribute("br:animation")).toBe("on")

		app.remove()
	})

	it("increments button counter after toggling Leading icon without recreating text nodes", () => {
		const app = createDemoApp({ initialPage: "button", syncUrl: false })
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

	it("supports interactive Fragment, BrIf, BrFor, and Router & Views demo playgrounds", () => {
		const router = new Router({ mode: Router.Mode.Memory, initialEntries: ["/fragment"] })
		const app = createDemoApp({ router })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)
		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")!

		// 1. BrFragment playground
		const stageFrag = findFirst(main, el => el.getAttribute("data-demo") === "stage")!
		expect(stageFrag.textContent).toContain("BeforeAlphaSlot #1Chip 1After")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Add chip")!
			.dispatchEvent({ type: "click" })
		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Swap reactive slot")!
			.dispatchEvent({ type: "click" })
		expect(stageFrag.textContent).toContain("Chip 2")
		expect(stageFrag.textContent).toContain("Slot #2")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Clear (undefined)")!
			.dispatchEvent({ type: "click" })
		expect(stageFrag.textContent).toBe("BeforeAfter")

		// 2. BrIf playground
		router.navigate("/if")
		const statusIf = findFirst(main, el => el.getAttribute("data-demo") === "status")!
		expect(statusIf.textContent).toContain("mounts=1")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Bob (Editor)")!
			.dispatchEvent({ type: "click" })
		expect(statusIf.textContent).toContain("Bob (Editor)")
		expect(statusIf.textContent).toContain("mounts=1")

		const keyedSwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-if-keyed"
		)!
		keyedSwitch.checked = true
		keyedSwitch.dispatchEvent({ type: "change" })
		expect(statusIf.textContent).toContain("mounts=2")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Alice (Admin)")!
			.dispatchEvent({ type: "click" })
		expect(statusIf.textContent).toContain("mounts=3")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Signed out")!
			.dispatchEvent({ type: "click" })
		expect(main.textContent).toContain("Signed out (fallback branch active).")

		// 3. BrFor playground
		router.navigate("/for")
		const statusFor = findFirst(main, el => el.getAttribute("data-demo") === "status")!
		expect(statusFor.textContent).toBe("items=3 • total row mounts=3")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Append")!
			.dispatchEvent({ type: "click" })
		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Reverse")!
			.dispatchEvent({ type: "click" })
		expect(statusFor.textContent).toBe("items=4 • total row mounts=4")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Clear (fallback)")!
			.dispatchEvent({ type: "click" })
		expect(main.textContent).toContain("List is empty (fallback mounted).")

		// 4. Router & Views embedded mini-router playground
		router.navigate("/router")
		const routerBlocks = findAll(main, el => el.getAttribute("data-demo") === "code-block")
		expect(routerBlocks.length).toBeGreaterThanOrEqual(2)
		const miniOutlet = findFirst(main, el => el.getAttribute("data-demo") === "mini-outlet")!
		expect(miniOutlet.textContent).toContain("Matched /home.")

		findFirst(main, el => el.tagName === "A" && el.textContent === "/home?id=10#abc")!
			.dispatchEvent({ type: "click" })
		expect(miniOutlet.textContent).toContain("Nested BrView(\"?id=10\") active")
		expect(miniOutlet.textContent).toContain("Nested BrView(\"#abc\") active")

		findFirst(main, el => el.tagName === "A" && el.textContent === "/users/new")!
			.dispatchEvent({ type: "click" })
		expect(miniOutlet.textContent).toContain("Static /users/new outranks /users/:id")

		findFirst(main, el => el.tagName === "A" && el.textContent === "/users/42")!
			.dispatchEvent({ type: "click" })
		expect(miniOutlet.textContent).toContain("Param id=42")

		findFirst(main, el => el.tagName === "A" && el.textContent === "/users/99")!
			.dispatchEvent({ type: "click" })
		expect(miniOutlet.textContent).toContain("Param id=99 (view mount #1)")

		findFirst(main, el => el.tagName === "A" && el.textContent === "/old (redirect)")!
			.dispatchEvent({ type: "click" })
		expect(miniOutlet.textContent).toContain("Matched /home.")

		const debugSwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-router-debug"
		)!
		debugSwitch.checked = true
		debugSwitch.dispatchEvent({ type: "change" })
		expect(miniOutlet.textContent).toContain("Additive standalone BrView(\"?debug\") mounted!")

		app.remove()
		router.destroy()
	})

	it("copies implementation example code to clipboard and cleans up timer on remove", async () => {
		vi.useFakeTimers()
		const writeText = vi.fn(() => Promise.resolve())
		vi.stubGlobal("navigator", {
			clipboard: { writeText },
		})

		const app = createDemoApp({ initialPage: "button", syncUrl: false })
		try {
			const shell = app.element() as unknown as MockElement
			document.body.append(shell as unknown as Node)

			const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")!
			const codeBlock = findFirst(main, el => el.getAttribute("data-demo") === "code-block")!
			const codeEl = findFirst(
				findFirst(codeBlock, el => el.tagName === "PRE")!,
				el => el.tagName === "CODE"
			)!
			const copyBtn = findFirst(codeBlock, el => el.tagName === "BUTTON")!

			expect(copyBtn.textContent).toBe("Copy")
			copyBtn.dispatchEvent({ type: "click" })
			await Promise.resolve()

			expect(writeText).toHaveBeenCalledTimes(1)
			expect(writeText).toHaveBeenCalledWith(codeEl.textContent)
			expect(copyBtn.textContent).toBe("Copied")

			vi.advanceTimersByTime(1800)
			expect(copyBtn.textContent).toBe("Copy")

			// Verify pending reset timer clears cleanly when page unmounts
			copyBtn.dispatchEvent({ type: "click" })
			await Promise.resolve()
			expect(copyBtn.textContent).toBe("Copied")

			app.remove()
			vi.advanceTimersByTime(1800)
		}
		finally {
			app.remove()
			vi.unstubAllGlobals()
			vi.useRealTimers()
		}
	})

	it("filters sidebar navigation via search input, handles empty results, and focuses on /", () => {
		const app = createDemoApp({ initialPage: "overview", syncUrl: false })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const sidebar = findFirst(shell, el => el.getAttribute("data-demo") === "sidebar")!
		const searchInput = findFirst(
			sidebar,
			el => el.tagName === "INPUT" && el.getAttribute("id") === "desktop-docs-search"
		)!
		expect(searchInput).toBeDefined()

		// Collapse rail first, then press '/' to expand and focus search input
		const railToggle = findFirst(
			sidebar,
			el => el.getAttribute("data-demo") === "rail-toggle"
		)!
		railToggle.dispatchEvent({ type: "click" })
		expect(sidebar.getAttribute("br:mode")).toBe("collapsed")

		document.dispatchEvent({ type: "keydown", key: "/" } as unknown as Event)
		expect(sidebar.getAttribute("br:mode")).toBe("expanded")
		expect(searchInput.focusCalls).toBe(1)

		// Search by API keyword ("computed" -> Reactivity / State)
		searchInput.value = "computed"
		searchInput.dispatchEvent({ type: "input" })
		const navLinks1 = findAll(sidebar, el => el.tagName === "A")
		expect(navLinks1.some(a => getNavLabel(a) === "Reactivity")).toBe(true)
		expect(navLinks1.some(a => getNavLabel(a) === "Slider")).toBe(false)

		// Search by accessibility/role keyword ("listbox" -> ComboBox)
		searchInput.value = "listbox"
		searchInput.dispatchEvent({ type: "input" })
		const navLinks2 = findAll(sidebar, el => el.tagName === "A")
		expect(navLinks2.some(a => getNavLabel(a) === "ComboBox")).toBe(true)

		// Unmatched search shows empty message with Clear search button
		searchInput.value = "xyznonexistenttoken"
		searchInput.dispatchEvent({ type: "input" })
		const emptyState = findFirst(sidebar, el => el.getAttribute("data-demo") === "nav-empty")
		expect(emptyState).toBeDefined()
		expect(emptyState!.textContent).toContain("xyznonexistenttoken")

		const clearEmptyBtn = findFirst(
			emptyState!,
			el => el.tagName === "BUTTON" && el.textContent === "Clear search"
		)!
		clearEmptyBtn.dispatchEvent({ type: "click" })
		expect(searchInput.value).toBe("")
		expect(findAll(sidebar, el => el.tagName === "A").length).toBe(64)

		app.remove()
	})

	it("renders On-this-page TOC, API summary, methods, constants, keyboard table, and related links", () => {
		const router = new Router({ mode: Router.Mode.Memory, initialEntries: ["/combobox"] })
		const app = createDemoApp({ router })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)

		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")!
		const apiCard = findFirst(main, el => el.getAttribute("data-demo") === "api-card")
		expect(apiCard).toBeDefined()
		expect(apiCard!.textContent).toContain("import { BrComboBox")

		const methodsTable = findFirst(main, el => el.getAttribute("data-demo") === "methods-table")
		expect(methodsTable).toBeDefined()
		expect(methodsTable!.textContent).toContain("selectedItem")

		const constantCards = findAll(main, el => el.getAttribute("data-demo") === "constant-card")
		expect(constantCards.length).toBeGreaterThanOrEqual(1)

		const kbdTable = findFirst(main, el => el.getAttribute("data-demo") === "kbd-table")
		expect(kbdTable).toBeDefined()
		expect(kbdTable!.textContent).toContain("ArrowDown")
		expect(kbdTable!.textContent).toContain("Escape")

		const toc = findFirst(main, el => el.getAttribute("data-demo") === "toc")
		expect(toc).toBeDefined()
		const tocButtons = findAll(toc!, el => el.tagName === "BUTTON")
		expect(tocButtons.length).toBeGreaterThanOrEqual(5)
		expect(tocButtons[0]!.getAttribute("aria-current")).toBe("location")
		expect(tocButtons[0]!.getAttribute("br:variant")).toBe("tonal colored")

		const methodsTocBtn = tocButtons.find(b => b.textContent === "Methods & Getters")!
		expect(methodsTocBtn).toBeDefined()
		expect(methodsTocBtn.getAttribute("br:variant")).toBeNull()
		methodsTocBtn.dispatchEvent({ type: "click" })
		expect(methodsTocBtn.getAttribute("aria-current")).toBe("location")
		expect(methodsTocBtn.getAttribute("br:variant")).toBe("tonal colored")
		expect(tocButtons[0]!.getAttribute("aria-current")).toBeNull()
		expect(tocButtons[0]!.getAttribute("br:variant")).toBeNull()
		expect(router.pathname.value).toBe("/combobox")

		// Related link navigates cleanly via Router
		const relatedList = findFirst(main, el => el.getAttribute("data-demo") === "related-list")!
		const popoverLink = findFirst(
			relatedList,
			el => el.tagName === "A" && el.textContent === "Popover"
		)!
		expect(popoverLink).toBeDefined()
		popoverLink.dispatchEvent({ type: "click" })
		expect(router.pathname.value).toBe("/popover")
		expect(findFirst(main, el => el.tagName === "H1")?.textContent).toBe("Popover")

		app.remove()
		router.destroy()
	})

	it("renders API summary header, runtime import, type chips, signatures, and Class / CSS", async () => {
		const writeText = vi.fn(() => Promise.resolve())
		vi.stubGlobal("navigator", {
			clipboard: { writeText },
		})

		const router = new Router({ mode: Router.Mode.Memory, initialEntries: ["/switch"] })
		const app = createDemoApp({ router })
		try {
			const shell = app.element() as unknown as MockElement
			document.body.append(shell as unknown as Node)

			const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")!
			const apiCard = findFirst(main, el => el.getAttribute("data-demo") === "api-card")!
			expect(apiCard).toBeDefined()

			const apiHeader = findFirst(apiCard, el => el.getAttribute("data-demo") === "api-header")!
			expect(apiHeader.textContent).toContain("switch.ts")

			const apiImport = findFirst(apiCard, el => el.getAttribute("data-demo") === "api-import")!
			expect(apiImport.textContent).toBe("import { BrSwitch } from './components/switch/switch'")
			expect(apiImport.textContent).not.toContain("type BrSwitchOptions")

			const apiChips = findFirst(apiCard, el => el.getAttribute("data-demo") === "api-chips")!
			const chipTexts = findAll(apiChips, el => el.tagName === "CODE").map(el => el.textContent)
			expect(chipTexts).toEqual([
				"BrSwitchOptions",
				"BrSwitchParts",
				"BrSwitchSize",
				"BrSwitchDefaultOptions",
			])

			const apiSignatures = findFirst(
				apiCard,
				el => el.getAttribute("data-demo") === "api-signatures"
			)!
			expect(findAll(apiSignatures, el => el.tagName === "PRE").length).toBe(2)

			const metaItems = findAll(apiCard, el => el.getAttribute("data-demo") === "api-meta-item")
			const classCssRow = metaItems.find(item => (
				findFirst(item, el => el.tagName === "DT")?.textContent === "Class / CSS"
			))!
			expect(classCssRow).toBeDefined()
			expect(classCssRow.textContent).toContain("br:switch")
			expect(classCssRow.textContent).toContain("src/components/switch/switch.scss")

			const copyBtn = findFirst(apiHeader, el => el.tagName === "BUTTON")!
			copyBtn.dispatchEvent({ type: "click" })
			await Promise.resolve()
			expect(writeText).toHaveBeenCalledWith("import { BrSwitch } from './components/switch/switch'")

			// Getting Started references BrConfig + config.scss
			router.navigate("/getting-started")
			const gsCard = findFirst(main, el => el.getAttribute("data-demo") === "api-card")!
			const gsHeader = findFirst(gsCard, el => el.getAttribute("data-demo") === "api-header")!
			expect(gsHeader.textContent).toContain("config.ts")

			const gsImport = findFirst(gsCard, el => el.getAttribute("data-demo") === "api-import")!
			expect(gsImport.textContent).toBe("import { BrConfig } from './components/config/config'")
			expect(findFirst(gsCard, el => el.getAttribute("data-demo") === "api-chips")).toBeUndefined()

			const gsMetaItems = findAll(gsCard, el => el.getAttribute("data-demo") === "api-meta-item")
			expect(
				gsMetaItems.some(item => findFirst(item, el => el.tagName === "DT")?.textContent === "Class / CSS")
			).toBe(false)
			expect(
				gsMetaItems.some(item => findFirst(item, el => el.tagName === "DT")?.textContent === "Stylesheet")
			).toBe(true)
		}
		finally {
			app.remove()
			router.destroy()
			vi.unstubAllGlobals()
		}
	})

	it("supports Getting Started, Reactivity, Component Base, and Theming interactive docs", () => {
		const router = new Router({
			mode: Router.Mode.Memory,
			initialEntries: ["/getting-started"],
		})
		const app = createDemoApp({ router })
		const shell = app.element() as unknown as MockElement
		document.body.append(shell as unknown as Node)
		const main = findFirst(shell, el => el.getAttribute("data-demo") === "main")!

		// 1. Getting Started counter
		const gsStatus = () => findFirst(main, el => el.getAttribute("data-demo") === "status")!.textContent
		expect(gsStatus()).toContain("count=0")
		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Increment")!
			.dispatchEvent({ type: "click" })
		expect(gsStatus()).toContain("count=1")
		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Reset")!
			.dispatchEvent({ type: "click" })
		expect(gsStatus()).toContain("count=0")

		// 2. Reactivity (State) subscribe, batching & lazy State.computed
		router.navigate("/state")
		const stateApiCard = findFirst(main, el => el.getAttribute("data-demo") === "api-card")!
		expect(stateApiCard.textContent).toContain("state.subscribe(")
		expect(main.textContent).toContain("Subscribing & Unsubscribing (state.subscribe)")

		const stateStatus = () => findFirst(main, el => el.getAttribute("data-demo") === "status")!.textContent
		expect(stateStatus()).toContain("subscribe (stopped) calls=0")
		expect(stateStatus()).toContain("effectRuns=1")
		expect(stateStatus()).toContain("lazyDouble (sleeping) computed=0")

		const subSwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-state-subscribe"
		)!
		const subImmediateSwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-state-subscribe-immediate"
		)!

		subSwitch.checked = true
		subSwitch.dispatchEvent({ type: "change" })
		expect(stateStatus()).toContain("subscribe (active) calls=0")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Update +10 (unbatched)")!
			.dispatchEvent({ type: "click" })
		expect(stateStatus()).toContain("subscribe (active) calls=2")
		expect(stateStatus()).toContain("effectRuns=3")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Update +10 (State.batch)")!
			.dispatchEvent({ type: "click" })
		expect(stateStatus()).toContain("subscribe (active) calls=3")
		expect(stateStatus()).toContain("effectRuns=4")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Set same value (Object.is skip)")!
			.dispatchEvent({ type: "click" })
		expect(stateStatus()).toContain("subscribe (active) calls=3")
		expect(stateStatus()).toContain("effectRuns=4")

		subSwitch.checked = false
		subSwitch.dispatchEvent({ type: "change" })
		expect(stateStatus()).toContain("subscribe (stopped) calls=3")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Update +10 (State.batch)")!
			.dispatchEvent({ type: "click" })
		expect(stateStatus()).toContain("subscribe (stopped) calls=3")
		expect(stateStatus()).toContain("effectRuns=5")

		subImmediateSwitch.checked = true
		subImmediateSwitch.dispatchEvent({ type: "change" })
		subSwitch.checked = true
		subSwitch.dispatchEvent({ type: "change" })
		expect(stateStatus()).toContain("subscribe (active) calls=4")

		const lazySwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-state-lazy"
		)!
		lazySwitch.checked = true
		lazySwitch.dispatchEvent({ type: "change" })
		expect(stateStatus()).toContain("lazyDouble (awake) computed=1")

		// 3. Component Base lifecycle mount / remove / reopen
		router.navigate("/component")
		const compStatus = () => findFirst(main, el => el.getAttribute("data-demo") === "status")!.textContent
		expect(compStatus()).toContain("mounted=true")
		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Increment state")!
			.dispatchEvent({ type: "click" })
		expect(compStatus()).toContain("clicks=1")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Remove (.remove())")!
			.dispatchEvent({ type: "click" })
		expect(compStatus()).toContain("mounted=false")
		expect(findFirst(main, el => el.getAttribute("data-demo") === "event-log")!.textContent)
			.toContain("onRemove #1")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Mount / Reopen")!
			.dispatchEvent({ type: "click" })
		expect(compStatus()).toContain("mounted=true")
		expect(findFirst(main, el => el.getAttribute("data-demo") === "event-log")!.textContent)
			.toContain("onCreate #2")

		// 3b. Element (BrElement) interactive controls
		router.navigate("/element")
		const previewEl = findFirst(main, el => el.getAttribute("id") === "demo-element-preview")!
		expect(previewEl).toBeDefined()
		expect(previewEl.tagName).toBe("SECTION")
		expect(previewEl.classList.contains("is-highlighted")).toBe(true)
		expect(previewEl.getAttribute("aria-busy")).toBeNull()

		const busySwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-element-busy"
		)!
		busySwitch.checked = true
		busySwitch.dispatchEvent({ type: "change" })
		expect(previewEl.getAttribute("aria-busy")).toBe("")

		const highlightSwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-element-highlight"
		)!
		highlightSwitch.checked = false
		highlightSwitch.dispatchEvent({ type: "change" })
		expect(previewEl.classList.contains("is-highlighted")).toBe(false)
		expect(previewEl.getAttribute("data-tone")).toBe("neutral")

		findFirst(main, el => el.tagName === "BUTTON" && el.textContent === "Add chip")!
			.dispatchEvent({ type: "click" })
		expect(previewEl.textContent).toContain("Item 3")

		// 4. Scoped Defaults interactive playground
		router.navigate("/default")
		const defaultStatus = () => findFirst(main, el => el.getAttribute("data-demo") === "status")!.textContent
		expect(defaultStatus()).toContain("size=small")
		const inheritedBtn = findFirst(
			main,
			el => el.tagName === "BUTTON" && el.textContent === "Inherited #1"
		)!
		const overrideBtn = findFirst(
			main,
			el => el.tagName === "BUTTON" && el.textContent === "Override (Filled Large)"
		)!
		expect(inheritedBtn.getAttribute("br:size")).toBe("small")
		expect(overrideBtn.getAttribute("br:size")).toBe("large")

		const disableScopeSwitch = findFirst(
			main,
			el => el.tagName === "INPUT" && el.getAttribute("name") === "demo-default-disabled"
		)!
		disableScopeSwitch.checked = true
		disableScopeSwitch.dispatchEvent({ type: "change" })
		expect(inheritedBtn.disabled).toBe(true)
		expect(overrideBtn.disabled).toBe(true)

		// 5. Theming & Tokens visualizers
		router.navigate("/theming")
		expect(findAll(main, el => el.getAttribute("data-demo") === "swatch-card").length).toBe(7)
		expect(findAll(main, el => el.getAttribute("data-demo") === "scale-row").length).toBe(22)
		expect(findAll(main, el => el.getAttribute("data-demo") === "shadow-card").length).toBe(5)
		expect(findAll(main, el => el.getAttribute("data-demo") === "border-card").length).toBe(3)
		expect(findAll(main, el => el.getAttribute("data-demo") === "motion-row").length).toBe(4)

		app.remove()
		router.destroy()
	})

	it("mounts page.render() inside State.scope() and auto-disposes on route change", () => {
		const router = new Router({ mode: Router.Mode.Memory, initialEntries: ["/state"] })
		const signal = new State(0)
		const onDispose = vi.fn()
		let effectRuns = 0

		const originalRender = statePage.render
		const renderSpy = vi.spyOn(statePage, "render").mockImplementation((r) => {
			State.effect(() => {
				void signal.value
				effectRuns++
			})
			State.onCleanup(onDispose)
			return originalRender.call(statePage, r)
		})

		try {
			const app = createDemoApp({ router })
			document.body.appendChild(app.element())

			expect(renderSpy).toHaveBeenCalledTimes(1)
			expect(effectRuns).toBe(1)
			expect(onDispose).not.toHaveBeenCalled()

			signal.set(1)
			expect(effectRuns).toBe(2)

			router.navigate("/button")
			expect(onDispose).toHaveBeenCalledTimes(1)

			signal.set(2)
			expect(effectRuns).toBe(2)

			app.remove()
		}
		finally {
			renderSpy.mockRestore()
			router.destroy()
		}
	})
})
