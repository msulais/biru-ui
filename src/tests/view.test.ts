import { afterEach, beforeEach, describe, expect, it } from "vitest"
import type { MockComment, MockElement } from "./_mock-dom"
import "./_mock-dom"
import { BrButton } from "../components/button"
import { BrComponent } from "../components/component"
import { BrDialog } from "../components/dialog"
import { BrText } from "../components/text"
import { BrRouter, BrView, BrViews } from "../router"
import { el } from "../demo/helpers"
import { State } from "../utils/state"

function _stubMatchMedia(initialMatches: boolean) {
	const win = window as unknown as Record<string, unknown>
	const prev = win.matchMedia
	let matches = initialMatches
	const listeners = new Set<(ev: MediaQueryListEvent) => void>()

	win.matchMedia = (_query: string) => ({
		get matches() {
			return matches
		},
		addEventListener: (_type: string, fn: (ev: MediaQueryListEvent) => void) => {
			listeners.add(fn)
		},
		removeEventListener: (_type: string, fn: (ev: MediaQueryListEvent) => void) => {
			listeners.delete(fn)
		},
	})

	return {
		setMatches(next: boolean) {
			matches = next
			for (const fn of [...listeners]) {
				fn({ matches: next } as MediaQueryListEvent)
			}
		},
		listenerCount: () => listeners.size,
		restore: () => {
			if (prev === undefined) {
				delete win.matchMedia
			}
			else {
				win.matchMedia = prev
			}
		},
	}
}

