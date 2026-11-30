import { afterEach, describe, expect, it } from "vitest"
import type { BrLocation } from "../router"
import "./_mock-dom"
import {
	BrRouter,
	compileCondition,
	compilePathPattern,
	compileQueryExpression,
	createBrowserHistory,
	createHashHistory,
	createMediaQuery,
	createMemoryHistory,
	formatUrl,
	isExternalHref,
	matchQueryExpression,
	normalizeBase,
	normalizePathname,
	parseUrl,
	resolveUrl,
} from "../router"
import { State } from "../utils/state"

function _createStubWindowEnv(initialHref: string) {
	const parsed = new URL(initialHref, "https://example.com")
	const win = window as unknown as Record<string, unknown> & {
		dispatchEvent: (ev: Record<string, unknown> & { type: string }) => boolean
	}
	const prevLoc = win.location
	const prevHist = win.history
	const prevMatchMedia = win.matchMedia
	const prevScrollTo = win.scrollTo

	type HistoryCall = {
		type  : "push" | "replace" | "go"
		data ?: unknown
		url  ?: string
		delta?: number
	}
	const historyCalls: HistoryCall[] = []
	const stubLocation = {
		pathname: parsed.pathname,
		search: parsed.search,
		hash: parsed.hash,
	}
	const stubHistory = {
		state: null as unknown,
		pushState(data: unknown, _title: string, url?: string) {
			historyCalls.push({ type: "push", data, url })
			stubHistory.state = data
			if (url !== undefined) {
				const next = new URL(url, "https://example.com" + stubLocation.pathname + stubLocation.search)
				stubLocation.pathname = next.pathname
				stubLocation.search = next.search
				stubLocation.hash = next.hash
			}
		},
		replaceState(data: unknown, _title: string, url?: string) {
			historyCalls.push({ type: "replace", data, url })
			stubHistory.state = data
			if (url !== undefined) {
				const next = new URL(url, "https://example.com" + stubLocation.pathname + stubLocation.search)
				stubLocation.pathname = next.pathname
				stubLocation.search = next.search
				stubLocation.hash = next.hash
			}
		},
		go(delta: number) {
			historyCalls.push({ type: "go", delta })
		},
	}

	win.location = stubLocation
	win.history = stubHistory

	return {
		win,
		stubLocation,
		stubHistory,
		historyCalls,
		restore: () => {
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

			if (prevMatchMedia === undefined) {
				delete win.matchMedia
			}
			else {
				win.matchMedia = prevMatchMedia
			}

			if (prevScrollTo === undefined) {
				delete win.scrollTo
			}
			else {
				win.scrollTo = prevScrollTo
			}
		},
	}
}

