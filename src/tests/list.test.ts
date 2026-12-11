import { beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import {
	BrList,
	BrListDivider,
	BrListItem,
	type BrListSize,
	type BrListVariant,
} from "../components/list/list"
import { BrIcon } from "../components/icon/icon"
import { Folder } from "../enums/icons.enum"
import { css as listCss } from "../components/list/list.css"
import { State } from "../utils/state"

describe("BrList", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, Variant, and Size constants", () => {
		expect(BrList.Classes.List).toBe("br:list")
		expect(BrList.Classes.Item).toBe("br:list-item")
		expect(BrList.Classes.Divider).toBe("br:list-divider")
		expect(BrList.Attributes.Variant).toBe("br:variant")
		expect(BrList.Attributes.Size).toBe("br:size")
		expect(BrList.Attributes.Dividers).toBe("br:dividers")
		expect(BrList.Attributes.Interactive).toBe("br:interactive")
		expect(BrList.Variant.Transparent).toBe("transparent")
		expect(BrList.Variant.Outlined).toBe("outlined")
		expect(BrList.Variant.Elevated).toBe("elevated")
		expect(BrList.Size.Small).toBe("small")
		expect(BrList.Size.Medium).toBe("medium")
		expect(listCss).toContain(".br\\:list")
		expect(listCss).toContain("rgba(var(--br-config-color-on-surface), 0.2)")
	})

	it("renders <ul> with default variant/size and non-interactive <li> items", () => {
		const list = new BrList({}, [
			new BrListItem({
				leading : new BrIcon(Folder),
				subtitle: "12 files",
				trailing: "Today",
			}, ["Documents"]),
			new BrListDivider(),
			new BrListItem({}, ["Notes"]),
		])
		const el = list.element() as unknown as MockElement

		expect(el.tagName).toBe("UL")
		expect(el.classList.contains("br:list")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:dividers")).toBeNull()
		expect(el.children.length).toBe(3)

		const first = el.children[0] as MockElement
		expect(first.tagName).toBe("LI")
		expect(first.classList.contains("br:list-item")).toBe(true)
		expect(first.getAttribute("role")).toBeNull()
		expect(first.getAttribute("tabindex")).toBeNull()
		expect(first.children.length).toBe(3)

		const leading = first.children[0] as MockElement
		const content = first.children[1] as MockElement
		const trailing = first.children[2] as MockElement
		expect(leading.getAttribute("br:leading")).toBe("")
		expect(content.getAttribute("br:content")).toBe("")
		expect(trailing.getAttribute("br:trailing")).toBe("")
		expect(trailing.textContent).toBe("Today")

		expect(content.children.length).toBe(2)
		const title = content.children[0] as MockElement
		const subtitle = content.children[1] as MockElement
		expect(title.getAttribute("br:title")).toBe("")
		expect(title.textContent).toBe("Documents")
		expect(subtitle.getAttribute("br:subtitle")).toBe("")
		expect(subtitle.textContent).toBe("12 files")

		const divider = el.children[1] as MockElement
		expect(divider.tagName).toBe("LI")
		expect(divider.classList.contains("br:list-divider")).toBe(true)
		expect(divider.getAttribute("role")).toBe("separator")

		const second = el.children[2] as MockElement
		expect(second.children.length).toBe(1)
		const secondContent = second.children[0] as MockElement
		expect(secondContent.children.length).toBe(1)
		expect((secondContent.children[0] as MockElement).textContent).toBe("Notes")

		list.remove()
	})

	it("supports reactive variant, size, dividers, and item slots", () => {
		const variant = new State<BrListVariant | undefined>(BrList.Variant.Outlined)
		const size = new State<BrListSize | undefined>(BrList.Size.Small)
		const dividers = new State(true)
		const subtitle = new State<string | undefined>("Initial subtitle")
		const trailing = new State<string | undefined>("Meta")

		const list = new BrList({ variant, size, dividers }, [
			new BrListItem({ subtitle, trailing }, ["Item"]),
		])
		const el = list.element() as unknown as MockElement
		const item = el.children[0] as MockElement

		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("br:dividers")).toBe("")
		expect(item.children.length).toBe(2)

		variant.set("invalid" as BrListVariant)
		size.set(undefined)
		dividers.set(false)
		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("br:dividers")).toBeNull()

		subtitle.set(undefined)
		trailing.set(undefined)
		expect(item.children.length).toBe(1)
		expect((item.children[0] as MockElement).children.length).toBe(1)

		list.remove()
	})

	it("supports interactive option on BrList and BrListItem with keyboard activation", () => {
		const listInteractive = new State(true)
		const onItemClick = vi.fn()
		const list = new BrList({ interactive: listInteractive }, [
			new BrListItem({ events: { click: onItemClick } }, ["Inherited interactive"]),
			new BrListItem({ interactive: false }, ["Opt-out static"]),
		])
		const el = list.element() as unknown as MockElement
		const inherited = el.children[0] as MockElement
		const optOut = el.children[1] as MockElement

		expect(el.getAttribute("br:interactive")).toBe("")
		expect(inherited.getAttribute("tabindex")).toBe("0")
		expect(inherited.getAttribute("role")).toBe("button")
		expect(optOut.getAttribute("br:interactive")).toBe("false")
		expect(optOut.getAttribute("tabindex")).toBeNull()

		inherited.dispatchEvent({ type: "keydown", key: "Enter", preventDefault: vi.fn() })
		expect(onItemClick).toHaveBeenCalledTimes(1)

		listInteractive.set(false)
		expect(el.getAttribute("br:interactive")).toBeNull()
		expect(inherited.getAttribute("tabindex")).toBeNull()
		expect(inherited.getAttribute("role")).toBeNull()

		list.remove()
	})

	it("inherits scoped defaults via BrList.Default", () => {
		const provider = new BrList.Default(
			{
				variant    : BrList.Variant.Elevated,
				size       : BrList.Size.Small,
				dividers   : true,
				interactive: true,
			},
			{},
			[new BrList({}, [new BrListItem({}, ["Row"])])]
		)
		const frag = provider.element()
		const el = Array.from(frag.children as unknown as MockElement[]).find(
			(n): n is MockElement => n instanceof MockElement
		)!

		expect(el.getAttribute("br:variant")).toBe("elevated")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("br:dividers")).toBe("")
		expect(el.getAttribute("br:interactive")).toBe("")

		provider.remove()
	})
})
