import { describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component"
import { BrText } from "../components/text"
import { BrLink } from "../components/link"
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
		const link = new BrLink([new BrText("Visit")])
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
		const linkBool = new BrLink([new BrText("Docs")], {
			href: "/docs",
			target: BrLink.Target.Blank,
			rel: "noopener noreferrer",
			download: true,
		})
		const elBool = linkBool.element() as unknown as MockElement

		expect(elBool.getAttribute("href")).toBe("/docs")
		expect(elBool.getAttribute("target")).toBe("_blank")
		expect(elBool.getAttribute("rel")).toBe("noopener noreferrer")
		expect(elBool.getAttribute("download")).toBe("")

		const linkNamed = new BrLink([new BrText("File")], {
			href: "/report.pdf",
			download: "annual-report.pdf",
		})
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

		const link = new BrLink(children, { href, target, rel, download })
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

		const link = new BrLink([child], { href })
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
})
