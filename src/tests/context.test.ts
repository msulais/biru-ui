import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChildren } from "../components/_utils"
import type { MockComment, MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { State } from "../utils/state"
import { withoutDefaults } from "../components/component/component"
import { BrContext, createContext } from "../components/context/context"
import { BrElement } from "../components/element/element"
import { BrFor } from "../components/for/for"
import { BrFragment } from "../components/fragment/fragment"
import { BrIf } from "../components/if/if"
import { renderChildren } from "../components/_utils"

describe("Context Provider (BrContext & createContext)", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders Provider between Comment markers without wrapper DOM elements", () => {
		const ThemeCtx = createContext("light", "theme")
		const provider = new ThemeCtx.Provider("dark", {}, [
			new BrElement("span", {}, ["A"]),
			new BrElement("span", {}, ["B"]),
		])

		expect(provider instanceof BrContext).toBe(true)
		expect(provider instanceof BrFragment).toBe(true)

		const host = document.createElement("div")
		renderChildren(host, [provider])
		const mockHost = host as unknown as MockElement

		expect(mockHost.children.length).toBe(4)
		expect((mockHost.children[0] as MockComment).data).toBe("theme")
		expect((mockHost.children[3] as MockComment).data).toBe("/theme")
		expect((mockHost.children[1] as MockElement).tagName).toBe("SPAN")
		expect((mockHost.children[2] as MockElement).tagName).toBe("SPAN")

		provider.remove()
		expect(mockHost.children.length).toBe(0)
	})

	it("returns defaultValue and has() === false outside any Provider", () => {
		const WithDefault = createContext("fallback")
		const WithoutDefault = createContext<number>()

		expect(WithDefault.defaultValue).toBe("fallback")
		expect(WithDefault.current()).toBe("fallback")
		expect(WithDefault.has()).toBe(false)

		expect(WithoutDefault.defaultValue).toBeUndefined()
		expect(WithoutDefault.current()).toBeUndefined()
		expect(WithoutDefault.has()).toBe(false)
	})

	it("propagates context to onCreate, ref, and reactive effect hooks", () => {
		const CountCtx = createContext<State<number>>(new State(0))
		const count = new State(5)
		const seen: { onCreate?: number; ref?: number; effects: number[] } = { effects: [] }

		const child = new BrElement("div", {
			onCreate: () => {
				expect(CountCtx.has()).toBe(true)
				seen.onCreate = CountCtx.current().value
			},
			ref: (el) => {
				if (el) {
					seen.ref = CountCtx.current().value
				}
			},
			effect: (el) => {
				const value = CountCtx.current().value
				seen.effects.push(value)
				el.textContent = String(value)
			},
		})

		const provider = new CountCtx.Provider(count, {}, [child])
		const host = document.createElement("div")
		renderChildren(host, [provider])

		expect(seen.onCreate).toBe(5)
		expect(seen.ref).toBe(5)
		expect(seen.effects).toEqual([5])
		expect((child.element() as unknown as MockElement).textContent).toBe("5")

		count.set(12)
		expect(seen.effects).toEqual([5, 12])
		expect((child.element() as unknown as MockElement).textContent).toBe("12")

		provider.remove()
		count.set(99)
		expect(seen.effects).toEqual([5, 12])
	})

	it("supports nested shadowing, sibling isolation, and explicit falsy/undefined values", () => {
		const LabelCtx = createContext<string | undefined>("default")
		const results: Record<string, { value: string | undefined; has: boolean }> = {}

		const probe = (name: string) => new BrElement("span", {
			onCreate: () => {
				results[name] = {
					value: LabelCtx.current(),
					has: LabelCtx.has(),
				}
			},
		})

		const tree = new BrFragment({}, [
			probe("outside"),
			new LabelCtx.Provider("outer", {}, [
				probe("outer-before"),
				new LabelCtx.Provider("inner", {}, [
					probe("inner"),
				]),
				new LabelCtx.Provider(undefined, {}, [
					probe("explicit-undefined"),
				]),
				new LabelCtx.Provider("", {}, [
					probe("explicit-empty"),
				]),
				probe("outer-after"),
			]),
		])

		const host = document.createElement("div")
		renderChildren(host, [tree])

		expect(results["outside"]).toEqual({ value: "default", has: false })
		expect(results["outer-before"]).toEqual({ value: "outer", has: true })
		expect(results["inner"]).toEqual({ value: "inner", has: true })
		expect(results["explicit-undefined"]).toEqual({ value: undefined, has: true })
		expect(results["explicit-empty"]).toEqual({ value: "", has: true })
		expect(results["outer-after"]).toEqual({ value: "outer", has: true })

		tree.remove()
	})

	it("keeps multiple independent contexts isolated from each other", () => {
		const UserCtx = createContext("guest")
		const RoleCtx = createContext("viewer")
		let snapshot = ""

		const provider = new UserCtx.Provider("alice", {}, [
			new RoleCtx.Provider("admin", {}, [
				new BrElement("div", {
					onCreate: () => {
						snapshot = `${UserCtx.current()}:${RoleCtx.current()}`
					},
				}),
			]),
		])

		const host = document.createElement("div")
		renderChildren(host, [provider])
		expect(snapshot).toBe("alice:admin")

		provider.remove()
	})

	it("supports Context.Consumer with static and reactive children, and clean remount", () => {
		const UserCtx = createContext("guest")
		const extra = new State<ComponentChildren>([new BrElement("em", {}, ["first"])])

		const consumer = new UserCtx.Consumer({}, (user) =>
			State.computed(() => [
				new BrElement("strong", {}, [user]),
				...extra.value,
			])
		)

		const host = document.createElement("div")
		const providerA = new UserCtx.Provider("alice", {}, [consumer])
		renderChildren(host, [providerA])
		const mockHost = host as unknown as MockElement

		// Markers: providerA start, consumer start, <strong>, <em>, consumer end, providerA end
		expect((mockHost.children[1] as MockComment).data).toBe("br:context:consumer")
		expect(((mockHost.children[2] as MockElement).children[0] as MockTextNode).nodeValue).toBe("alice")
		expect(((mockHost.children[3] as MockElement).children[0] as MockTextNode).nodeValue).toBe("first")

		extra.set([new BrElement("em", {}, ["second"])])
		expect(((mockHost.children[3] as MockElement).children[0] as MockTextNode).nodeValue).toBe("second")

		providerA.remove()
		expect(mockHost.children.length).toBe(0)

		// Remount the same consumer under a different provider
		const providerB = new UserCtx.Provider("bob", {}, [consumer])
		renderChildren(host, [providerB])
		expect(((mockHost.children[2] as MockElement).children[0] as MockTextNode).nodeValue).toBe("bob")

		providerB.remove()
	})

	it("supports lazy child factory on Provider so child constructors can read context", () => {
		const PrefixCtx = createContext("none")
		const dynamic = new State<ComponentChildren>([new BrElement("p", {}, ["v1"])])
		let seenInFactory = ""

		const provider = new PrefixCtx.Provider("pro", {}, () => {
			seenInFactory = PrefixCtx.current()
			return State.computed(() => [
				new BrElement("span", {}, [seenInFactory]),
				...dynamic.value,
			])
		})

		// Not evaluated until mounted
		expect(seenInFactory).toBe("")

		const host = document.createElement("div")
		renderChildren(host, [provider])
		const mockHost = host as unknown as MockElement

		expect(seenInFactory).toBe("pro")
		expect(((mockHost.children[1] as MockElement).children[0] as MockTextNode).nodeValue).toBe("pro")
		expect(((mockHost.children[2] as MockElement).children[0] as MockTextNode).nodeValue).toBe("v1")

		dynamic.set([new BrElement("p", {}, ["v2"])])
		expect(((mockHost.children[2] as MockElement).children[0] as MockTextNode).nodeValue).toBe("v2")

		provider.remove()
		expect(mockHost.children.length).toBe(0)
	})

	it("preserves context through BrIf, BrFor, and reactive State child slots", () => {
		const EnvCtx = createContext("dev")
		const show = new State(false)
		const items = new State(["a", "b"])
		const slot = new State<BrElement<"span">>(new BrElement("span", {}, ["init"]))
		const seen: string[] = []

		const provider = new EnvCtx.Provider("prod", {}, [
			new BrIf(show, {}, () => [
				new BrElement("div", {
					onCreate: () => seen.push(`if:${EnvCtx.current()}`),
				}),
			]),
			new BrFor(items, {}, (item) =>
				new BrElement("li", {
					onCreate: () => seen.push(`for:${item.value}:${EnvCtx.current()}`),
				})
			),
			slot,
		])

		const host = document.createElement("div")
		renderChildren(host, [provider])

		expect(seen).toEqual(["for:a:prod", "for:b:prod"])

		show.set(true)
		items.set(["a", "b", "c"])
		slot.set(new BrElement("span", {
			onCreate: () => seen.push(`slot:${EnvCtx.current()}`),
		}))

		expect(seen).toEqual([
			"for:a:prod",
			"for:b:prod",
			"if:prod",
			"for:c:prod",
			"slot:prod",
		])

		provider.remove()
	})

	it("survives withoutDefaults() boundaries", () => {
		const AuthCtx = createContext("anon")
		let insideWithoutDefaults = ""

		const provider = new AuthCtx.Provider("token-123", {}, [
			new BrElement("div", {
				onCreate: () => {
					withoutDefaults(() => {
						insideWithoutDefaults = AuthCtx.current()
					})
				},
			}),
		])

		const host = document.createElement("div")
		renderChildren(host, [provider])
		expect(insideWithoutDefaults).toBe("token-123")

		provider.remove()
	})

	it("supports imperative Context.with(value, fn) and restores on throw", () => {
		const Ctx = createContext("base")
		expect(Ctx.current()).toBe("base")

		const out = Ctx.with("scoped", () => {
			expect(Ctx.has()).toBe(true)
			expect(Ctx.current()).toBe("scoped")
			return Ctx.with("nested", () => Ctx.current())
		})
		expect(out).toBe("nested")
		expect(Ctx.current()).toBe("base")
		expect(Ctx.has()).toBe(false)

		expect(() =>
			Ctx.with("boom", () => {
				expect(Ctx.current()).toBe("boom")
				throw new Error("test error")
			})
		).toThrow("test error")

		expect(Ctx.current()).toBe("base")
		expect(Ctx.has()).toBe(false)
	})
})