describe("Router URL utilities and history adapters", () => {
	const cleanups: (() => void)[] = []

	afterEach(() => {
		while (cleanups.length > 0) {
			cleanups.pop()!()
		}

		BrRouter.setDefault(undefined)
	})

	it("normalizes bases, pathnames, parses/formats/resolves URLs, and detects external hrefs", () => {
		expect(normalizeBase()).toBe("")
		expect(normalizeBase("/")).toBe("")
		expect(normalizeBase(" /app/sub/ ")).toBe("/app/sub")
		expect(normalizeBase("app")).toBe("/app")

		expect(normalizePathname("")).toBe("/")
		expect(normalizePathname("/")).toBe("/")
		expect(normalizePathname("docs//button/")).toBe("/docs/button")

		const loc = parseUrl("/docs/button/?tab=api&tab=demo#props", { from: "test" })
		expect(loc.pathname).toBe("/docs/button")
		expect(loc.search).toBe("?tab=api&tab=demo")
		expect(loc.searchParams.getAll("tab")).toEqual(["api", "demo"])
		expect(loc.hash).toBe("#props")
		expect(loc.state).toEqual({ from: "test" })
		expect(formatUrl(loc)).toBe("/docs/button?tab=api&tab=demo#props")

		const cur = parseUrl("/docs/button?tab=api#old")
		expect(formatUrl(resolveUrl("#new", cur))).toBe("/docs/button?tab=api#new")
		expect(formatUrl(resolveUrl("?tab=demo", cur))).toBe("/docs/button?tab=demo")
		expect(formatUrl(resolveUrl("./slider", cur))).toBe("/docs/slider")
		expect(formatUrl(resolveUrl("../about", cur))).toBe("/about")
		expect(formatUrl(resolveUrl("/home", cur))).toBe("/home")

		expect(isExternalHref("https://example.com")).toBe(true)
		expect(isExternalHref("mailto:test@example.com")).toBe(true)
		expect(isExternalHref("//cdn.example.com/app.js")).toBe(true)
		expect(isExternalHref("/docs")).toBe(false)
		expect(isExternalHref("?id=10")).toBe(false)
		expect(isExternalHref("#sec")).toBe(false)
	})

	it("manages navigation stack in createMemoryHistory()", () => {
		const history = createMemoryHistory(["/", "/docs", "/about"], 1)
		expect(history.read().pathname).toBe("/docs")

		const events: string[] = []
		const stop = history.listen((loc, action) => {
			events.push(`${action}:${formatUrl(loc)}`)
		})

		history.push(parseUrl("/contact?src=nav"))
		expect(formatUrl(history.read())).toBe("/contact?src=nav")
		expect(history.href(history.read())).toBe("/contact?src=nav")

		history.go(-1)
		expect(history.read().pathname).toBe("/docs")
		expect(events).toEqual(["pop:/docs"])

		// Pushing from middle truncates forward entries ("/contact?src=nav")
		history.push(parseUrl("/pricing"))
		history.go(5)
		expect(history.read().pathname).toBe("/pricing")

		history.replace(parseUrl("/plans"))
		expect(history.read().pathname).toBe("/plans")

		stop()
		history.go(-1)
		expect(events).toEqual(["pop:/docs"])
	})

	it("handles base paths and popstate in createBrowserHistory()", () => {
		const env = _createStubWindowEnv("https://example.com/app/docs/button?tab=api#top")
		cleanups.push(env.restore)

		const history = createBrowserHistory("/app/")
		const initial = history.read()
		expect(initial.pathname).toBe("/docs/button")
		expect(initial.search).toBe("?tab=api")
		expect(initial.hash).toBe("#top")

		expect(history.href(parseUrl("/"))).toBe("/app")
		expect(history.href(parseUrl("/users/1?edit=1"))).toBe("/app/users/1?edit=1")

		history.push(parseUrl("/users/42", { k: 1 }))
		expect(env.stubLocation.pathname).toBe("/app/users/42")
		expect(env.historyCalls[0]).toMatchObject({ type: "push", url: "/app/users/42", data: { k: 1 } })

		history.replace(parseUrl("/"))
		expect(env.stubLocation.pathname).toBe("/app")

		const pops: BrLocation[] = []
		const stop = history.listen((loc) => pops.push(loc))
		env.stubLocation.pathname = "/app/about"
		env.stubLocation.search = "?x=1"
		env.stubLocation.hash = ""
		env.win.dispatchEvent({ type: "popstate" })
		expect(pops.length).toBe(1)
		expect(formatUrl(pops[0]!)).toBe("/about?x=1")

		stop()
		env.win.dispatchEvent({ type: "popstate" })
		expect(pops.length).toBe(1)
	})

	it("handles hash formatting, #/docs#sec, and hashchange+popstate dedupe in createHashHistory()", () => {
		const env = _createStubWindowEnv("https://example.com/#/docs?tab=api#props")
		cleanups.push(env.restore)

		const history = createHashHistory()
		const initial = history.read()
		expect(initial.pathname).toBe("/docs")
		expect(initial.search).toBe("?tab=api")
		expect(initial.hash).toBe("#props")
		expect(history.href(parseUrl("/home?id=10#top"))).toBe("#/home?id=10#top")

		const events: string[] = []
		const stop = history.listen((loc, action) => {
			events.push(`${action}:${formatUrl(loc)}`)
		})

		// Both hashchange and popstate for same URL fire only once
		env.stubLocation.hash = "#/about#team"
		env.win.dispatchEvent({ type: "hashchange" })
		env.win.dispatchEvent({ type: "popstate" })
		expect(events).toEqual(["pop:/about#team"])

		// Subsequent push allows navigating back to "#/about#team" later
		history.push(parseUrl("/contact"))
		expect(env.stubLocation.hash).toBe("#/contact")

		env.stubLocation.hash = "#/about#team"
		env.win.dispatchEvent({ type: "hashchange" })
		expect(events).toEqual(["pop:/about#team", "pop:/about#team"])

		stop()
	})
})