describe("BrView (standalone)", () => {
	const cleanups: (() => void)[] = []

	beforeEach(() => {
		document.body.replaceChildren()
		;(document as unknown as { title?: string }).title = ""
	})

	afterEach(() => {
		while (cleanups.length > 0) {
			cleanups.pop()!()
		}

		BrRouter.setDefault(undefined)
	})

	it("matches shorthand path, query, hash, and combined conditions additively", () => {
		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/home"] })
		cleanups.push(() => router.destroy())

		const homeView = new BrView("/home", {
			router,
			label: "home",
		}, () => [
			new BrText("Home:"),
			new BrView("?id=10", { label: "q10" }, [new BrText("Item10")]),
			new BrView("#abc", { label: "hash" }, [new BrText("HashABC")]),
		])
		const aboutView = new BrView("/about", { router }, [new BrText("About")])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(homeView.element(), aboutView.element())

		expect((homeView.startMarker as unknown as MockComment).data).toBe("home")
		expect(host.textContent).toBe("Home:")

		router.navigate("/home?id=10")
		expect(host.textContent).toBe("Home:Item10")

		router.navigate("/home?id=10#abc")
		expect(host.textContent).toBe("Home:Item10HashABC")

		router.navigate("/about")
		expect(host.textContent).toBe("About")

		homeView.remove()
		aboutView.remove()
	})

	it("supports structured conditions (path[], query, hash[], media, when), fallback, title, and redirect", () => {
		const mq = _stubMatchMedia(false)
		cleanups.push(mq.restore)

		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/old"] })
		cleanups.push(() => router.destroy())
		const gate = new State(false)
		let fallbackCreates = 0

		const redirectView = new BrView("/old", {
			router,
			redirect: "/a?tab=api#one",
		})

		const view = new BrView({
			path: ["/a", "/b"],
			query: "tab=api & !draft",
			hash: ["#one", "two"],
			media: "(min-width: 48rem)",
			when: gate,
		}, {
			router,
			title: "Matched Page",
			fallback: () => {
				fallbackCreates++
				return [new BrText("NoMatch")]
			},
		}, [new BrText("Matched")])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(redirectView.element(), view.element())

		// Redirect moved /old -> /a?tab=api#one automatically
		expect(router.pathname.value).toBe("/a")
		expect(host.textContent).toBe("NoMatch")
		expect(fallbackCreates).toBe(1)

		// Enable gate -> still blocked by media=false (fallback not remounted)
		gate.set(true)
		expect(fallbackCreates).toBe(1)
		expect(host.textContent).toBe("NoMatch")

		// Enable media -> view mounts and sets document.title
		mq.setMatches(true)
		expect(host.textContent).toBe("Matched")
		expect(document.title).toBe("Matched Page")
		expect(mq.listenerCount()).toBe(1)

		// Query no longer matches
		router.navigate("/b?tab=api&draft=1#two")
		expect(host.textContent).toBe("NoMatch")

		redirectView.remove()
		view.remove()
		expect(mq.listenerCount()).toBe(0)
	})

	it("updates params reactively when keyed is false and remounts when keyed is true", () => {
		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/users/1"] })
		cleanups.push(() => router.destroy())

		let nonKeyedBuilds = 0
		let nonKeyedRemoves = 0
		const nonKeyed = new BrView("/users/:id", {
			router,
			title: (p) => `User ${p.id}`,
		}, (ctx) => {
			nonKeyedBuilds++
			return [
				el("span", [new BrText(State.computed(() => `U:${ctx.params.value.id}`))], {
					onRemove: () => {
						nonKeyedRemoves++
					},
				}),
			]
		})

		let keyedBuilds = 0
		let keyedRemoves = 0
		const keyed = new BrView("/users/:id", {
			router,
			keyed: true,
		}, (ctx) => {
			keyedBuilds++
			return [
				el("em", [new BrText(ctx.params.value.id)], {
					onRemove: () => {
						keyedRemoves++
					},
				}),
			]
		})

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(...nonKeyed.nodes(), ...keyed.nodes())

		const nonKeyedNode = host.children[1]
		expect(host.textContent).toBe("U:11")
		expect(document.title).toBe("User 1")
		expect(nonKeyedBuilds).toBe(1)
		expect(keyedBuilds).toBe(1)

		// Same path/params with different query should NOT remount keyed view or rebuild nonKeyed
		router.navigate("/users/1?sort=asc")
		expect(nonKeyedBuilds).toBe(1)
		expect(keyedBuilds).toBe(1)

		// Param change /users/1 -> /users/2 reuses nonKeyed DOM, remounts keyed DOM
		router.navigate("/users/2")
		expect(nonKeyedBuilds).toBe(1)
		expect(nonKeyedRemoves).toBe(0)
		expect(host.children[1]).toBe(nonKeyedNode)
		expect(keyedBuilds).toBe(2)
		expect(keyedRemoves).toBe(1)
		expect(host.textContent).toBe("U:22")
		expect(document.title).toBe("User 2")

		nonKeyed.remove()
		keyed.remove()
	})

	it("evaluates lazily, integrates inside containers, and reopens after remove()", () => {
		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/home"] })
		cleanups.push(() => router.destroy())

		let creates = 0
		const view = new BrView("/home", { router }, () => {
			creates++
			return [new BrText("Inside")]
		})

		expect(creates).toBe(0)

		const sibling = new State<BrComponent<any>>(new BrText("|S1"))
		const button = new BrButton({}, [view, sibling])
		const btnEl = button.element() as unknown as MockElement
		expect(creates).toBe(1)
		expect(btnEl.textContent).toBe("Inside|S1")

		sibling.set(new BrText("|S2"))
		expect(btnEl.textContent).toBe("Inside|S2")

		const dialog = new BrDialog({}, [
			new BrView("/home", { router }, [new BrText("DialogHome")]),
		])
		expect((dialog.element() as unknown as MockElement).textContent).toBe("DialogHome")

		button.remove()
		dialog.remove()
		expect(creates).toBe(1)

		// Route changes while removed must not instantiate view
		router.navigate("/other")
		router.navigate("/home")
		expect(creates).toBe(1)

		// Reopening mounts fresh
		const hostEl = document.createElement("div")
		hostEl.append(view.element())
		expect(creates).toBe(2)
		expect((hostEl as unknown as MockElement).textContent).toBe("Inside")
		view.remove()
	})
})

