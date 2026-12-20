import { describe, expect, it } from "vitest"
import type { BrElementAttributes, BrElementClassName } from "../components/element/element"
import type { OptionalStateData } from "../utils/state"
import type { MockElement } from "./_mock-dom"
import "./_mock-dom"
import { AddCircle } from "../enums/icons.enum"
import { BrButton } from "../components/button/button"
import { BrElement } from "../components/element/element"
import { BrFragment } from "../components/fragment/fragment"
import { BrHeading } from "../components/heading/heading"
import { BrIcon } from "../components/icon/icon"
import { BrIf } from "../components/if/if"
import { BrLink } from "../components/link/link"
import { BrLinkButton } from "../components/link-button/link-button"
import { BrPopover } from "../components/popover/popover"
import { State } from "../utils/state"
import type { ComponentChildValue, ComponentChildren } from "../components/_utils"

describe("BrElement", () => {
	it("generates unique base-32 element IDs via BrElement.createId()", () => {
		const ids = Array.from({ length: 33 }, () => BrElement.createId())
		expect(ids[0]).toBe("ID1")
		expect(ids[8]).toBe("ID9")
		expect(ids[9]).toBe("IDa")
		expect(ids[30]).toBe("IDv")
		expect(ids[31]).toBe("ID10")
		expect(ids[32]).toBe("ID11")
		expect(new Set(ids).size).toBe(ids.length)

		// Works when invoked on subclasses or detached from the class
		const subId = BrButton.createId()
		expect(subId).toBe("ID12")
		const createId = BrElement.createId
		const detachedId = createId()
		expect(detachedId).toBe("ID13")

		const el = new BrElement("div", { id: BrElement.createId() })
		expect((el.element() as unknown as MockElement).getAttribute("id")).toBe("ID14")
		el.remove()
	})

	it("creates the element lazily with tag, caches it, and returns [element()] from nodes()", () => {
		const el = new BrElement("section")
		expect(el.tag).toBe("section")

		const dom1 = el.element() as unknown as MockElement
		const dom2 = el.element() as unknown as MockElement
		expect(dom1.tagName).toBe("SECTION")
		expect(dom1).toBe(dom2)
		expect(el.nodes()).toEqual([dom1])

		const custom = new BrElement("my-card")
		expect(custom.tag).toBe("my-card")
		expect((custom.element() as unknown as MockElement).tagName).toBe("MY-CARD")
	})

	it("applies static and reactive id and unsubscribes on remove()", () => {
		const id = new State<string | undefined>("panel-1")
		const el = new BrElement("div", { id })
		const dom = el.element() as unknown as MockElement

		expect(dom.getAttribute("id")).toBe("panel-1")

		id.set("panel-2")
		expect(dom.getAttribute("id")).toBe("panel-2")

		id.set("")
		expect(dom.getAttribute("id")).toBeNull()

		id.set("panel-3")
		expect(dom.getAttribute("id")).toBe("panel-3")

		id.set(undefined)
		expect(dom.getAttribute("id")).toBeNull()

		id.set("panel-4")
		el.remove()
		id.set("panel-5")
		expect(dom.getAttribute("id")).toBe("panel-4")
	})

	it("applies and diffs static/reactive className while preserving manual classList classes", () => {
		const className = new State<BrElementClassName | undefined>([
			"card primary",
			false,
			undefined,
			null,
			"active",
		])
		const el = new BrElement("div", {
			className,
			onCreate: (ref) => {
				ref.classList.add("manual")
			},
		})
		const dom = el.element() as unknown as MockElement

		expect(dom.classList.contains("card")).toBe(true)
		expect(dom.classList.contains("primary")).toBe(true)
		expect(dom.classList.contains("active")).toBe(true)
		expect(dom.classList.contains("manual")).toBe(true)

		className.set("card secondary")
		expect(dom.classList.contains("card")).toBe(true)
		expect(dom.classList.contains("secondary")).toBe(true)
		expect(dom.classList.contains("primary")).toBe(false)
		expect(dom.classList.contains("active")).toBe(false)
		expect(dom.classList.contains("manual")).toBe(true)

		className.set(undefined)
		expect(dom.classList.contains("card")).toBe(false)
		expect(dom.classList.contains("secondary")).toBe(false)
		expect(dom.classList.contains("manual")).toBe(true)

		className.set("readded")
		expect(dom.classList.contains("readded")).toBe(true)

		el.remove()
		className.set("after-remove")
		expect(dom.classList.contains("after-remove")).toBe(false)
	})

	it("supports static, per-key State, and outer State attributes with id precedence", () => {
		const id = new State<string | undefined>("explicit-id")
		const attrId = new State<string | undefined>("attr-id")
		const busy = new State<boolean | undefined>(true)
		const count = new State<number | undefined>(0)
		const outerAttrs = new State<BrElementAttributes | undefined>({
			id: attrId,
			"data-empty": "",
			"data-count": count,
			"aria-busy": busy,
			"data-off": false,
			"data-unset": undefined,
		})

		const el = new BrElement("div", {
			id,
			attributes: outerAttrs,
		})
		const dom = el.element() as unknown as MockElement

		expect(dom.getAttribute("id")).toBe("explicit-id")
		expect(dom.getAttribute("data-empty")).toBe("")
		expect(dom.getAttribute("data-count")).toBe("0")
		expect(dom.getAttribute("aria-busy")).toBe("")
		expect(dom.getAttribute("data-off")).toBeNull()
		expect(dom.getAttribute("data-unset")).toBeNull()

		attrId.set("override-attempt")
		expect(dom.getAttribute("id")).toBe("explicit-id")

		busy.set(false)
		expect(dom.getAttribute("aria-busy")).toBeNull()
		count.set(42)
		expect(dom.getAttribute("data-count")).toBe("42")

		// Replace outer attribute map: removes stale managed attrs and unsubscribes stale keys
		outerAttrs.set({
			"data-mode": "compact",
		})
		expect(dom.getAttribute("data-empty")).toBeNull()
		expect(dom.getAttribute("data-count")).toBeNull()
		expect(dom.getAttribute("data-mode")).toBe("compact")
		expect(dom.getAttribute("id")).toBe("explicit-id")

		count.set(99)
		expect(dom.getAttribute("data-count")).toBeNull()

		outerAttrs.set(undefined)
		expect(dom.getAttribute("data-mode")).toBeNull()

		outerAttrs.set({ "data-restored": true })
		expect(dom.getAttribute("data-restored")).toBe("")

		el.remove()
		outerAttrs.set({ "data-after": "yes" })
		expect(dom.getAttribute("data-after")).toBeNull()
	})

	it("mounts static, reactive array, State slot, and multi-node children, and removes displaced ones", () => {
		let childRemoves = 0
		const first = new BrElement("span", {
			onRemove: () => {
				childRemoves++
			},
		}, ["One"])
		const slot = new State<ComponentChildValue>("Slot A")
		const showExtra = new State(false)
		const list = new State<ComponentChildren | undefined>([
			first,
			slot,
			new BrFragment({}, ["Frag"]),
			new BrIf(showExtra, {}, ["Extra"]),
		])

		const el = new BrElement("div", {}, list)
		const dom = el.element() as unknown as MockElement
		expect(dom.textContent).toBe("OneSlot AFrag")

		slot.set("Slot B")
		expect(dom.textContent).toBe("OneSlot BFrag")

		showExtra.set(true)
		expect(dom.textContent).toBe("OneSlot BFragExtra")

		list.set(undefined)
		expect(dom.textContent).toBe("")
		expect(childRemoves).toBe(1)

		list.set(["Fresh"])
		expect(dom.textContent).toBe("Fresh")

		el.remove()
	})

	it("preserves DOM content written in onCreate when children is omitted", () => {
		const el = new BrElement("div", {
			onCreate: (ref) => {
				ref.textContent = "Written in onCreate"
			},
		})
		const dom = el.element() as unknown as MockElement
		expect(dom.textContent).toBe("Written in onCreate")
	})

	it("applies static and reactive inline styles and cleans up on remove()", () => {
		const color = new State<string | undefined>("red")
		const styleObj = new State<Record<string, OptionalStateData<string>> | undefined>({
			color,
			"font-size": "12px",
		})

		const comp = new BrElement("div", {
			style: styleObj,
		})
		const el = comp.element() as unknown as MockElement

		expect(el.style.getPropertyValue("color")).toBe("red")
		expect(el.style.getPropertyValue("font-size")).toBe("12px")

		color.set("blue")
		expect(el.style.getPropertyValue("color")).toBe("blue")

		color.set(undefined)
		expect(el.style.getPropertyValue("color")).toBe("")

		styleObj.set({ padding: "8px" })
		expect(el.style.getPropertyValue("font-size")).toBe("")
		expect(el.style.getPropertyValue("padding")).toBe("8px")

		// Old property State should be unsubscribed after outer style replacement
		color.set("green")
		expect(el.style.getPropertyValue("color")).toBe("")

		styleObj.set(undefined)
		expect(el.style.getPropertyValue("padding")).toBe("")

		styleObj.set({ margin: "4px" })
		expect(el.style.getPropertyValue("margin")).toBe("4px")

		comp.remove()
		expect(el.style.getPropertyValue("margin")).toBe("")

		styleObj.set({ margin: "10px" })
		expect(el.style.getPropertyValue("margin")).toBe("")
	})

	it("binds and cleans up events listeners", () => {
		let clicks = 0
		const comp = new BrElement("button", {
			events: {
				click: () => {
					clicks++
				},
			},
		})

		const el = comp.element() as unknown as MockElement
		const listeners = el.eventListeners.get("click")
		expect(listeners?.size).toBe(1)

		for (const listener of listeners ?? []) {
			listener({ type: "click" } as unknown as Event)
		}
		expect(clicks).toBe(1)

		comp.remove()
		expect(listeners?.size).toBe(0)
	})

	it("supports SVG tags, explicit XML namespaces, and BrIcon extending BrElement", () => {
		const calls: Array<{ ns: string; tag: string }> = []
		const origCreateElementNS = document.createElementNS
		document.createElementNS = ((ns: string, tag: string) => {
			calls.push({ ns, tag })
			return origCreateElementNS.call(document, ns, tag)
		}) as typeof document.createElementNS

		try {
			const svg = new BrElement("svg", {
				attributes: { viewBox: "0 0 24 24" },
				style: { width: "1.5rem" },
			})
			const svgEl = svg.element() as unknown as MockElement
			expect(svgEl.tagName).toBe("SVG")
			expect(svgEl.getAttribute("viewBox")).toBe("0 0 24 24")
			expect(svgEl.style.getPropertyValue("width")).toBe("1.5rem")

			const customNs = new BrElement("a", {
				namespace: "http://www.w3.org/2000/svg",
				attributes: { href: "#target" },
			})
			customNs.element()

			const icon = new BrIcon(AddCircle, {
				id: "add-icon",
				className: "custom-icon",
				style: { color: "red" },
			})
			expect(icon).toBeInstanceOf(BrElement)
			const iconEl = icon.element() as unknown as MockElement
			expect(iconEl.tagName).toBe("SVG")
			expect(iconEl.getAttribute("id")).toBe("add-icon")
			expect(iconEl.classList.contains("br:icon")).toBe(true)
			expect(iconEl.classList.contains("custom-icon")).toBe(true)
			expect(iconEl.style.getPropertyValue("color")).toBe("red")

			expect(calls).toEqual([
				{ ns: "http://www.w3.org/2000/svg", tag: "svg" },
				{ ns: "http://www.w3.org/2000/svg", tag: "a" },
				{ ns: "http://www.w3.org/2000/svg", tag: "svg" },
				{ ns: "http://www.w3.org/2000/svg", tag: "path" },
			])

			svg.remove()
			customNs.remove()
			icon.remove()
		}
		finally {
			document.createElementNS = origCreateElementNS
		}
	})

	it("supports style, events, ref, effect, onCreate, onRemove, and reopen lifecycle", () => {
		const accent = new State("blue")
		const label = new State("Initial")
		let clicks = 0
		let creates = 0
		let removes = 0
		let currentRef: HTMLButtonElement | undefined
		let classAtRef = false

		const el = new BrElement("button", {
			className: "btn",
			attributes: { type: "button" },
			style: {
				color: accent,
			},
			events: {
				click: () => {
					clicks++
				},
			},
			ref: (node) => {
				currentRef = node
				if (node) {
					classAtRef = node.classList.contains("btn")
				}
			},
			effect: (ref) => {
				ref.setAttribute("data-label", label.value)
			},
			onCreate: () => {
				creates++
			},
			onRemove: () => {
				removes++
			},
		}, [label])

		expect(currentRef).toBeUndefined()
		const dom1 = el.element() as unknown as MockElement
		expect(creates).toBe(1)
		expect(currentRef).toBe(dom1 as unknown as HTMLButtonElement)
		expect(classAtRef).toBe(true)
		expect(dom1.getAttribute("type")).toBe("button")
		expect(dom1.getAttribute("data-label")).toBe("Initial")
		expect(dom1.style.getPropertyValue("color")).toBe("blue")
		expect(dom1.textContent).toBe("Initial")

		dom1.dispatchEvent({ type: "click" })
		expect(clicks).toBe(1)

		accent.set("green")
		label.set("Updated")
		expect(dom1.style.getPropertyValue("color")).toBe("green")
		expect(dom1.getAttribute("data-label")).toBe("Updated")
		expect(dom1.textContent).toBe("Updated")

		el.remove()
		expect(removes).toBe(1)
		expect(currentRef).toBeUndefined()
		expect(dom1.removed).toBe(true)

		// Reopening creates a fresh DOM element with all bindings and children restored
		label.set("Reopened")
		const dom2 = el.element() as unknown as MockElement
		expect(dom2).not.toBe(dom1)
		expect(creates).toBe(2)
		expect(currentRef).toBe(dom2 as unknown as HTMLButtonElement)
		expect(dom2.classList.contains("btn")).toBe(true)
		expect(dom2.getAttribute("type")).toBe("button")
		expect(dom2.getAttribute("data-label")).toBe("Reopened")
		expect(dom2.style.getPropertyValue("color")).toBe("green")
		expect(dom2.textContent).toBe("Reopened")

		dom2.dispatchEvent({ type: "click" })
		expect(clicks).toBe(2)

		el.remove()
		expect(currentRef).toBeUndefined()
	})

	it("propagates scoped defaults through BrElement to static and reactive children", () => {
		const size = new State<(typeof BrButton.Size)[keyof typeof BrButton.Size]>(
			BrButton.Size.Small
		)
		const children = new State<ComponentChildren>([
			new BrButton({}, ["First"]),
		])

		const tree = new BrButton.Default({
			size,
			variant: [BrButton.Variant.Tonal],
		}, {}, [
			new BrElement("div", { className: "toolbar" }, children),
		])

		const nodes = tree.nodes()
		const toolbar = nodes[1] as unknown as MockElement
		const btn1 = toolbar.children[0] as unknown as MockElement
		expect(btn1.getAttribute("br:size")).toBe("small")
		expect(btn1.getAttribute("br:variant")).toBe("tonal")

		children.set([new BrButton({}, ["Second"])])
		const btn2 = toolbar.children[0] as unknown as MockElement
		expect(btn2.getAttribute("br:size")).toBe("small")
		expect(btn2.getAttribute("br:variant")).toBe("tonal")

		size.set(BrButton.Size.Large)
		expect(btn2.getAttribute("br:size")).toBe("large")

		tree.remove()
	})

	it("resolves lazy tag factories on creation and reopen", () => {
		let currentTag: "article" | "aside" = "article"
		const el = new BrElement(() => currentTag, {}, ["Lazy"])
		expect(el.tag).toBe("article")

		const dom1 = el.element() as unknown as MockElement
		expect(dom1.tagName).toBe("ARTICLE")
		expect(el.tag).toBe("article")

		// Resolved tag stays cached while mounted even if external source changes
		currentTag = "aside"
		expect(el.tag).toBe("article")

		el.remove()
		expect(el.tag).toBe("aside")

		const dom2 = el.element() as unknown as MockElement
		expect(dom2.tagName).toBe("ASIDE")
		expect(dom2.textContent).toBe("Lazy")

		el.remove()
	})

	it("supports BrElement id, className, and attributes across BrButton, BrLink, BrLinkButton, BrHeading, and BrPopover", () => {
		const btnClass = new State<BrElementClassName | undefined>("primary-action")
		const btnAttr = new State<string | undefined>("save")
		const linkId = new State<string | undefined>("docs-link")
		const popBusy = new State<boolean | undefined>(true)

		const btn = new BrButton({
			id: "save-btn",
			className: btnClass,
			attributes: { "data-action": btnAttr },
			variant: [BrButton.Variant.Filled],
		}, ["Save"])

		const link = new BrLink({
			id: linkId,
			href: "/docs",
			className: ["nav-link", "is-active"],
			attributes: { "data-nav": "top" },
		}, ["Docs"])

		const linkBtn = new BrLinkButton({
			id: "cta-link",
			href: "/start",
			className: "hero-cta",
			attributes: { "data-cta": "hero" },
		}, ["Start"])

		const heading = new BrHeading({
			level: BrHeading.Level.H2,
			id: "section-title",
			className: "title-lg",
			attributes: { "data-level": 2 },
		}, ["Section"])

		const paragraph = new BrElement('p', {
			id: "lead-copy",
			className: "muted",
			attributes: { "data-copy": "lead" },
		}, ["Body"])

		const popover = new BrPopover({
			id: "help-popover",
			className: "floating-card",
			attributes: { "aria-busy": popBusy },
		}, ["Help"])

		for (const comp of [btn, link, linkBtn, heading, paragraph]) {
			expect(comp).toBeInstanceOf(BrElement)
		}

		const btnEl = btn.element() as unknown as MockElement
		expect(btnEl.classList.contains("br:button")).toBe(true)
		expect(btnEl.classList.contains("primary-action")).toBe(true)
		expect(btnEl.getAttribute("id")).toBe("save-btn")
		expect(btnEl.getAttribute("data-action")).toBe("save")
		expect(btnEl.getAttribute("br:variant")).toBe("filled")

		btnClass.set("secondary-action")
		btnAttr.set("apply")
		expect(btnEl.classList.contains("br:button")).toBe(true)
		expect(btnEl.classList.contains("primary-action")).toBe(false)
		expect(btnEl.classList.contains("secondary-action")).toBe(true)
		expect(btnEl.getAttribute("data-action")).toBe("apply")

		const linkEl = link.element() as unknown as MockElement
		expect(linkEl.classList.contains("br:link")).toBe(true)
		expect(linkEl.classList.contains("nav-link")).toBe(true)
		expect(linkEl.classList.contains("is-active")).toBe(true)
		expect(linkEl.getAttribute("id")).toBe("docs-link")
		expect(linkEl.getAttribute("data-nav")).toBe("top")
		linkId.set("updated-docs-link")
		expect(linkEl.getAttribute("id")).toBe("updated-docs-link")

		const linkBtnEl = linkBtn.element() as unknown as MockElement
		expect(linkBtnEl.classList.contains("br:button")).toBe(true)
		expect(linkBtnEl.classList.contains("hero-cta")).toBe(true)
		expect(linkBtnEl.getAttribute("id")).toBe("cta-link")
		expect(linkBtnEl.getAttribute("data-cta")).toBe("hero")

		const headingEl = heading.element() as unknown as MockElement
		expect(heading.tag).toBe("h2")
		expect(headingEl.tagName).toBe("H2")
		expect(headingEl.classList.contains("br:heading")).toBe(true)
		expect(headingEl.classList.contains("title-lg")).toBe(true)
		expect(headingEl.getAttribute("id")).toBe("section-title")
		expect(headingEl.getAttribute("data-level")).toBe("2")

		const pEl = paragraph.element() as unknown as MockElement
		expect(pEl.tagName).toBe("P")
		expect(pEl.classList.contains("muted")).toBe(true)
		expect(pEl.getAttribute("id")).toBe("lead-copy")
		expect(pEl.getAttribute("data-copy")).toBe("lead")

		document.body.append(...(popover.nodes() as unknown as Node[]))
		void popover.open()
		const popEl = popover.popoverElement as unknown as MockElement
		expect(popEl.classList.contains("br:popover")).toBe(true)
		expect(popEl.classList.contains("floating-card")).toBe(true)
		expect(popEl.getAttribute("id")).toBe("help-popover")
		expect(popEl.getAttribute("aria-busy")).toBe("")
		popBusy.set(false)
		expect(popEl.getAttribute("aria-busy")).toBeNull()

		for (const comp of [btn, link, linkBtn, heading, paragraph, popover]) {
			comp.remove()
		}

		// Subclass reactive class/attribute/id subscriptions are cleaned up on remove()
		btnClass.set("after-remove")
		btnAttr.set("after-remove")
		linkId.set("after-remove")
		popBusy.set(true)
		expect(btnEl.classList.contains("after-remove")).toBe(false)
		expect(btnEl.getAttribute("data-action")).toBe("apply")
		expect(linkEl.getAttribute("id")).toBe("updated-docs-link")
		expect(popEl.getAttribute("aria-busy")).toBeNull()
	})

	it("exposes reactive Proxy-backed .style and .attributes State maps preserving State identity", () => {
		const width = new State<string>("10px")
		const dataId = new State<string | undefined>("item-1")
		const widthEvents: (string | undefined)[] = []
		width.subscribe(v => widthEvents.push(v))

		const elComp = new BrElement("p", {
			style: { width, color: "blue" },
			attributes: { "data-id": dataId, "data-kind": "note" },
		}, ["Hello"])

		// Exact State identity for State-backed options
		expect(elComp.style.width).toBe(width)
		expect(elComp.attributes["data-id"]).toBe(dataId)

		// Static options upgrade cleanly; unset entries start as undefined
		expect(elComp.style.color!.value).toBe("blue")
		expect(elComp.style.height!.value).toBeUndefined()
		expect(elComp.attributes["data-kind"]!.value).toBe("note")
		expect(elComp.attributes["aria-expanded"]!.value).toBeUndefined()

		// CamelCase and kebab-case CSS keys share the same State
		expect(elComp.style.backgroundColor).toBe(elComp.style["background-color"])

		// Mutations before mount are applied on mount
		elComp.style.width!.set("20px")
		elComp.style.height!.set("10px")
		elComp.style.backgroundColor!.set("red")
		elComp.attributes["aria-expanded"]!.set("true")
		expect(width.value).toBe("20px")
		expect(elComp.style.height!.value).toBe("10px")

		const domEl = elComp.element() as unknown as MockElement
		document.body.append(domEl as unknown as Node)

		expect(domEl.style.getPropertyValue("width")).toBe("20px")
		expect(domEl.style.getPropertyValue("height")).toBe("10px")
		expect(domEl.style.getPropertyValue("background-color")).toBe("red")
		expect(domEl.style.getPropertyValue("color")).toBe("blue")
		expect(domEl.getAttribute("data-id")).toBe("item-1")
		expect(domEl.getAttribute("data-kind")).toBe("note")
		expect(domEl.getAttribute("aria-expanded")).toBe("true")

		// Reactive updates while mounted
		const heightEvents: (string | undefined)[] = []
		elComp.style.height!.subscribe(v => heightEvents.push(v))
		elComp.style.height!.set("30px")
		expect(domEl.style.getPropertyValue("height")).toBe("30px")
		expect(heightEvents).toEqual(["30px"])

		elComp.style.color!.set("green")
		expect(domEl.style.getPropertyValue("color")).toBe("green")

		elComp.attributes["data-flag"]!.set(true)
		expect(domEl.getAttribute("data-flag")).toBe("")
		elComp.attributes["data-flag"]!.set(false)
		expect(domEl.getAttribute("data-flag")).toBeNull()

		// Direct DOM mutation via elementIfConnected() does not fire State subscribers
		const prevWidthCount = widthEvents.length
		const connected = elComp.elementIfConnected() as unknown as MockElement
		expect(connected).toBe(domEl)
		connected.style.setProperty("width", "200px")
		expect(domEl.style.getPropertyValue("width")).toBe("200px")
		expect(widthEvents.length).toBe(prevWidthCount)

		// Unmount cleans up subscriptions and reopen restores imperative State values
		elComp.remove()
		elComp.style.height!.set("40px")
		expect(domEl.style.getPropertyValue("height")).toBe("")

		const domEl2 = elComp.element() as unknown as MockElement
		expect(domEl2.style.getPropertyValue("height")).toBe("40px")
		expect(domEl2.style.getPropertyValue("color")).toBe("green")
		expect(domEl2.getAttribute("aria-expanded")).toBe("true")

		elComp.remove()
	})

	it("supports null/undefined in StyleRecord and covariant ReadableState in OptionalStateData", () => {
		const flag = new State(true)
		const dynamicColor = State.computed(() => (flag.value ? "red" : null))
		const dynamicVar = State.computed(() => (flag.value ? "1rem" : undefined))
		const dynamicId = State.computed(() => (flag.value ? "el-a" : ""))

		const comp = new BrElement("div", {
			id: dynamicId,
			style: {
				color: dynamicColor,
				background: null,
				margin: undefined,
				"--my-gap": dynamicVar,
			},
		})
		const domEl = comp.element() as unknown as MockElement
		expect(domEl.getAttribute("id")).toBe("el-a")
		expect(domEl.style.getPropertyValue("color")).toBe("red")
		expect(domEl.style.getPropertyValue("background")).toBe("")
		expect(domEl.style.getPropertyValue("--my-gap")).toBe("1rem")

		flag.set(false)
		expect(domEl.getAttribute("id")).toBeNull()
		expect(domEl.style.getPropertyValue("color")).toBe("")
		expect(domEl.style.getPropertyValue("--my-gap")).toBe("")

		comp.remove()
	})
})