describe("Query expression, path pattern, and condition matchers", () => {
	it("evaluates boolean query expressions with precedence, quotes, presence, and none", () => {
		expect(matchQueryExpression("", new URLSearchParams())).toBe(true)
		expect(matchQueryExpression("none", new URLSearchParams())).toBe(true)
		expect(matchQueryExpression("none", new URLSearchParams("a=1"))).toBe(false)
		expect(matchQueryExpression("modal", new URLSearchParams("modal"))).toBe(true)
		expect(matchQueryExpression("!modal", new URLSearchParams("a=1"))).toBe(true)
		expect(matchQueryExpression("id=10", new URLSearchParams("id=10"))).toBe(true)
		expect(matchQueryExpression("tag=b", new URLSearchParams("tag=a&tag=b"))).toBe(true)
		expect(matchQueryExpression("expr=a=b", new URLSearchParams("expr=a%3Db"))).toBe(true)
		expect(
			matchQueryExpression('msg="hello world" & !debug', new URLSearchParams("msg=hello+world"))
		).toBe(true)
		expect(
			matchQueryExpression('"msg=hello world"', new URLSearchParams("msg=hello+world"))
		).toBe(true)

		const expr = compileQueryExpression("(page=home | page=about) & !id=90 | none")
		expect(expr(new URLSearchParams())).toBe(true)
		expect(expr(new URLSearchParams("page=home&id=1"))).toBe(true)
		expect(expr(new URLSearchParams("page=about&id=90"))).toBe(false)
		expect(expr(new URLSearchParams("page=contact"))).toBe(false)

		// Malformed parens / stray tokens do not hang or crash
		expect(matchQueryExpression("((a=1", new URLSearchParams("a=1"))).toBe(true)
		expect(matchQueryExpression(")", new URLSearchParams())).toBe(false)
	})

	it("compiles path patterns with params, optional params, wildcards, validators, and scoring", () => {
		const exactHome = compilePathPattern("/home")
		expect(exactHome.match("/home")?.params).toEqual({})
		expect(exactHome.match("/home/sub")).toBeNull()

		const userId = compilePathPattern("/users/:id", undefined, { id: /^\d+$/ })
		expect(userId.match("/users/42")?.params).toEqual({ id: "42" })
		expect(userId.match("/users/abc")).toBeNull()
		expect(userId.match("/users/%ZZ")).toBeNull()

		const decodedParam = compilePathPattern("/files/:name")
		expect(decodedParam.match("/files/my%20file.txt")?.params).toEqual({ name: "my file.txt" })

		const optParam = compilePathPattern("/docs/:section?")
		expect(optParam.match("/docs")?.params).toEqual({})
		expect(optParam.match("/docs/button")?.params).toEqual({ section: "button" })

		const prefix = compilePathPattern("/docs/*")
		expect(prefix.match("/docs")?.params).toEqual({ "*": "" })
		expect(prefix.match("/docs/button/api")?.params).toEqual({ "*": "button/api" })

		const catchAll = compilePathPattern("*")
		expect(catchAll.isCatchAll).toBe(true)
		expect(catchAll.match("/anything/here")?.params).toEqual({ "*": "anything/here" })

		// Specificity ranking: static > :param > prefix > *
		const sStatic = compilePathPattern("/users/new").match("/users/new")!.score
		const sParam = compilePathPattern("/users/:id").match("/users/new")!.score
		const sPrefix = compilePathPattern("/users/*").match("/users/new")!.score
		const sCatchAll = compilePathPattern("*").match("/users/new")!.score
		expect(sStatic).toBeGreaterThan(sParam)
		expect(sParam).toBeGreaterThan(sPrefix)
		expect(sPrefix).toBeGreaterThan(sCatchAll)
	})

	it("compiles shorthand and structured conditions and ranks specificity accurately", () => {
		expect(compileCondition("").match(parseUrl("/"))).toBeNull()
		expect(compileCondition({}).match(parseUrl("/"))).toBeNull()

		const combined = compileCondition("/home?id=10#abc")
		const homeOnly = compileCondition("/home")
		const matchedBoth = parseUrl("/home?id=10#abc")

		const combinedMatch = combined.match(matchedBoth)
		const homeMatch = homeOnly.match(matchedBoth)
		expect(combinedMatch).not.toBeNull()
		expect(homeMatch).not.toBeNull()
		expect(combinedMatch!.score).toBeGreaterThan(homeMatch!.score)
		expect(combined.match(parseUrl("/home?id=10"))).toBeNull()

		const whenState = new State(false)
		const structured = compileCondition({
			path: ["/a", "/b"],
			query: { tab: "api", count: /^\d+$/, draft: false },
			hash: ["sec1", "#sec2"],
			media: "(min-width: 600px)",
			when: whenState,
		})
		expect(structured.match(parseUrl("/b?tab=api&count=5#sec2"), true)).toBeNull()

		whenState.set(true)
		expect(structured.match(parseUrl("/b?tab=api&count=5#sec2"), false)).toBeNull()
		expect(structured.match(parseUrl("/b?tab=api&count=5&draft=1#sec2"), true)).toBeNull()
		expect(structured.match(parseUrl("/b?tab=api&count=5#sec2"), true)).not.toBeNull()
	})
})