describe("BrViews (exclusive scored switch)", () => {
	const cleanups: (() => void)[] = []

	beforeEach(() => {
		document.body.replaceChildren()
		;(document as unknown as { title?: string }).title = ""
	})

	afterEach(() => {
		while (cleanups.length > 0) {
			cleanups.pop()!()
		}

		BrRouter.setDefault(undefined)
	})

	it("picks the highest-scoring route regardless of declaration order and handles fallback", () => {
		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/users/new"] })
		cleanups.push(() => router.destroy())

		const views = new BrViews({
			router,
		}, [
			new BrView("*", {}, () => [new BrText("404")]),
			new BrView("/users/:id", {}, (ctx) => [
				new BrText(State.computed(() => `User:${ctx.params.value.id}`)),
			]),
			new BrView("/users/new", {}, () => [new BrText("NewUser")]),
			new BrView("/home", {}, () => [new BrText("Home")]),
			new BrView("/home?id=10", {}, () => [new BrText("Home10")]),
		])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(...views.nodes())

		// /users/new beats /users/:id and * even though listed after both
		expect(host.textContent).toBe("NewUser")

		router.navigate("/users/42")
		expect(host.textContent).toBe("User:42")

		router.navigate("/home")
		expect(host.textContent).toBe("Home")

		router.navigate("/home?id=10")
		expect(host.textContent).toBe("Home10")

		router.navigate("/missing/page")
		expect(host.textContent).toBe("404")

		views.remove()

		// Without "*" route, BrViews uses its own fallback without remounting on repeated misses
		let fallbackRuns = 0
		const withFallback = new BrViews({
			router,
			fallback: () => {
				fallbackRuns++
				return [new BrText("SwitchFallback")]
			},
		}, [
			new BrView("/home", {}, () => [new BrText("Home")]),
		])
		const fbHostEl = document.createElement("div")
		fbHostEl.append(withFallback.element())
		expect((fbHostEl as unknown as MockElement).textContent).toBe("SwitchFallback")
		expect(fallbackRuns).toBe(1)

		router.navigate("/still-missing")
		expect(fallbackRuns).toBe(1)
		withFallback.remove()
	})

	it("keeps persistent prefix layouts mounted across nested child route switches", () => {
		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/docs"] })
		cleanups.push(() => router.destroy())

		let layoutMounts = 0
		let layoutRemoves = 0

		const routes = new BrViews({ router }, [
			new BrView("/docs/*", {}, () => {
				layoutMounts++
				return [
					el("section", [
						new BrText("DocsShell["),
						new BrViews({}, [
							new BrView("/docs", {}, () => [new BrText("Intro")]),
							new BrView("/docs/button", {}, () => [new BrText("ButtonDoc")]),
							new BrView("/docs/slider", {}, () => [new BrText("SliderDoc")]),
						]),
						new BrText("]"),
					], {
						onRemove: () => {
							layoutRemoves++
						},
					}),
				]
			}),
			new BrView("/about", {}, () => [new BrText("About")]),
		])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(routes.element())
		const layoutNode = host.children[1]

		expect(layoutMounts).toBe(1)
		expect(host.textContent).toBe("DocsShell[Intro]")

		router.navigate("/docs/button")
		expect(layoutMounts).toBe(1)
		expect(layoutRemoves).toBe(0)
		expect(host.children[1]).toBe(layoutNode)
		expect(host.textContent).toBe("DocsShell[ButtonDoc]")

		router.navigate("/docs/slider")
		expect(layoutMounts).toBe(1)
		expect(host.textContent).toBe("DocsShell[SliderDoc]")

		router.navigate("/about")
		expect(layoutRemoves).toBe(1)
		expect(host.textContent).toBe("About")

		routes.remove()
	})

	it("handles keyed remounting, reactive media/when triggers, redirect, title, and reopen", () => {
		const mq = _stubMatchMedia(false)
		cleanups.push(mq.restore)

		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/legacy"] })
		cleanups.push(() => router.destroy())
		const mobileEnabled = new State(true)
		let itemBuilds = 0

		const routes = new BrViews({ router }, [
			new BrView("/legacy", { redirect: "/items/1" }),
			new BrView({
				path: "/items/:id",
				media: "(max-width: 40rem)",
				when: mobileEnabled,
			}, {
				title: (p) => `Mobile ${p.id}`,
			}, (ctx) => [
				new BrText(`MobileItem:${ctx.params.value.id}`),
			]),
			new BrView("/items/:id", {
				keyed: true,
				title: (p) => `Desktop ${p.id}`,
			}, (ctx) => {
				itemBuilds++
				return [new BrText(`DesktopItem:${ctx.params.value.id}`)]
			}),
		])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		hostEl.append(routes.element())

		expect(router.pathname.value).toBe("/items/1")
		expect(host.textContent).toBe("DesktopItem:1")
		expect(document.title).toBe("Desktop 1")
		expect(itemBuilds).toBe(1)

		// Keyed route remounts on param change
		router.navigate("/items/2")
		expect(itemBuilds).toBe(2)
		expect(host.textContent).toBe("DesktopItem:2")
		expect(document.title).toBe("Desktop 2")

		// Media query flips to true -> higher-scoring mobile route wins automatically
		mq.setMatches(true)
		expect(host.textContent).toBe("MobileItem:2")
		expect(document.title).toBe("Mobile 2")

		// Turning off reactive `when` gate drops back to desktop route
		mobileEnabled.set(false)
		expect(host.textContent).toBe("DesktopItem:2")

		routes.remove()
		expect(mq.listenerCount()).toBe(0)
		expect(host.children.length).toBe(0)

		// Updates while removed do nothing
		router.navigate("/items/3")
		expect(host.children.length).toBe(0)

		// Reopens cleanly
		hostEl.append(...routes.nodes())
		expect(host.textContent).toBe("DesktopItem:3")
		routes.remove()
	})
})
