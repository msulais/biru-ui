import { describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component"
import { BrText } from "../components/text"
import { BrLink } from "../components/link"
import { BrRouter, createBrowserHistory, createHashHistory } from "../router"
import { State } from "../utils/state"

describe("BrLink", () => {
	it("exports Classes and Target constants", () => {
		expect(BrLink.Classes.Link).toBe("br:link")
		expect(BrLink.Target.Self).toBe("_self")
		expect(BrLink.Target.Blank).toBe("_blank")
		expect(BrLink.Target.Parent).toBe("_parent")
		expect(BrLink.Target.Top).toBe("_top")
	})

	it("renders anchor element with class br:link, children, and omitted unset attrs", () => {
		const link = new BrLink({}, [new BrText("Visit")])
		const el = link.element() as unknown as MockElement

		expect(el.tagName).toBe("A")
		expect(el.classList.contains("br:link")).toBe(true)
		expect(el.getAttribute("href")).toBeNull()
		expect(el.getAttribute("target")).toBeNull()
		expect(el.getAttribute("rel")).toBeNull()
		expect(el.getAttribute("download")).toBeNull()
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Visit")
	})

	it("applies static href, target, rel, and download options", () => {
		const linkBool = new BrLink({
			href: "/docs",
			target: BrLink.Target.Blank,
			rel: "noopener noreferrer",
			download: true,
		}, [new BrText("Docs")])
		const elBool = linkBool.element() as unknown as MockElement

		expect(elBool.getAttribute("href")).toBe("/docs")
		expect(elBool.getAttribute("target")).toBe("_blank")
		expect(elBool.getAttribute("rel")).toBe("noopener noreferrer")
		expect(elBool.getAttribute("download")).toBe("")

		const linkNamed = new BrLink({
			href: "/report.pdf",
			download: "annual-report.pdf",
		}, [new BrText("File")])
		const elNamed = linkNamed.element() as unknown as MockElement

		expect(elNamed.getAttribute("download")).toBe("annual-report.pdf")
	})

	it("reactively updates href, target, rel, download, and children via State", () => {
		const label = new State("Initial")
		const href = new State<string | undefined>("/start")
		const target = new State<string | undefined>(BrLink.Target.Self)
		const rel = new State<string | undefined>("nofollow")
		const download = new State<boolean | string | undefined>(true)
		const children = new State<StateData<BrComponent<any>>[]>([new BrText(label)])

		const link = new BrLink({ href, target, rel, download }, children)
		const el = link.element() as unknown as MockElement

		expect(el.getAttribute("href")).toBe("/start")
		expect(el.getAttribute("target")).toBe("_self")
		expect(el.getAttribute("rel")).toBe("nofollow")
		expect(el.getAttribute("download")).toBe("")
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Initial")

		label.set("Updated")
		href.set("/next")
		target.set(BrLink.Target.Blank)
		rel.set("noopener")
		download.set("guide.pdf")

		expect((el.children[0] as MockTextNode).nodeValue).toBe("Updated")
		expect(el.getAttribute("href")).toBe("/next")
		expect(el.getAttribute("target")).toBe("_blank")
		expect(el.getAttribute("rel")).toBe("noopener")
		expect(el.getAttribute("download")).toBe("guide.pdf")

		download.set(false)
		expect(el.getAttribute("download")).toBeNull()

		href.set(undefined)
		target.set(undefined)
		rel.set(undefined)
		download.set(undefined)

		expect(el.getAttribute("href")).toBeNull()
		expect(el.getAttribute("target")).toBeNull()
		expect(el.getAttribute("rel")).toBeNull()
		expect(el.getAttribute("download")).toBeNull()

		children.set([new BrText("Replaced")])
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Replaced")
	})

	it("cleans up children and subscriptions on remove()", () => {
		const label = new State("Active")
		const href = new State<string | undefined>("/home")
		const child = new BrText(label)
		let childRemoved = false
		child.onRemove(() => {
			childRemoved = true
		})

		const link = new BrLink({ href }, [child])
		const el = link.element() as unknown as MockElement
		const textNode = el.children[0] as MockTextNode

		expect(textNode.nodeValue).toBe("Active")
		expect(el.getAttribute("href")).toBe("/home")

		link.remove()
		expect(el.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(textNode.removed).toBe(true)

		label.set("After remove")
		href.set("/changed")
		expect(textNode.nodeValue).toBe("Active")
		expect(el.getAttribute("href")).toBe("/home")
	})

	it("integrates with BrRouter for resolved hrefs, SPA click interception, aria-current, and cleanup", () => {
		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/home"] })
		const docsLink = new BrLink({
			router,
			href: "/docs",
			exact: false,
		}, [new BrText("Docs")])
		const buttonLink = new BrLink({
			router,
			href: "/docs/button",
			replace: true,
			ariaCurrent: "step",
		}, [new BrText("Button")])
		const noAriaLink = new BrLink({
			router,
			href: "/about",
			ariaCurrent: false,
		}, [new BrText("About")])

		const docsEl = docsLink.element() as unknown as MockElement
		const buttonEl = buttonLink.element() as unknown as MockElement
		const noAriaEl = noAriaLink.element() as unknown as MockElement

		expect(docsEl.getAttribute("aria-current")).toBeNull()
		expect(buttonEl.getAttribute("aria-current")).toBeNull()

		// Primary click navigates via router and calls preventDefault()
		const clickEv = { type: "click", button: 0, defaultPrevented: false }
		docsEl.dispatchEvent(clickEv)
		expect(clickEv.defaultPrevented).toBe(true)
		expect(router.pathname.value).toBe("/docs")
		expect(docsEl.getAttribute("aria-current")).toBe("page")

		// Navigating to /docs/button keeps prefix docsLink active and sets custom aria-current="step"
		buttonEl.dispatchEvent({ type: "click", button: 0 })
		expect(router.pathname.value).toBe("/docs/button")
		expect(docsEl.getAttribute("aria-current")).toBe("page")
		expect(buttonEl.getAttribute("aria-current")).toBe("step")

		// Replace option replaced "/docs" so back() returns directly to "/home"
		router.back()
		expect(router.pathname.value).toBe("/home")
		expect(docsEl.getAttribute("aria-current")).toBeNull()
		expect(buttonEl.getAttribute("aria-current")).toBeNull()

		// ariaCurrent: false never sets aria-current even when active
		noAriaEl.dispatchEvent({ type: "click" })
		expect(router.pathname.value).toBe("/about")
		expect(noAriaEl.getAttribute("aria-current")).toBeNull()

		// Modified clicks, non-primary button, defaultPrevented, _blank, download,
		// and external URLs bypass SPA navigation
		const bypassClicks = [
			{ type: "click", ctrlKey: true },
			{ type: "click", metaKey: true },
			{ type: "click", shiftKey: true },
			{ type: "click", altKey: true },
			{ type: "click", button: 1 },
			{ type: "click", defaultPrevented: true },
		]
		for (const ev of bypassClicks) {
			docsEl.dispatchEvent(ev)
			expect(router.pathname.value).toBe("/about")
		}

		const blankLink = new BrLink({
			router,
			href: "/docs",
			target: BrLink.Target.Blank,
		}, [new BrText("Blank")])
		const downloadLink = new BrLink({
			router,
			href: "/file.zip",
			download: true,
		}, [new BrText("File")])
		const externalLink = new BrLink({
			router,
			href: "https://example.com",
		}, [new BrText("Ext")])
		;(blankLink.element() as unknown as MockElement).dispatchEvent({ type: "click" })
		;(downloadLink.element() as unknown as MockElement).dispatchEvent({ type: "click" })
		;(externalLink.element() as unknown as MockElement).dispatchEvent({ type: "click" })
		expect(router.pathname.value).toBe("/about")
		expect((externalLink.element() as unknown as MockElement).getAttribute("href")).toBe(
			"https://example.com"
		)

		// Verify cleanup stops click & location listeners
		docsLink.remove()
		router.navigate("/docs")
		expect(docsEl.getAttribute("aria-current")).toBeNull()

		buttonLink.remove()
		noAriaLink.remove()
		blankLink.remove()
		downloadLink.remove()
		externalLink.remove()
		router.destroy()
	})

	it("resolves hrefs cleanly in hash mode and browser base mode", () => {
		const win = window as unknown as Record<string, unknown>
		const prevLoc = win.location
		const prevHist = win.history
		win.location = { pathname: "/app/home", search: "", hash: "#/home" }
		win.history = { state: null, pushState() {}, replaceState() {}, go() {} }

		try {
			const hashRouter = new BrRouter({ history: createHashHistory() })
			const hashLink = new BrLink({ router: hashRouter, href: "/docs" }, [new BrText("Hash")])
			expect((hashLink.element() as unknown as MockElement).getAttribute("href")).toBe("#/docs")
			hashLink.remove()
			hashRouter.destroy()

			const browserRouter = new BrRouter({ history: createBrowserHistory("/app") })
			const baseLink = new BrLink({
				router: browserRouter,
				href: "/users/1",
			}, [new BrText("Base")])
			expect((baseLink.element() as unknown as MockElement).getAttribute("href")).toBe(
				"/app/users/1"
			)
			baseLink.remove()
			browserRouter.destroy()
		}
		finally {
			if (prevLoc === undefined) {
				delete win.location
			}
			else {
				win.location = prevLoc
			}

			if (prevHist === undefined) {
				delete win.history
			}
			else {
				win.history = prevHist
			}
		}
	})
})