describe("createMediaQuery() and BrRouter", () => {
	const cleanups: (() => void)[] = []

	afterEach(() => {
		while (cleanups.length > 0) {
			cleanups.pop()!()
		}

		BrRouter.setDefault(undefined)
	})

	it("lazily attaches/detaches window.matchMedia listeners on subscribe/unsubscribe", () => {
		// Safe fallback when matchMedia is absent
		const fallback = createMediaQuery("(min-width: 800px)")
		expect(fallback.value).toBe(false)

		const env = _createStubWindowEnv("https://example.com/")
		cleanups.push(env.restore)

		let matches = false
		let activeListeners = 0
		const listeners = new Set<(ev: MediaQueryListEvent) => void>()

		env.win.matchMedia = (_query: string) => ({
			get matches() {
				return matches
			},
			addEventListener: (_type: string, fn: (ev: MediaQueryListEvent) => void) => {
				listeners.add(fn)
				activeListeners = listeners.size
			},
			removeEventListener: (_type: string, fn: (ev: MediaQueryListEvent) => void) => {
				listeners.delete(fn)
				activeListeners = listeners.size
			},
		})

		const mq = createMediaQuery("(min-width: 48rem)")
		expect(activeListeners).toBe(0)
		expect(mq.value).toBe(false)

		// Unsubscribed .value refreshes on demand
		matches = true
		expect(mq.value).toBe(true)
		expect(activeListeners).toBe(0)

		const seen: boolean[] = []
		const stopA = mq.subscribe(v => seen.push(v), true)
		// Duplicate subscription of the same callback must not double-count
		const stopB = mq.subscribe(() => {})
		expect(activeListeners).toBe(1)
		expect(seen).toEqual([true])

		matches = false
		for (const fn of [...listeners]) {
			fn({ matches: false } as MediaQueryListEvent)
		}
		expect(seen).toEqual([true, false])

		stopA()
		expect(activeListeners).toBe(1)
		stopB()
		expect(activeListeners).toBe(0)
	})

	it("batches location states, runs guards/redirects, updates searchParams, and tracks isActive()", () => {
		const env = _createStubWindowEnv("https://example.com/")
		cleanups.push(env.restore)
		let scrollCalls = 0
		env.win.scrollTo = () => {
			scrollCalls++
		}

		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/home"] })
		cleanups.push(() => router.destroy())

		const mergedSnapshot: string[] = []
		const combined = State.computed(() => (
			`${router.pathname.value}|${router.searchParams.value.get("id") ?? ""}|${router.hash.value}`
		))
		const stopMerged = combined.subscribe(v => mergedSnapshot.push(v), true)
		cleanups.push(stopMerged)

		const locationSnapshots: string[] = []
		const stopEffect = State.effect(() => {
			locationSnapshots.push(formatUrl(router.location.value))
		})
		cleanups.push(stopEffect)

		expect(mergedSnapshot).toEqual(["/home||"])
		expect(locationSnapshots).toEqual(["/home"])

		// Navigate updates all 4 states inside State.batch() without torn intermediate states
		expect(router.navigate("?id=10#abc")).toBe(true)
		expect(mergedSnapshot).toEqual(["/home||", "/home|10|#abc"])
		expect(locationSnapshots).toEqual(["/home", "/home?id=10#abc"])
		expect(scrollCalls).toBe(1)

		// Duplicate same-URL navigation is a no-op unless force: true
		expect(router.navigate("/home?id=10#abc")).toBe(false)
		expect(router.navigate("/home?id=10#abc", { force: true })).toBe(true)

		// setSearchParams merges or replaces
		router.setSearchParams({ page: "2", id: null })
		expect(formatUrl(router.location.value)).toBe("/home?page=2#abc")
		router.setSearchParams(new URLSearchParams("tag=a&tag=b"), { merge: false, replace: true })
		expect(formatUrl(router.location.value)).toBe("/home?tag=a&tag=b#abc")

		// Guards: false cancels, string redirects with replace: true, loops abort safely
		const unsubGuard = router.beforeNavigate((to) => {
			if (to.pathname === "/blocked") {
				return false
			}

			if (to.pathname === "/old") {
				return "/new"
			}

			if (to.pathname === "/loop-a") {
				return "/loop-b"
			}

			if (to.pathname === "/loop-b") {
				return "/loop-a"
			}
		})

		expect(router.navigate("/blocked")).toBe(false)
		expect(router.pathname.value).toBe("/home")

		expect(router.navigate("/old")).toBe(true)
		expect(router.pathname.value).toBe("/new")

		expect(router.navigate("/loop-a")).toBe(false)
		expect(router.pathname.value).toBe("/new")
		unsubGuard()

		// Back and forward
		router.back()
		expect(router.pathname.value).toBe("/home")
		router.forward()
		expect(router.pathname.value).toBe("/new")

		// isActive with exact vs prefix
		const docsExact = router.isActive("/docs")
		const docsPrefix = router.isActive("/docs", { exact: false })
		expect(docsExact.value).toBe(false)
		expect(docsPrefix.value).toBe(false)

		router.navigate("/docs/button")
		expect(docsExact.value).toBe(false)
		expect(docsPrefix.value).toBe(true)
		expect(router.resolve("../about")).toBe("/about")
	})
})
