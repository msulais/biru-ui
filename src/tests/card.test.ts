import { beforeEach, describe, expect, it, vi } from "vitest"
import type { MockTextNode } from "./_mock-dom"
import { MockElement } from "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrCard, type BrCardVariant } from "../components/card/card"
import { BrElement } from "../components/element/element"
import { css as cardCss } from "../components/card/card.css"
import { css as configCss } from "../components/config/config.css"
import { State } from "../utils/state"

describe("BrCard", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("exports Classes, Attributes, and Variant constants", () => {
		expect(BrCard.Classes.Card).toBe("br:card")
		expect(BrCard.Attributes.Variant).toBe("br:variant")
		expect(BrCard.Attributes.Interactive).toBe("br:interactive")
		expect(BrCard.Variant.Elevated).toBe("elevated")
		expect(BrCard.Variant.Outlined).toBe("outlined")
	})

	it("renders <div> with br:card, default elevated variant, and children", () => {
		const card = new BrCard({}, [
			"Title",
			new BrElement("p", {}, ["Summary"]),
		])
		const el = card.element() as unknown as MockElement

		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:card")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("elevated")
		expect(el.getAttribute("br:size")).toBeNull()
		expect(el.getAttribute("br:interactive")).toBeNull()
		expect(el.getAttribute("tabindex")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()
		expect(el.children.length).toBe(2)
		expect((el.children[0] as MockTextNode).nodeValue).toBe("Title")
		expect((el.children[1] as MockElement).tagName).toBe("P")
		expect((el.children[1] as MockElement).textContent).toBe("Summary")
	})

	it("supports reactive variant with fallback on invalid or undefined values", () => {
		const variant = new State<BrCardVariant | undefined>(BrCard.Variant.Outlined)
		const card = new BrCard({ variant }, ["Content"])
		const el = card.element() as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("outlined")

		variant.set(BrCard.Variant.Elevated)
		expect(el.getAttribute("br:variant")).toBe("elevated")

		variant.set("invalid" as BrCardVariant)
		expect(el.getAttribute("br:variant")).toBe("elevated")

		variant.set(undefined)
		expect(el.getAttribute("br:variant")).toBe("elevated")
	})

	it("toggles reactive interactive attribute, tabindex, and role non-destructively", () => {
		const interactive = new State<boolean | undefined>(false)
		const card = new BrCard({ interactive }, ["Interactive card"])
		const el = card.element() as unknown as MockElement

		expect(el.getAttribute("br:interactive")).toBeNull()
		expect(el.getAttribute("tabindex")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()

		interactive.set(true)
		expect(el.getAttribute("br:interactive")).toBe("")
		expect(el.getAttribute("tabindex")).toBe("0")
		expect(el.getAttribute("role")).toBe("button")

		interactive.set(false)
		expect(el.getAttribute("br:interactive")).toBeNull()
		expect(el.getAttribute("tabindex")).toBeNull()
		expect(el.getAttribute("role")).toBeNull()

		interactive.set(true)
		expect(el.getAttribute("br:interactive")).toBe("")
		expect(el.getAttribute("tabindex")).toBe("0")
		expect(el.getAttribute("role")).toBe("button")
	})

	it("preserves explicit role and custom attributes.tabindex / attributes.role", () => {
		const interactive = new State(true)
		const role = new State<string | undefined>("listitem")
		const explicitRoleCard = new BrCard({
			interactive,
			role,
		}, ["Card with role"])
		const el1 = explicitRoleCard.element() as unknown as MockElement

		expect(el1.getAttribute("role")).toBe("listitem")
		expect(el1.getAttribute("tabindex")).toBe("0")

		role.set(undefined)
		expect(el1.getAttribute("role")).toBe("button")

		interactive.set(false)
		expect(el1.getAttribute("role")).toBeNull()
		expect(el1.getAttribute("tabindex")).toBeNull()

		const attrInteractive = new State(true)
		const attrCard = new BrCard({
			interactive: attrInteractive,
			attributes: {
				tabindex: "-1",
				role: "region",
			},
		}, ["Custom attrs"])
		const el2 = attrCard.element() as unknown as MockElement

		expect(el2.getAttribute("tabindex")).toBe("-1")
		expect(el2.getAttribute("role")).toBe("region")

		attrInteractive.set(false)
		expect(el2.getAttribute("tabindex")).toBe("-1")
		expect(el2.getAttribute("role")).toBe("region")
	})

	it("activates click on Enter/Space when interactive and ignores nested interactive targets", () => {
		const onClick = vi.fn()
		const interactive = new State(true)
		const nestedBtn = new BrButton({}, ["Action"])
		const nestedLink = new BrElement("a", { attributes: { href: "#item" } }, ["Link"])
		const nestedSpan = new BrElement("span", {}, ["Static text"])

		const card = new BrCard({
			interactive,
			events: { click: onClick },
		}, [nestedSpan, nestedBtn, nestedLink])

		const el = card.element() as unknown as MockElement
		const spanEl = nestedSpan.element() as unknown as MockElement
		const btnEl = nestedBtn.element() as unknown as MockElement
		const linkEl = nestedLink.element() as unknown as MockElement

		const enterOnCard = { type: "keydown", key: "Enter", defaultPrevented: false }
		el.dispatchEvent(enterOnCard)
		expect(enterOnCard.defaultPrevented).toBe(true)
		expect(onClick).toHaveBeenCalledTimes(1)

		const spaceOnSpan = {
			type: "keydown",
			key: " ",
			target: spanEl,
			defaultPrevented: false,
		}
		el.dispatchEvent(spaceOnSpan)
		expect(spaceOnSpan.defaultPrevented).toBe(true)
		expect(onClick).toHaveBeenCalledTimes(2)

		// Nested interactive targets must not be hijacked
		const enterOnBtn = {
			type: "keydown",
			key: "Enter",
			target: btnEl,
			defaultPrevented: false,
		}
		el.dispatchEvent(enterOnBtn)
		expect(enterOnBtn.defaultPrevented).toBe(false)
		expect(onClick).toHaveBeenCalledTimes(2)

		const spaceOnLink = {
			type: "keydown",
			key: " ",
			target: linkEl,
			defaultPrevented: false,
		}
		el.dispatchEvent(spaceOnLink)
		expect(spaceOnLink.defaultPrevented).toBe(false)
		expect(onClick).toHaveBeenCalledTimes(2)

		// Modifier keys and already-prevented events do not trigger click
		el.dispatchEvent({ type: "keydown", key: "Enter", ctrlKey: true, defaultPrevented: false })
		el.dispatchEvent({ type: "keydown", key: " ", metaKey: true, defaultPrevented: false })
		el.dispatchEvent({ type: "keydown", key: "Enter", altKey: true, defaultPrevented: false })
		el.dispatchEvent({ type: "keydown", key: "Enter", defaultPrevented: true })
		expect(onClick).toHaveBeenCalledTimes(2)

		// Non-interactive cards ignore Enter/Space
		interactive.set(false)
		const enterInactive = { type: "keydown", key: "Enter", defaultPrevented: false }
		el.dispatchEvent(enterInactive)
		expect(enterInactive.defaultPrevented).toBe(false)
		expect(onClick).toHaveBeenCalledTimes(2)
	})

	it("applies id, className, style, and reactive ARIA attributes and cleans up on remove()", () => {
		const id = new State<string | undefined>("summary-card")
		const ariaLabel = new State<string | undefined>("Summary")
		const ariaLabelledBy = new State<string | undefined>("card-title")
		const ariaDescribedBy = new State<string | undefined>("card-desc")
		const active = new State(true)
		const onClick = vi.fn()

		const card = new BrCard({
			id,
			className: ["custom-card", "featured"],
			style: { width: "20rem" },
			interactive: true,
			ariaLabel,
			ariaLabelledBy,
			ariaDescribedBy,
			events: { click: onClick },
		}, [
			State.computed(() => (active.value ? "Active" : "Idle")),
		])

		const el = card.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(el.getAttribute("id")).toBe("summary-card")
		expect(el.classList.contains("br:card")).toBe(true)
		expect(el.classList.contains("custom-card")).toBe(true)
		expect(el.classList.contains("featured")).toBe(true)
		expect(el.style.getPropertyValue("width")).toBe("20rem")
		expect(el.getAttribute("aria-label")).toBe("Summary")
		expect(el.getAttribute("aria-labelledby")).toBe("card-title")
		expect(el.getAttribute("aria-describedby")).toBe("card-desc")
		expect(el.textContent).toBe("Active")

		active.set(false)
		expect(el.textContent).toBe("Idle")

		ariaLabel.set("")
		ariaLabelledBy.set(undefined)
		ariaDescribedBy.set(undefined)
		expect(el.getAttribute("aria-label")).toBeNull()
		expect(el.getAttribute("aria-labelledby")).toBeNull()
		expect(el.getAttribute("aria-describedby")).toBeNull()

		card.remove()
		expect(el.removed).toBe(true)

		// Remounting works cleanly and listeners were unsubscribed before remount
		const el2 = card.element() as unknown as MockElement
		expect(el2).not.toBe(el)
		expect(el2.classList.contains("br:card")).toBe(true)
		expect(el2.textContent).toBe("Idle")

		el2.dispatchEvent({ type: "keydown", key: "Enter" })
		expect(onClick).toHaveBeenCalledTimes(1)

		card.remove()
	})

	it("uses theme-adaptive translucent --br-config-color-surface-layer fills for elevated cards", () => {
		expect(configCss).toContain("--br-config-color-surface-layer-light: 255, 255, 255, 0.86")
		expect(configCss).toContain("--br-config-color-surface-layer-dark: 255, 255, 255, 0.06")
		expect(configCss).toContain("--br-config-color-surface-layer: var(--br-config-color-surface-layer-light)")
		expect(configCss).toContain(
			".br\\:config[br\\:theme=dark]{",
		)
		expect(configCss).toContain("--br-config-color-surface-layer: var(--br-config-color-surface-layer-dark)")
		expect(configCss).toContain("--br-config-color-border-surface-light: 15, 23, 42, 0.1")
		expect(configCss).toContain("--br-config-color-border-surface-dark: 0, 0, 0, 0.28")

		expect(cardCss).toContain("background-color:rgba(var(--br-config-color-surface-layer))")
		expect(cardCss).toContain("border:1px solid rgba(var(--br-config-color-border-surface))")
		expect(cardCss).toContain(
			"color-mix(in srgb, rgba(var(--br-config-color-surface-layer)), "
				+ "rgb(var(--br-config-color-on-surface)) 4%)"
		)
		expect(cardCss).toContain(
			"color-mix(in srgb, rgba(var(--br-config-color-surface-layer)), "
				+ "rgb(var(--br-config-color-on-surface)) 8%)"
		)
	})
})
