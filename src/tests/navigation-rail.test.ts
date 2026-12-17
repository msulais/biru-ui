import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { BrButton } from "../components/button/button"
import { BrElement } from "../components/element/element"
import { BrFor } from "../components/for/for"
import { BrIcon } from "../components/icon/icon"
import { BrIf } from "../components/if/if"
import {
	BrNavigationRail,
	BrNavigationRailItem,
} from "../components/navigation-rail/navigation-rail"
import { css as navigationRailCss } from "../components/navigation-rail/navigation-rail.css"
import { Home, Inbox, Folder } from "../enums/icons.enum"
import { Router } from "../router/router"
import { State } from "../utils/state"

type MockMql = {
	media: string
	matches: boolean
	listeners: Set<(ev: { matches: boolean }) => void>
	addEventListener: (type: string, fn: (ev: { matches: boolean }) => void) => void
	removeEventListener: (type: string, fn: (ev: { matches: boolean }) => void) => void
	trigger: (matches: boolean) => void
}

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean,
	out: MockElement[] = []
): MockElement[] {
	for (const child of root.children) {
		if (child instanceof MockElement) {
			if (predicate(child)) {
				out.push(child)
			}

			findAll(child, predicate, out)
		}
	}

	return out
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe("BrNavigationRail", () => {
	const win = window as unknown as {
		matchMedia?: (query: string) => MockMql
	}
	let prevMatchMedia: typeof win.matchMedia
	let mqlByQuery: Map<string, MockMql>

	function installMockMatchMedia(initialMatches = false) {
		mqlByQuery = new Map()
		win.matchMedia = (query: string) => {
			let mql = mqlByQuery.get(query)
			if (!mql) {
				const listeners = new Set<(ev: { matches: boolean }) => void>()
				mql = {
					media: query,
					matches: initialMatches,
					listeners,
					addEventListener: (_type, fn) => {
						listeners.add(fn)
					},
					removeEventListener: (_type, fn) => {
						listeners.delete(fn)
					},
					trigger: (next: boolean) => {
						mql!.matches = next
						for (const fn of [...listeners]) {
							fn({ matches: next })
						}
					},
				}
				mqlByQuery.set(query, mql)
			}

			return mql
		}
	}

	beforeEach(() => {
		prevMatchMedia = win.matchMedia
		document.body.replaceChildren()
		installMockMatchMedia(false)
	})

	afterEach(() => {
		document.body.replaceChildren()
		if (prevMatchMedia === undefined) {
			delete win.matchMedia
		}
		else {
			win.matchMedia = prevMatchMedia
		}
		vi.restoreAllMocks()
	})

	it("exports static constants on BrNavigationRail and BrNavigationRailItem", () => {
		expect(BrNavigationRail.Classes.Rail).toBe("br:navigation-rail")
		expect(BrNavigationRail.Classes.Flyout).toBe("br:navigation-rail-flyout")
		expect(BrNavigationRail.Mode.Collapsed).toBe("collapsed")
		expect(BrNavigationRail.Mode.Expanded).toBe("expanded")
		expect(BrNavigationRail.Mode.Modal).toBe("modal")
		expect(BrNavigationRail.Layout.Push).toBe("push")
		expect(BrNavigationRail.Layout.Overlay).toBe("overlay")
		expect(BrNavigationRail.Side.Left).toBe("left")
		expect(BrNavigationRail.Side.Right).toBe("right")
		expect(BrNavigationRail.Size.Small).toBe("small")
		expect(BrNavigationRail.Size.Medium).toBe("medium")
		expect(BrNavigationRailItem.Classes.Item).toBe("br:navigation-rail-item")
	})

	it("renders default collapsed mode, layout, side, panel dialog, and nav landmark", () => {
		const rail = new BrNavigationRail({
			ariaLabel: "Primary",
			header: [new BrElement("span", {}, ["Logo"])],
			footer: [new BrElement("span", {}, ["Footer"])],
		}, [
			new BrNavigationRailItem({ value: "home", icon: Home, label: "Home" }),
			new BrElement("hr"),
		])

		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(el.classList.contains("br:navigation-rail")).toBe(true)
		expect(el.getAttribute("br:mode")).toBe("collapsed")
		expect(el.getAttribute("br:layout")).toBe("push")
		expect(el.getAttribute("br:side")).toBe("left")
		expect(rail.resolvedMode).toBe("collapsed")
		expect(rail.isExpanded).toBe(false)

		const panel = findFirst(el, e => e.tagName === "DIALOG")
		expect(panel).toBeDefined()
		expect(panel!.getAttribute("br:panel")).toBe("")
		expect(panel!.getAttribute("aria-modal")).toBeNull()

		const header = findFirst(panel!, e => e.tagName === "HEADER")
		const nav = findFirst(panel!, e => e.tagName === "NAV")
		const footer = findFirst(panel!, e => e.tagName === "FOOTER")
		expect(header?.textContent).toBe("Logo")
		expect(nav?.getAttribute("aria-label")).toBe("Primary")
		expect(footer?.textContent).toBe("Footer")
		expect(findFirst(nav!, e => e.tagName === "HR")).toBeDefined()

		rail.remove()
	})

	it("toggles between collapsed and expanded on wide screens and syncs two-way mode State", () => {
		const mode = new State<"collapsed" | "expanded">("collapsed")
		const rail = new BrNavigationRail({ mode }, [
			new BrNavigationRailItem({ value: "home", icon: Home, label: "Home" }),
		])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(rail.toggle()).toBe(true)
		expect(mode.value).toBe("expanded")
		expect(el.getAttribute("br:mode")).toBe("expanded")
		expect(rail.isExpanded).toBe(true)

		expect(rail.toggle()).toBe(false)
		expect(mode.value).toBe("collapsed")
		expect(el.getAttribute("br:mode")).toBe("collapsed")

		mode.set("expanded")
		expect(rail.mode).toBe("expanded")
		expect(el.getAttribute("br:mode")).toBe("expanded")

		rail.remove()
	})

	it("switches to modal mode below breakpoint and toggles modal dialog open/closed", () => {
		const open = new State(false)
		const rail = new BrNavigationRail({
			open,
			modalBreakpoint: "37.5rem",
		}, [
			new BrNavigationRailItem({ value: "home", icon: Home, label: "Home" }),
		])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const panel = findFirst(el, e => e.tagName === "DIALOG")!
		const mql = mqlByQuery.get("(max-width: 37.5rem)")
		expect(mql).toBeDefined()

		mql!.trigger(true)
		expect(rail.isModal.value).toBe(true)
		expect(rail.resolvedMode).toBe("modal")
		expect(el.getAttribute("br:mode")).toBe("modal")
		expect(panel.getAttribute("aria-modal")).toBe("true")
		expect(panel.open).toBe(false)

		expect(rail.toggle()).toBe(true)
		expect(open.value).toBe(true)
		expect(panel.open).toBe(true)
		expect(panel.showModalCalls).toBe(1)

		expect(rail.toggle()).toBe(false)
		expect(open.value).toBe(false)
		expect(panel.open).toBe(false)

		// Switching back to wide screen closes modal cleanly
		rail.show()
		expect(panel.open).toBe(true)
		mql!.trigger(false)
		expect(rail.isModal.value).toBe(false)
		expect(rail.resolvedMode).toBe("collapsed")
		expect(panel.open).toBe(false)
		expect(panel.getAttribute("aria-modal")).toBeNull()

		rail.remove()
	})

	it("disables modal mode when modalBreakpoint is false", () => {
		installMockMatchMedia(true)
		const rail = new BrNavigationRail({ modalBreakpoint: false }, [])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(rail.isModal.value).toBe(false)
		expect(el.getAttribute("br:mode")).toBe("collapsed")
		expect(mqlByQuery.size).toBe(0)

		rail.remove()
	})

	it("applies hideLabel only in collapsed mode and syncs aria-label on controls", () => {
		const mode = new State<"collapsed" | "expanded">("collapsed")
		const hideLabel = new State(true)
		const item = new BrNavigationRailItem({ value: "inbox", icon: Inbox, label: "Inbox" })
		const rail = new BrNavigationRail({ mode, hideLabel }, [item])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(el.getAttribute("br:hide-label")).toBe("")
		expect(item.controlElement?.getAttribute("aria-label")).toBe("Inbox")

		mode.set("expanded")
		expect(item.controlElement?.getAttribute("aria-label")).toBeNull()

		mode.set("collapsed")
		expect(item.controlElement?.getAttribute("aria-label")).toBe("Inbox")

		hideLabel.set(false)
		expect(el.getAttribute("br:hide-label")).toBeNull()
		expect(item.controlElement?.getAttribute("aria-label")).toBeNull()

		rail.remove()
	})

	it("computes automatic initials when no icon is provided and respects initials override", () => {
		const single = new BrNavigationRailItem({ value: "home", label: "Home" })
		const multi = new BrNavigationRailItem({ value: "orders", label: "Order History" })
		const custom = new BrNavigationRailItem({
			value: "billing",
			label: "Billing",
			initials: "BL",
		})
		const withIcon = new BrNavigationRailItem({ value: "inbox", icon: Inbox, label: "Inbox" })
		const rail = new BrNavigationRail({}, [single, multi, custom, withIcon])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const getInitials = (itComp: BrNavigationRailItem<any>) => {
			const itemEl = itComp.element() as unknown as MockElement
			return findFirst(itemEl, e => e.getAttribute("br:initials") === "")?.textContent
		}

		expect((single.element() as unknown as MockElement).getAttribute("br:no-icon")).toBe("")
		expect(getInitials(single)).toBe("H")
		expect(getInitials(multi)).toBe("OH")
		expect(getInitials(custom)).toBe("BL")
		expect((withIcon.element() as unknown as MockElement).getAttribute("br:no-icon")).toBeNull()
		const withIconInitials = findFirst(
			withIcon.element() as unknown as MockElement,
			e => e.getAttribute("br:initials") === ""
		)
		expect(withIconInitials?.getAttribute("hidden")).toBe("")

		rail.remove()
	})

	it("renders dot and count badges", () => {
		const dotItem = new BrNavigationRailItem({ value: "a", label: "A", badge: true })
		const countItem = new BrNavigationRailItem({ value: "b", label: "B", badge: 7 })
		const rail = new BrNavigationRail({}, [dotItem, countItem])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const dotBadge = findFirst(
			dotItem.element() as unknown as MockElement,
			e => e.getAttribute("br:badge") !== null
		)
		const countBadge = findFirst(
			countItem.element() as unknown as MockElement,
			e => e.getAttribute("br:badge") !== null
		)

		expect(dotBadge?.getAttribute("br:badge")).toBe("dot")
		expect(dotBadge?.textContent).toBe("")
		expect(countBadge?.getAttribute("br:badge")).toBe("")
		expect(countBadge?.textContent).toBe("7")

		rail.remove()
	})

	it("selects items via value, invokes onChange, and marks parent br:has-selected", () => {
		const value = new State<string | undefined>("inbox")
		const onChange = vi.fn()
		const childA = new BrNavigationRailItem({ value: "alpha", label: "Alpha" })
		const childB = new BrNavigationRailItem({ value: "beta", label: "Beta" })
		const parent = new BrNavigationRailItem({ label: "Projects", icon: Folder }, [
			childA,
			childB,
		])
		const inbox = new BrNavigationRailItem({ value: "inbox", icon: Inbox, label: "Inbox" })

		const rail = new BrNavigationRail({
			mode: "expanded",
			value,
			onChange,
		}, [inbox, parent])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(inbox.isSelected).toBe(true)
		expect(inbox.controlElement?.getAttribute("aria-current")).toBe("page")
		expect((parent.element() as unknown as MockElement).getAttribute("br:has-selected")).toBeNull()

		;(childA.controlElement as unknown as MockElement).click()
		expect(value.value).toBe("alpha")
		expect(onChange).toHaveBeenCalledWith("alpha", childA)
		expect(childA.isSelected).toBe(true)
		expect(inbox.isSelected).toBe(false)
		expect((parent.element() as unknown as MockElement).getAttribute("br:has-selected")).toBe("")

		rail.remove()
	})

	it("integrates with Router for href resolution and aria-current", () => {
		const router = new Router({ mode: "memory" })
		router.navigate("/reports")
		const item = new BrNavigationRailItem({ label: "Reports", href: "/reports" })
		const other = new BrNavigationRailItem({ label: "Home", href: "/home" })
		const rail = new BrNavigationRail({ router }, [item, other])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(item.controlElement?.tagName).toBe("A")
		expect(item.controlElement?.getAttribute("aria-current")).toBe("page")
		expect(other.controlElement?.getAttribute("aria-current")).toBeNull()

		router.navigate("/home")
		expect(item.controlElement?.getAttribute("aria-current")).toBeNull()
		expect(other.controlElement?.getAttribute("aria-current")).toBe("page")

		rail.remove()
	})

	it("handles 2-level tree: inline expand in expanded mode, flyout in collapsed mode, and depth warning", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {})
		const mode = new State<"collapsed" | "expanded">("expanded")
		const onParentSelect = vi.fn()
		const child = new BrNavigationRailItem({ value: "sales", label: "Sales" }, [
			new BrNavigationRailItem({ value: "deep", label: "Deep" }),
		])
		const parentPage = new BrNavigationRailItem({
			value: "reports",
			label: "Reports",
			icon: Folder,
			onSelect: onParentSelect,
		}, [child])
		const groupOnly = new BrNavigationRailItem({ label: "Workspace" }, [
			new BrNavigationRailItem({ value: "team", label: "Team" }),
		])

		const rail = new BrNavigationRail({ mode }, [parentPage, groupOnly])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		// Level-3 child triggers warning and is ignored
		expect(warnSpy).toHaveBeenCalledTimes(1)
		expect(child.hasChildren).toBe(false)

		// Parent-as-page in expanded mode: clicking row selects and toggles group; chevron toggles only
		;(parentPage.controlElement as unknown as MockElement).click()
		expect(onParentSelect).toHaveBeenCalledTimes(1)
		expect(parentPage.expanded).toBe(true)

		const chevronBtn = findFirst(
			parentPage.element() as unknown as MockElement,
			e => e.getAttribute("br:chevron-btn") === ""
		)
		expect(chevronBtn).toBeDefined()
		chevronBtn!.click()
		expect(onParentSelect).toHaveBeenCalledTimes(1)
		expect(parentPage.expanded).toBe(false)
		expect(chevronBtn!.getAttribute("aria-expanded")).toBe("false")

		// Group-only parent in expanded mode: clicking row toggles group
		;(groupOnly.controlElement as unknown as MockElement).click()
		expect(groupOnly.expanded).toBe(true)

		// Collapsed mode: clicking parent opens flyout with parent page entry + divider + children
		mode.set("collapsed")
		;(parentPage.controlElement as unknown as MockElement).click()
		expect(parentPage.isFlyoutOpen).toBe(true)
		expect(parentPage.controlElement?.getAttribute("aria-haspopup")).toBe("menu")
		expect(parentPage.controlElement?.getAttribute("aria-expanded")).toBe("true")

		const flyout = findFirst(
			document.body as unknown as MockElement,
			e => e.classList.contains("br:navigation-rail-flyout")
		)
		expect(flyout).toBeDefined()
		expect(findFirst(flyout!, e => e.getAttribute("br:divider") === "")).toBeDefined()

		// Selecting child inside flyout closes flyout and restores nodes
		;(child.controlElement as unknown as MockElement).click()
		expect(parentPage.isFlyoutOpen).toBe(false)
		expect(rail.value).toBe("sales")

		rail.remove()
	})

	it("syncs aria-controls and aria-expanded on bound external trigger and restores focus on modal close", () => {
		const rail = new BrNavigationRail({ modalBreakpoint: "37.5rem" }, [
			new BrNavigationRailItem({ value: "home", label: "Home" }),
		])
		const btn = new BrButton({ events: { click: () => rail.toggle() } }, ["Menu"])
		const railEl = rail.element() as unknown as MockElement
		const btnEl = btn.element() as unknown as MockElement
		document.body.append(railEl as unknown as Node, btnEl as unknown as Node)

		const unbind = rail.bindTrigger(btn)
		const panel = findFirst(railEl, e => e.tagName === "DIALOG")!
		expect(btnEl.getAttribute("aria-controls")).toBe(panel.getAttribute("id"))
		expect(btnEl.getAttribute("aria-expanded")).toBe("false")

		btnEl.click()
		expect(btnEl.getAttribute("aria-expanded")).toBe("true")

		// Modal mode: trigger opens and close restores focus to trigger
		mqlByQuery.get("(max-width: 37.5rem)")!.trigger(true)
		expect(btnEl.getAttribute("aria-expanded")).toBe("false")

		btnEl.click()
		expect(panel.open).toBe(true)
		expect(btnEl.getAttribute("aria-expanded")).toBe("true")

		panel.close()
		expect(btnEl.getAttribute("aria-expanded")).toBe("false")
		expect(btnEl.focusCalls).toBe(1)

		unbind()
		expect(btnEl.getAttribute("aria-controls")).toBeNull()
		expect(btnEl.getAttribute("aria-expanded")).toBeNull()

		rail.remove()
		btn.remove()
	})

	it("supports keyboard navigation (ArrowDown, ArrowUp, Home, End, ArrowRight, ArrowLeft, Escape)", () => {
		const item1 = new BrNavigationRailItem({ value: "a", label: "Alpha" })
		const child = new BrNavigationRailItem({ value: "b1", label: "Beta 1" })
		const item2 = new BrNavigationRailItem({ label: "Beta" }, [child])
		const item3 = new BrNavigationRailItem({ value: "c", label: "Gamma" })

		const rail = new BrNavigationRail({ mode: "expanded" }, [item1, item2, item3])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const nav = findFirst(el, e => e.tagName === "NAV")!
		const ctrl1 = item1.controlElement as unknown as MockElement
		const ctrl2 = item2.controlElement as unknown as MockElement
		const ctrlChild = child.controlElement as unknown as MockElement
		const ctrl3 = item3.controlElement as unknown as MockElement

		nav.dispatchEvent({ type: "keydown", key: "ArrowDown", target: ctrl1 })
		expect(ctrl2.focusCalls).toBe(1)

		nav.dispatchEvent({ type: "keydown", key: "ArrowRight", target: ctrl2 })
		expect(item2.expanded).toBe(true)

		nav.dispatchEvent({ type: "keydown", key: "ArrowRight", target: ctrl2 })
		expect(ctrlChild.focusCalls).toBe(1)

		nav.dispatchEvent({ type: "keydown", key: "ArrowLeft", target: ctrlChild })
		expect(ctrl2.focusCalls).toBe(2)

		nav.dispatchEvent({ type: "keydown", key: "ArrowLeft", target: ctrl2 })
		expect(item2.expanded).toBe(false)

		nav.dispatchEvent({ type: "keydown", key: "End", target: ctrl1 })
		expect(ctrl3.focusCalls).toBe(1)

		nav.dispatchEvent({ type: "keydown", key: "Home", target: ctrl3 })
		expect(ctrl1.focusCalls).toBe(1)

		// Escape closes open flyout in collapsed mode
		rail.collapse()
		item2.toggleExpanded(true)
		expect(item2.isFlyoutOpen).toBe(true)
		nav.dispatchEvent({ type: "keydown", key: "Escape", target: ctrl2 })
		expect(item2.isFlyoutOpen).toBe(false)

		rail.remove()
	})

	it("collapses expanded overlay rail on outside pointerdown while ignoring rail and bound triggers", () => {
		const layout = new State<"push" | "overlay">("overlay")
		const rail = new BrNavigationRail({
			mode: "expanded",
			layout,
			modalBreakpoint: false,
		}, [
			new BrNavigationRailItem({ value: "home", icon: Home, label: "Home" }),
		])
		const trigger = new BrButton({ events: { click: () => rail.toggle() } }, ["Menu"])
		const outside = new BrElement("div", {}, ["Outside"])
		const railEl = rail.element() as unknown as MockElement
		const triggerEl = trigger.element() as unknown as MockElement
		const outsideEl = outside.element() as unknown as MockElement
		document.body.append(
			railEl as unknown as Node,
			triggerEl as unknown as Node,
			outsideEl as unknown as Node
		)
		rail.bindTrigger(trigger)

		// Pointerdown inside rail does not collapse
		document.dispatchEvent({ type: "pointerdown", target: railEl } as unknown as Event)
		expect(rail.mode).toBe("expanded")

		// Pointerdown on bound trigger does not collapse (lets click handler toggle cleanly)
		document.dispatchEvent({ type: "pointerdown", target: triggerEl } as unknown as Event)
		expect(rail.mode).toBe("expanded")

		// Pointerdown outside collapses in overlay mode
		document.dispatchEvent({ type: "pointerdown", target: outsideEl } as unknown as Event)
		expect(rail.mode).toBe("collapsed")

		// Push mode does not collapse on outside pointerdown
		layout.set("push")
		rail.expand()
		document.dispatchEvent({ type: "pointerdown", target: outsideEl } as unknown as Event)
		expect(rail.mode).toBe("expanded")

		rail.remove()
		trigger.remove()
		outside.remove()
	})

	it("auto-collapses expanded overlay rail when value changes", () => {
		const value = new State<string | undefined>("home")
		const layout = new State<"push" | "overlay">("overlay")
		const home = new BrNavigationRailItem({ value: "home", icon: Home, label: "Home" })
		const inbox = new BrNavigationRailItem({ value: "inbox", icon: Inbox, label: "Inbox" })
		const rail = new BrNavigationRail({
			mode: "expanded",
			value,
			layout,
			modalBreakpoint: false,
		}, [home, inbox])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		// Selecting an item collapses overlay
		;(inbox.controlElement as unknown as MockElement).click()
		expect(value.value).toBe("inbox")
		expect(rail.mode).toBe("collapsed")

		// Updating external value State also collapses overlay
		rail.expand()
		expect(rail.mode).toBe("expanded")
		value.set("home")
		expect(rail.mode).toBe("collapsed")

		// Push mode stays expanded on value change
		layout.set("push")
		rail.expand()
		value.set("inbox")
		expect(rail.mode).toBe("expanded")

		rail.remove()
	})

	it("supports reactive size ('medium' default and 'small') and forwards br:size to flyouts", () => {
		const size = new State<"small" | "medium">("medium")
		const parent = new BrNavigationRailItem({ label: "Projects", icon: Folder }, [
			new BrNavigationRailItem({ value: "alpha", label: "Alpha" }),
		])
		const rail = new BrNavigationRail({ size, modalBreakpoint: false }, [parent])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(rail.size).toBe("medium")
		expect(el.getAttribute("br:size")).toBe("medium")

		size.set("small")
		expect(rail.size).toBe("small")
		expect(el.getAttribute("br:size")).toBe("small")

		;(parent.controlElement as unknown as MockElement).click()
		const flyout = findFirst(
			document.body as unknown as MockElement,
			e => e.classList.contains("br:navigation-rail-flyout")
		)
		expect(flyout?.getAttribute("br:size")).toBe("small")

		rail.remove()
	})

	it("cleans up media query listeners and trigger bindings on remove", () => {
		const rail = new BrNavigationRail({ modalBreakpoint: "37.5rem" }, [
			new BrNavigationRailItem({ value: "home", label: "Home" }),
		])
		const btn = new BrButton({}, ["Menu"])
		const railEl = rail.element() as unknown as MockElement
		const btnEl = btn.element() as unknown as MockElement
		document.body.append(railEl as unknown as Node, btnEl as unknown as Node)

		rail.bindTrigger(btn)
		const mql = mqlByQuery.get("(max-width: 37.5rem)")!
		expect(mql.listeners.size).toBe(1)

		rail.remove()
		expect(mql.listeners.size).toBe(0)
		expect(btnEl.getAttribute("aria-controls")).toBeNull()
		expect(btnEl.getAttribute("aria-expanded")).toBeNull()

		btn.remove()
	})

	it("preserves header DOM nodes without detaching when reactive children update", () => {
		const query = new State("")
		const searchInput = new BrElement("input", {
			attributes: { type: "search" },
		})
		const rail = new BrNavigationRail(
			{
				mode: BrNavigationRail.Mode.Expanded,
				header: [searchInput],
			},
			State.computed(() => {
				const q = query.value.toLowerCase()
				const labels = ["Home", "Inbox", "Settings"].filter(l =>
					l.toLowerCase().includes(q)
				)
				return labels.map(l => new BrNavigationRailItem({ value: l.toLowerCase(), label: l }))
			})
		)

		const railEl = rail.element() as unknown as MockElement
		document.body.append(railEl as unknown as Node)

		const panelEl = findFirst(railEl, e => e.tagName === "DIALOG")!
		const headerEl = findFirst(railEl, e => e.tagName === "HEADER")!
		const inputEl = searchInput.element() as unknown as MockElement

		const panelRemoveSpy = vi.spyOn(panelEl, "removeChild")
		const panelInsertSpy = vi.spyOn(panelEl, "insertBefore")
		const headerRemoveSpy = vi.spyOn(headerEl, "removeChild")
		const headerInsertSpy = vi.spyOn(headerEl, "insertBefore")

		query.set("in")
		query.set("inb")

		expect(panelRemoveSpy).not.toHaveBeenCalled()
		expect(panelInsertSpy).not.toHaveBeenCalled()
		expect(headerRemoveSpy).not.toHaveBeenCalled()
		expect(headerInsertSpy).not.toHaveBeenCalled()
		expect(inputEl.isConnected).toBe(true)

		rail.remove()
	})

	it("ignores keyboard navigation when event originates from an editable target", () => {
		const item1 = new BrNavigationRailItem({ value: "home", label: "Home" })
		const item2 = new BrNavigationRailItem({ value: "inbox", label: "Inbox" })
		const searchInput = new BrElement("input", {
			attributes: { type: "text" },
		})
		const rail = new BrNavigationRail({ mode: BrNavigationRail.Mode.Expanded }, [
			searchInput,
			item1,
			item2,
		])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const nav = findFirst(el, e => e.tagName === "NAV")!
		const inputEl = searchInput.element() as unknown as MockElement
		const ctrl1 = item1.controlElement as unknown as MockElement
		const ctrl2 = item2.controlElement as unknown as MockElement

		const arrowEv = {
			type: "keydown",
			key: "ArrowDown",
			target: inputEl,
			preventDefault: vi.fn(),
		}
		nav.dispatchEvent(arrowEv)
		expect(arrowEv.preventDefault).not.toHaveBeenCalled()
		expect(ctrl1.focusCalls).toBe(0)
		expect(ctrl2.focusCalls).toBe(0)

		rail.remove()
	})

	it("auto-opens parent group when a child item is selected initially or dynamically", () => {
		const value = new State<string | undefined>("alpha")
		const expanded = new State(false)
		const size = new State<"small" | "medium">("medium")
		const childA = new BrNavigationRailItem({ value: "alpha", label: "Alpha" })
		const childB = new BrNavigationRailItem({ value: "beta", label: "Beta" })
		const parent = new BrNavigationRailItem({
			label: "Projects",
			icon: Folder,
			expanded,
		}, [childA, childB])
		const inbox = new BrNavigationRailItem({ value: "inbox", icon: Inbox, label: "Inbox" })

		const rail = new BrNavigationRail({
			mode: "expanded",
			value,
			size,
		}, [inbox, parent])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		// Initially selected child auto-opens its parent group and syncs expanded State
		expect(parent.expanded).toBe(true)
		expect(expanded.value).toBe(true)
		expect((parent.element() as unknown as MockElement).getAttribute("br:expanded")).toBe("")

		// Manual collapse is preserved across unrelated rail syncs while same child stays selected
		parent.toggleExpanded(false)
		expect(parent.expanded).toBe(false)
		expect(expanded.value).toBe(false)
		size.set("small")
		expect(parent.expanded).toBe(false)

		// Selecting a different child in the same group auto-opens it again
		value.set("beta")
		expect(parent.expanded).toBe(true)
		expect(expanded.value).toBe(true)

		// Leaving the group and collapsing, then re-selecting a child auto-opens it
		value.set("inbox")
		parent.toggleExpanded(false)
		expect(parent.expanded).toBe(false)
		value.set("alpha")
		expect(parent.expanded).toBe(true)

		rail.remove()
	})

	it("auto-opens parent group when a child item is selected via selected prop or Router", () => {
		const childSelected = new State(false)
		const propChild = new BrNavigationRailItem({ label: "Manual", selected: childSelected })
		const propParent = new BrNavigationRailItem({ label: "Group" }, [propChild])

		const router = new Router({ mode: "memory" })
		router.navigate("/home")
		const routeChild = new BrNavigationRailItem({ label: "Sales", href: "/reports/sales" })
		const routeParent = new BrNavigationRailItem({ label: "Reports" }, [routeChild])
		const home = new BrNavigationRailItem({ label: "Home", href: "/home" })

		const rail = new BrNavigationRail({
			mode: "expanded",
			router,
		}, [home, propParent, routeParent])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(propParent.expanded).toBe(false)
		expect(routeParent.expanded).toBe(false)

		childSelected.set(true)
		expect(propParent.expanded).toBe(true)

		router.navigate("/reports/sales")
		expect(routeChild.isSelected).toBe(true)
		expect((routeParent.element() as unknown as MockElement).getAttribute("br:has-selected")).toBe("")
		expect(routeParent.expanded).toBe(true)

		rail.remove()
	})

	it("attaches level-1 and level-2 items mounted later via BrFor and BrIf", () => {
		const isVisible = new State(false)
		let groupItem!: BrNavigationRailItem
		let childItem!: BrNavigationRailItem

		const groups = [
			{
				label: "Academic",
				icon: Folder,
				routes: [{ label: "Classes", value: "classes", icon: Inbox }],
			},
		]

		const rail = new BrNavigationRail({ mode: "collapsed" }, [
			new BrFor(groups, {}, (g) => [
				new BrIf(isVisible, {}, () => {
					groupItem = new BrNavigationRailItem({
						label: State.computed(() => g.value.label),
						icon: new BrIcon(State.computed(() => g.value.icon)),
					}, [
						new BrFor(g.value.routes, {}, (r) => [
							new BrIf(isVisible, {}, () => {
								childItem = new BrNavigationRailItem({
									label: State.computed(() => r.value.label),
									value: State.computed(() => r.value.value),
									icon: new BrIcon(State.computed(() => r.value.icon)),
								})
								return [childItem]
							}),
						]),
					])
					return [groupItem]
				}),
			]),
		])

		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		// Initially nothing is mounted while isVisible is false
		expect(groupItem).toBeUndefined()

		// Simulate async user load flipping BrIf to true after rail mounted
		isVisible.set(true)

		const groupEl = groupItem.element() as unknown as MockElement
		const childEl = childItem.element() as unknown as MockElement
		expect(groupEl.getAttribute("br:level")).toBe("1")
		expect(childEl.getAttribute("br:level")).toBe("2")
		expect(groupItem.hasChildren).toBe(true)

		// In collapsed mode, clicking the group opens the flyout popover
		;(groupItem.controlElement as unknown as MockElement).click()
		expect(groupItem.isFlyoutOpen).toBe(true)

		// Expanding closes flyout and keeps level-2 attribute for CSS icon hiding
		rail.expand()
		expect(groupItem.isFlyoutOpen).toBe(false)
		expect(childEl.getAttribute("br:level")).toBe("2")

		rail.remove()
	})

	it("updates level-2 children and chevrons when nested BrIf toggles dynamically", () => {
		const showChild = new State(false)
		const child = new BrNavigationRailItem({ label: "Sub", value: "sub", icon: Inbox })
		const group = new BrNavigationRailItem({ label: "Parent", icon: Folder }, [
			new BrIf(showChild, {}, [child]),
		])

		const rail = new BrNavigationRail({ mode: "collapsed" }, [group])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(group.hasChildren).toBe(false)

		showChild.set(true)
		expect(group.hasChildren).toBe(true)
		expect(group.childItems).toEqual([child])
		expect((child.element() as unknown as MockElement).getAttribute("br:level")).toBe("2")

		// Flyout works now that the child is mounted
		;(group.controlElement as unknown as MockElement).click()
		expect(group.isFlyoutOpen).toBe(true)
		group.closeFlyout()

		showChild.set(false)
		expect(group.hasChildren).toBe(false)
		expect(group.childItems).toEqual([])

		rail.remove()
	})

	it("applies --br-navigation-rail-gap between an item and its first subitem", () => {
		expect(navigationRailCss).toMatch(
			/\.br\\:navigation-rail-item>\[br\\:group\]>\[br\\:group-content\]>:first-child\{margin-block-start:var\(--br-navigation-rail-gap,\s*0\.25rem\)\}/
		)
	})

	it("supports hiding header and footer borders reactively and via BrNavigationRail.Default", () => {
		const hideHeaderBorder = new State(false)
		const hideFooterBorder = new State(true)
		const rail = new BrNavigationRail({
			hideHeaderBorder,
			hideFooterBorder,
			header: [new BrElement("span", {}, ["Header"])],
			footer: [new BrElement("span", {}, ["Footer"])],
		}, [
			new BrNavigationRailItem({ value: "home", icon: Home, label: "Home" }),
		])
		const el = rail.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		expect(rail.hideHeaderBorder).toBe(false)
		expect(rail.hideFooterBorder).toBe(true)
		expect(el.getAttribute(BrNavigationRail.Attributes.HideHeaderBorder)).toBeNull()
		expect(el.getAttribute(BrNavigationRail.Attributes.HideFooterBorder)).toBe("")

		hideHeaderBorder.set(true)
		hideFooterBorder.set(false)
		expect(rail.hideHeaderBorder).toBe(true)
		expect(rail.hideFooterBorder).toBe(false)
		expect(el.getAttribute(BrNavigationRail.Attributes.HideHeaderBorder)).toBe("")
		expect(el.getAttribute(BrNavigationRail.Attributes.HideFooterBorder)).toBeNull()

		rail.remove()

		const inheritedRail = new BrNavigationRail({}, [
			new BrNavigationRailItem({ value: "home", icon: Home, label: "Home" }),
		])
		const provider = new BrNavigationRail.Default(
			{ hideHeaderBorder: true, hideFooterBorder: true },
			{},
			[inheritedRail]
		)
		const host = document.createElement("div")
		host.append(provider.element())
		const inheritedEl = inheritedRail.element() as unknown as MockElement
		expect(inheritedRail.hideHeaderBorder).toBe(true)
		expect(inheritedRail.hideFooterBorder).toBe(true)
		expect(inheritedEl.getAttribute(BrNavigationRail.Attributes.HideHeaderBorder)).toBe("")
		expect(inheritedEl.getAttribute(BrNavigationRail.Attributes.HideFooterBorder)).toBe("")
		provider.remove()

		expect(navigationRailCss).toContain(
			".br\\:navigation-rail[br\\:hide-header-border]>[br\\:panel]>[br\\:header]{border-bottom:0}"
		)
		expect(navigationRailCss).toContain(
			".br\\:navigation-rail[br\\:hide-footer-border]>[br\\:panel]>[br\\:footer]{border-top:0}"
		)
	})
})
