import { describe, expect, it } from "vitest"
import type { StateData } from "../utils/state"
import type { MockElement, MockTextNode } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component"
import { BrText } from "../components/text"
import { BrButton } from "../components/button"
import { BrLink } from "../components/link"
import { BrLinkButton } from "../components/link-button"
import { BrRouter } from "../router"
import { State } from "../utils/state"

describe("BrLinkButton", () => {
	it("exports Attributes, Classes, Variant, Size, and Target constants", () => {
		expect(BrLinkButton.Attributes).toBe(BrButton.Attributes)
		expect(BrLinkButton.Classes).toBe(BrButton.Classes)
		expect(BrLinkButton.Variant).toBe(BrButton.Variant)
		expect(BrLinkButton.Size).toBe(BrButton.Size)
		expect(BrLinkButton.Target).toEqual(BrLink.Target)
	})

	it("renders anchor element with class br:button and child components", () => {
		const btn = new BrLinkButton({}, [new BrText("Continue")])
		const el = btn.element() as unknown as MockElement

		expect(el.tagName).toBe("A")
		expect(el.classList.contains("br:button")).toBe(true)
		expect(el.classList.contains("br:link")).toBe(false)
		expect(el.getAttribute("href")).toBeNull()
		expect(el.getAttribute("aria-disabled")).toBeNull()
		expect(el.getAttribute("br:variant")).toBe("colored")
		expect(el.getAttribute("br:size")).toBeNull()
		expect(el.children.length).toBe(1)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Continue")
	})

	it("applies static link and button options and omits href when disabled", () => {
		const btn = new BrLinkButton({
			href: "/file.zip",
			target: BrLinkButton.Target.Blank,
			rel: "noopener",
			download: "archive.zip",
			variant: [BrLinkButton.Variant.Filled, BrLinkButton.Variant.Colored],
			size: BrLinkButton.Size.Large,
			disabled: true,
		}, [new BrText("Download")])
		const el = btn.element() as unknown as MockElement

		expect(el.getAttribute("aria-disabled")).toBe("true")
		expect(el.getAttribute("href")).toBeNull()
		expect(el.getAttribute("target")).toBe("_blank")
		expect(el.getAttribute("rel")).toBe("noopener")
		expect(el.getAttribute("download")).toBe("archive.zip")
		expect(el.getAttribute("br:variant")).toBe("filled colored")
		expect(el.getAttribute("br:size")).toBe("large")
	})

	it("reactively updates link attributes, variant, size, and disabled state", () => {
		type VariantValue = (typeof BrLinkButton.Variant)[keyof typeof BrLinkButton.Variant]
		type SizeValue = (typeof BrLinkButton.Size)[keyof typeof BrLinkButton.Size]

		const variant = new State<VariantValue[] | undefined>([BrLinkButton.Variant.Tonal])
		const size = new State<SizeValue | undefined>(BrLinkButton.Size.Small)
		const href = new State<string | undefined>("/pricing")
		const target = new State<string | undefined>(BrLinkButton.Target.Self)
		const rel = new State<string | undefined>("prefetch")
		const download = new State<boolean | string | undefined>(true)
		const disabled = new State<boolean | undefined>(false)

		const btn = new BrLinkButton({
			variant,
			size,
			href,
			target,
			rel,
			download,
			disabled,
		}, [new BrText("Pricing")])
		const el = btn.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(el.getAttribute("href")).toBe("/pricing")
		expect(el.getAttribute("target")).toBe("_self")
		expect(el.getAttribute("rel")).toBe("prefetch")
		expect(el.getAttribute("download")).toBe("")
		expect(el.getAttribute("aria-disabled")).toBeNull()

		disabled.set(true)
		expect(el.getAttribute("aria-disabled")).toBe("true")
		expect(el.getAttribute("href")).toBeNull()

		disabled.set(false)
		expect(el.getAttribute("aria-disabled")).toBeNull()
		expect(el.getAttribute("href")).toBe("/pricing")

		variant.set([BrLinkButton.Variant.Outlined, BrLinkButton.Variant.Filled])
		size.set(BrLinkButton.Size.Medium)
		href.set("/checkout")
		target.set(BrLinkButton.Target.Blank)
		rel.set("noopener noreferrer")
		download.set("invoice.pdf")

		expect(el.getAttribute("br:variant")).toBe("outlined filled")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(el.getAttribute("href")).toBe("/checkout")
		expect(el.getAttribute("target")).toBe("_blank")
		expect(el.getAttribute("rel")).toBe("noopener noreferrer")
		expect(el.getAttribute("download")).toBe("invoice.pdf")

		variant.set([])
		size.set(undefined)
		download.set(false)
		expect(el.getAttribute("br:variant")).toBeNull()
		expect(el.getAttribute("br:size")).toBeNull()
		expect(el.getAttribute("download")).toBeNull()

		variant.set(undefined)
		expect(el.getAttribute("br:variant")).toBe("colored")
	})

	it("updates reactive children and cleans up subscriptions on remove()", () => {
		const label = new State("Go")
		const list = new State<StateData<BrComponent<any>>[]>([new BrText(label)])
		const href = new State<string | undefined>("/go")

		const btn = new BrLinkButton({ href }, list)
		const el = btn.element() as unknown as MockElement
		const firstNode = el.children[0] as MockTextNode

		expect(firstNode.nodeValue).toBe("Go")

		label.set("Go now")
		expect(firstNode.nodeValue).toBe("Go now")

		const nextChild = new BrText("Next")
		let nextRemoved = false
		nextChild.onRemove(() => {
			nextRemoved = true
		})
		list.set([nextChild])
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Next")

		btn.remove()
		expect(el.removed).toBe(true)
		expect(nextRemoved).toBe(true)
		expect(el.children.length).toBe(0)

		href.set("/after-remove")
		list.set([new BrText("Stale")])
		expect(el.getAttribute("href")).toBe("/go")
		expect(el.children.length).toBe(0)
	})

	it("supports BrRouter navigation, active aria-current state, and disabled bypass", () => {
		const router = new BrRouter({ mode: BrRouter.Mode.Memory, initialEntries: ["/pricing"] })
		const disabled = new State(false)
		const cta = new BrLinkButton({
			router,
			href: "/pricing",
			disabled,
		}, [new BrText("Pricing")])
		const el = cta.element() as unknown as MockElement

		expect(el.getAttribute("href")).toBe("/pricing")
		expect(el.getAttribute("aria-current")).toBe("page")

		// Disabling clears aria-current and blocks click navigation
		disabled.set(true)
		expect(el.getAttribute("href")).toBeNull()
		expect(el.getAttribute("aria-current")).toBeNull()

		router.navigate("/home")
		el.dispatchEvent({ type: "click" })
		expect(router.pathname.value).toBe("/home")

		// Re-enabling restores href and SPA click navigation
		disabled.set(false)
		expect(el.getAttribute("href")).toBe("/pricing")
		const clickEv = { type: "click", button: 0, defaultPrevented: false }
		el.dispatchEvent(clickEv)
		expect(clickEv.defaultPrevented).toBe(true)
		expect(router.pathname.value).toBe("/pricing")
		expect(el.getAttribute("aria-current")).toBe("page")

		cta.remove()
		router.destroy()
	})
})
