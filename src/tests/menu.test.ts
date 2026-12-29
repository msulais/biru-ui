import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MockElement } from "./_mock-dom"
import { State } from "../utils/state"
import { Edit } from "../enums/icons.enum"
import { BrButton } from "../components/button/button"
import { BrConfig } from "../components/config/config"
import { BrDialog } from "../components/dialog/dialog"
import { BrIcon } from "../components/icon/icon"
import { css as menuCss } from "../components/menu/menu.css"
import {
	BrMenu,
	BrMenuItem,
	BrMenuItemCheckBox,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
} from "../components/menu/menu"

function findAll(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement[] {
	const results: MockElement[] = []
	const visit = (node: MockElement) => {
		if (predicate(node)) {
			results.push(node)
		}

		for (const child of node.children) {
			if (child instanceof MockElement) {
				visit(child)
			}
		}
	}

	visit(root)
	return results
}

function findFirst(
	root: MockElement,
	predicate: (el: MockElement) => boolean
): MockElement | undefined {
	return findAll(root, predicate)[0]
}

describe("BrMenu family", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it("exports static constants and validates BrMenuItemRadio name", () => {
		expect(BrMenu.Classes.Menu).toBe("br:menu")
		expect(BrMenu.Size).toEqual({ Small: "small", Medium: "medium" })
		expect(BrMenuItem.Classes.Item).toBe("br:menu-item")
		expect(BrMenuItemCheckBox.Classes.Item).toBe("br:menu-item")
		expect(BrMenuItemRadio.Classes.Item).toBe("br:menu-item")
		expect(BrSubMenu.Classes.SubMenu).toBe("br:submenu")
		expect(BrMenuItemDivider.Classes.Divider).toBe("br:menu-divider")
		expect(BrMenuItemHeader.Classes.Header).toBe("br:menu-header")

		expect(() => new BrMenuItemRadio({ name: "   " }, ["Invalid"])).toThrow(TypeError)
	})

	it("renders BrMenu, headers, dividers, action & link BrMenuItems, and closes on select by default", () => {
		const onEdit = vi.fn()
		const onDisabled = vi.fn()
		const onClose = vi.fn()
		const open = new State(false)
		const size = new State<"small" | "medium">(BrMenu.Size.Medium)

		const editItem = new BrMenuItem({
			leading: new BrIcon(Edit),
			trailing: "Ctrl+E",
			onSelect: onEdit,
		}, ["Edit"])
		const linkItem = new BrMenuItem({
			href: "https://example.com/export",
			target: "_blank",
			download: true,
		}, ["Export"])
		const disabledItem = new BrMenuItem({
			disabled: true,
			onSelect: onDisabled,
		}, ["Disabled"])
		const deleteItem = new BrMenuItem({
			destructive: true,
			closeOnSelect: false,
		}, ["Delete"])

		const menu = new BrMenu({
			open,
			size,
			onClose,
			ariaLabel: "Actions",
		}, [
			new BrMenuItemHeader({}, ["Document"]),
			editItem,
			linkItem,
			new BrMenuItemDivider(),
			disabledItem,
			deleteItem,
		])

		const anchor = new MockElement("button")
		document.body.append(anchor as unknown as Node, ...(menu.nodes() as unknown as Node[]))
		expect(menu.popoverElement).toBeUndefined()

		void menu.open({ anchor: anchor as unknown as HTMLElement })
		const menuEl = menu.popoverElement as unknown as MockElement

		expect(menuEl.classList.contains("br:popover")).toBe(true)
		expect(menuEl.classList.contains("br:menu")).toBe(true)
		expect(menuEl.getAttribute("role")).toBe("menu")
		expect(menuEl.getAttribute("br:size")).toBe("medium")

		size.set(BrMenu.Size.Small)
		expect(menuEl.getAttribute("br:size")).toBe("small")

		const headerEl = findFirst(menuEl, el => el.classList.contains("br:menu-header"))!
		expect(headerEl.getAttribute("role")).toBe("presentation")
		expect(headerEl.textContent).toBe("Document")

		const dividerEl = findFirst(menuEl, el => el.classList.contains("br:menu-divider"))!
		expect(dividerEl.tagName).toBe("HR")
		expect(dividerEl.getAttribute("role")).toBe("separator")

		const linkEl = linkItem.element() as unknown as MockElement
		expect(linkEl.tagName).toBe("A")
		expect(linkEl.getAttribute("href")).toBe("https://example.com/export")
		expect(linkEl.getAttribute("download")).toBe("")

		const delEl = deleteItem.element() as unknown as MockElement
		expect(delEl.getAttribute("br:variant")).toBe("error")

		expect(menu.isOpen).toBe(true)

		// Disabled item does not fire onSelect or close menu
		disabledItem.element().dispatchEvent({ type: "click" } as unknown as Event)
		expect(onDisabled).not.toHaveBeenCalled()
		expect(menu.isOpen).toBe(true)

		// Explicit closeOnSelect: false keeps menu open
		delEl.dispatchEvent({ type: "click" })
		expect(menu.isOpen).toBe(true)

		// Default closeOnSelect: true closes menu
		editItem.element().dispatchEvent({ type: "click" } as unknown as Event)
		expect(onEdit).toHaveBeenCalledTimes(1)
		expect(menu.isOpen).toBe(false)
		expect(open.value).toBe(false)
		expect(onClose).toHaveBeenCalledTimes(1)

		menu.remove()
	})

	it("supports BrMenuItemCheckBox and custom simple-dot BrMenuItemRadio grouped by name", () => {
		const grid = new State(false)
		const sortA = new State(true)
		const sortB = new State(false)
		const onRadioChange = vi.fn()

		const checkItem = new BrMenuItemCheckBox({
			checked: grid,
		}, ["Show grid"])
		const radioA = new BrMenuItemRadio({
			name: "sort",
			value: "name",
			checked: sortA,
		}, ["Name"])
		const radioB = new BrMenuItemRadio({
			name: "sort",
			value: "date",
			checked: sortB,
			onChange: onRadioChange,
		}, ["Date"])
		const otherRadio = new BrMenuItemRadio({
			name: "order",
			value: "asc",
			checked: true,
		}, ["Ascending"])

		const menu = new BrMenu({}, [checkItem, radioA, radioB, otherRadio])
		document.body.append(...(menu.nodes() as unknown as Node[]))

		void menu.open()
		const checkEl = checkItem.element() as unknown as MockElement
		expect(checkEl.getAttribute("role")).toBe("menuitemcheckbox")
		expect(checkEl.getAttribute("aria-checked")).toBe("false")

		const radioAEl = radioA.element() as unknown as MockElement
		const radioBEl = radioB.element() as unknown as MockElement
		expect(radioAEl.getAttribute("role")).toBe("menuitemradio")
		expect(radioAEl.getAttribute("name")).toBe("sort")
		expect(radioAEl.getAttribute("aria-checked")).toBe("true")
		expect(radioBEl.getAttribute("aria-checked")).toBe("false")

		// Radio indicator is a simple empty span styled as a dot via CSS (no <input> or Check icon)
		const radioIndicator = findFirst(
			radioAEl,
			el => el.getAttribute("br:indicator") === ""
		)!
		expect(radioIndicator).toBeDefined()
		expect(radioIndicator.children.length).toBe(0)
		expect(findFirst(radioAEl, el => el.tagName === "INPUT")).toBeUndefined()

		// Clicking checkbox toggles and closes menu by default
		checkEl.dispatchEvent({ type: "click" })
		expect(grid.value).toBe(true)
		expect(checkEl.getAttribute("aria-checked")).toBe("true")
		expect(menu.isOpen).toBe(false)

		// Clicking radioB unchecks radioA in same name group without affecting 'order' group
		void menu.open()
		const radioAEl2 = radioA.element() as unknown as MockElement
		const radioBEl2 = radioB.element() as unknown as MockElement
		radioBEl2.dispatchEvent({ type: "click" })
		expect(sortB.value).toBe(true)
		expect(sortA.value).toBe(false)
		expect(radioAEl2.getAttribute("aria-checked")).toBe("false")
		expect(radioBEl2.getAttribute("aria-checked")).toBe("true")
		expect(otherRadio.checked).toBe(true)
		expect(onRadioChange).toHaveBeenCalledWith(true, "date")
		expect(menu.isOpen).toBe(false)

		menu.remove()
	})

	it("supports nested BrSubMenu hover/click/keyboard navigation and closes full tree on selection", async () => {
		vi.useFakeTimers()
		const subSelect = vi.fn()
		const subItem = new BrMenuItem({ onSelect: subSelect }, ["1080p"])
		const subMenuA = new BrSubMenu({ label: "Quality" }, [
			subItem,
			new BrMenuItem({}, ["720p"]),
		])
		const subMenuB = new BrSubMenu({ label: "Speed" }, [
			new BrMenuItem({}, ["1x"]),
		])
		const topItem = new BrMenuItem({}, ["Share"])

		const rootMenu = new BrMenu({ size: BrMenu.Size.Small }, [
			topItem,
			subMenuA,
			subMenuB,
		])
		document.body.append(...(rootMenu.nodes() as unknown as Node[]))

		void rootMenu.open()
		const rootEl = rootMenu.popoverElement as unknown as MockElement
		expect(rootMenu.isOpen).toBe(true)
		expect(subMenuA.menu!.size).toBe("small")

		const subMenuAEl = subMenuA.element() as unknown as MockElement
		const subATriggerEl = subMenuA.trigger! as unknown as MockElement
		const subBTriggerEl = subMenuB.trigger! as unknown as MockElement

		// Nested submenu is not put in DOM until opened
		expect(findFirst(subMenuAEl, el => el.classList.contains("br:menu"))).toBeUndefined()

		// Hover opens submenu after delay
		subMenuAEl.dispatchEvent({ type: "pointerenter" })
		vi.advanceTimersByTime(120)
		expect(subMenuA.isOpen).toBe(true)
		expect(subATriggerEl.getAttribute("aria-expanded")).toBe("true")
		expect(findFirst(subMenuAEl, el => el.classList.contains("br:menu"))).toBeDefined()

		// Opening sibling submenu closes first submenu
		subBTriggerEl.dispatchEvent({ type: "click" })
		expect(subMenuB.isOpen).toBe(true)
		expect(subMenuA.isOpen).toBe(false)

		// ArrowDown on rootMenu skips nested items inside subMenuB
		const topEl = topItem.element() as unknown as MockElement
		rootEl.dispatchEvent({ type: "keydown", key: "ArrowDown", target: topEl })
		expect(subATriggerEl.focusCalls).toBe(1)

		// ArrowRight opens subMenuA and focuses its first item
		rootEl.dispatchEvent({
			type: "keydown",
			key: "ArrowRight",
			target: subATriggerEl,
		})
		expect(subMenuA.isOpen).toBe(true)
		const subItemEl = subItem.element() as unknown as MockElement
		expect(subItemEl.focusCalls).toBe(1)

		// ArrowLeft inside nested menu closes only the submenu and unmounts it from DOM
		const subAMenuEl = subMenuA.menu!.popoverElement as unknown as MockElement
		subAMenuEl.dispatchEvent({
			type: "keydown",
			key: "ArrowLeft",
			target: subItemEl,
			bubbles: true,
		})
		expect(subMenuA.isOpen).toBe(false)
		expect(rootMenu.isOpen).toBe(true)
		expect(subATriggerEl.focusCalls).toBe(2)

		await Promise.resolve()
		expect(subAMenuEl.removed).toBe(true)
		expect(findFirst(subMenuAEl, el => el.classList.contains("br:menu"))).toBeUndefined()

		// Reopening mounts fresh submenu DOM; selecting closes entire menu tree
		subMenuA.openMenu(false)
		const reopenedSubItemEl = subItem.element() as unknown as MockElement
		reopenedSubItemEl.dispatchEvent({ type: "click" })
		expect(subSelect).toHaveBeenCalledTimes(1)
		expect(subMenuA.isOpen).toBe(false)
		expect(rootMenu.isOpen).toBe(false)

		rootMenu.remove()
	})

	it("menu.open() lazily mounts, removes on close, preserves uncontrolled state, and inherits Defaults into BrSubMenu", async () => {
		let itemCreates = 0
		let itemRemoves = 0
		const tracked = new BrMenuItemCheckBox({
			closeOnSelect: false,
		}, ["Pin panel"])
		tracked.onCreate(() => {
			itemCreates++
		})
		tracked.onRemove(() => {
			itemRemoves++
		})

		const innerItem = new BrMenuItem({}, ["Inner"])
		const lazySub = new BrSubMenu({ label: "Nested" }, [
			innerItem,
		])
		const menu = new BrMenu({ size: BrMenu.Size.Small }, [
			tracked,
			new BrMenuItem.Default({
				destructive: true,
			}, {}, [lazySub]),
		])
		const anchor = new MockElement("button")
		document.body.append(...(menu.nodes() as unknown as Node[]))

		// Nothing loaded before menu.open()
		expect(itemCreates).toBe(0)
		expect(menu.popoverElement).toBeUndefined()

		const firstPromise = menu.open({
			anchor: anchor as unknown as HTMLElement,
		})
		const firstEl = menu.popoverElement as unknown as MockElement
		expect(itemCreates).toBe(1)
		expect(firstEl.parentNode).toBe(document.body)
		expect(firstEl.isConnected).toBe(true)
		expect(menu.isOpen).toBe(true)

		// Submenu panel is not in DOM until opened, and receives outer Defaults once opened
		expect(findFirst(firstEl, (el) => el.textContent === "Inner")).toBeUndefined()
		lazySub.openMenu(false)
		expect(lazySub.isOpen).toBe(true)
		const innerEl = innerItem.element() as unknown as MockElement
		expect(innerEl.getAttribute("br:variant")).toBe("error")
		expect(lazySub.menu!.size).toBe("small")

		// Toggle uncontrolled checkbox while open, then close & wait for removal
		const checkEl = tracked.element() as unknown as MockElement
		checkEl.dispatchEvent({ type: "click" })
		expect(checkEl.getAttribute("aria-checked")).toBe("true")
		expect(menu.isOpen).toBe(true)

		menu.close()
		await firstPromise
		expect(itemRemoves).toBe(1)
		expect(firstEl.removed).toBe(true)
		expect(menu.popoverElement).toBeUndefined()

		// Reopen: uncontrolled checkbox preserves checked state
		const secondPromise = menu.open()
		const secondEl = menu.popoverElement as unknown as MockElement
		const reopenedCheckEl = tracked.element() as unknown as MockElement

		expect(secondEl).not.toBe(firstEl)
		expect(reopenedCheckEl.getAttribute("aria-checked")).toBe("true")

		menu.close()
		await secondPromise
		expect(secondEl.removed).toBe(true)
		menu.remove()
	})

	it("supports scoped BrMenu.Default and isolates internal check/arrow icons", () => {
		const menu = new BrMenu({}, [
			new BrMenuItemCheckBox({ checked: true }, ["Option"]),
			new BrSubMenu({ label: "More" }, [new BrMenuItem({}, ["Inner"])]),
		])
		const scope = new BrButton.Default({
			size: BrButton.Size.Large,
		}, {}, [
			new BrIcon.Default({
				style: { width: "2rem", height: "2rem" },
			}, {}, [
				new BrMenu.Default({
					size: BrMenu.Size.Small,
					closeOnSelect: false,
				}, {}, [menu]),
			]),
		])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(...(scope.nodes() as unknown as Node[]))

		void menu.open()
		const menuEl = menu.popoverElement as unknown as MockElement
		expect(menuEl.getAttribute("br:size")).toBe("small")
		expect(menu.closeOnSelect).toBe(false)

		const checkIcon = findFirst(menuEl, el => el.tagName === "SVG")!
		expect(checkIcon.style.getPropertyValue("width")).toBe("")

		scope.remove()
	})

	it("supports static, reactive, and scoped Default indent on BrMenuItem and BrSubMenu", () => {
		const itemIndent = new State<boolean | undefined>(undefined)
		const subIndent = new State<boolean | undefined>(true)

		const header = new BrMenuItemHeader({}, ["Section"])
		const plainItem = new BrMenuItem({}, ["Auto"])
		const reactiveItem = new BrMenuItem({ indent: itemIndent }, ["Item"])
		const staticSub = new BrSubMenu({ label: "Static", indent: false }, [
			new BrMenuItem({}, ["Sub"]),
		])
		const reactiveSub = new BrSubMenu({ label: "Reactive", indent: subIndent }, [
			new BrMenuItem({}, ["Sub"]),
		])

		const menu = new BrMenu({}, [
			header,
			plainItem,
			reactiveItem,
			staticSub,
			reactiveSub,
		])
		document.body.append(...(menu.nodes() as unknown as Node[]))
		void menu.open()

		const headerEl = header.element() as unknown as MockElement
		const plainEl = plainItem.element() as unknown as MockElement
		const itemEl = reactiveItem.element() as unknown as MockElement
		const staticSubEl = staticSub.trigger! as unknown as MockElement
		const subEl = reactiveSub.trigger! as unknown as MockElement

		expect(headerEl.getAttribute("br:indent")).toBeNull()
		expect(plainEl.getAttribute("br:indent")).toBeNull()
		expect(itemEl.getAttribute("br:indent")).toBeNull()
		expect(staticSubEl.getAttribute("br:indent")).toBe("false")
		expect(subEl.getAttribute("br:indent")).toBe("true")

		itemIndent.set(true)
		subIndent.set(false)
		expect(itemEl.getAttribute("br:indent")).toBe("true")
		expect(subEl.getAttribute("br:indent")).toBe("false")

		itemIndent.set(false)
		subIndent.set(undefined)
		expect(itemEl.getAttribute("br:indent")).toBe("false")
		expect(subEl.getAttribute("br:indent")).toBeNull()

		menu.remove()

		// Reactive updates stop after remove()
		itemIndent.set(true)
		subIndent.set(true)
		expect(itemEl.getAttribute("br:indent")).toBe("false")
		expect(subEl.getAttribute("br:indent")).toBeNull()

		// Scoped .Default providers propagate indent and allow per-item overrides
		const inheritedItem = new BrMenuItem({}, ["Inherited"])
		const overriddenItem = new BrMenuItem({ indent: false }, ["Overridden"])
		const inheritedSub = new BrSubMenu({ label: "Sub" }, [])

		const scopedMenu = new BrMenu({}, [
			new BrMenuItem.Default({ indent: true }, {}, [inheritedItem, overriddenItem]),
			new BrSubMenu.Default({ indent: true }, {}, [inheritedSub]),
		])
		document.body.append(...(scopedMenu.nodes() as unknown as Node[]))
		void scopedMenu.open()

		expect((inheritedItem.element() as unknown as MockElement).getAttribute("br:indent"))
			.toBe("true")
		expect((overriddenItem.element() as unknown as MockElement).getAttribute("br:indent"))
			.toBe("false")
		expect((inheritedSub.trigger! as unknown as MockElement).getAttribute("br:indent"))
			.toBe("true")

		scopedMenu.remove()
	})

	it("matches comfortable density menu item heights, radius, and concentric popover radius to regular buttons", () => {
		const comfortableMatch = menuCss.match(
			/\.br\\:config\[br\\:density=comfortable\]\{[^}]+\}/
		)
		expect(comfortableMatch).not.toBeNull()
		expect(comfortableMatch![0]).toContain("--br-menu-item-height-medium: 2.5rem")
		expect(menuCss).toContain("--br-menu-item-height: var(--br-menu-item-height-small, var(--br-config-space-xxl))")
		expect(menuCss).toContain("border-radius:var(--br-menu-item-border-radius, var(--br-config-radius-pill))")
		expect(menuCss).toMatch(
			/--br-popover-border-radius:\s*calc\(\s*var\(--br-menu-item-border-radius,\s*var\(--br-config-radius-pill\)\)\s*\+\s*var\(--br-menu-padding,\s*var\(--br-config-space-xs\)\)\s*\)/
		)
	})

	it("ignores keyboard manipulation when focus is inside an editable input", () => {
		const inputEl = document.createElement("input") as unknown as MockElement
		const item1 = new BrMenuItem({}, ["Alpha"])
		const item2 = new BrMenuItem({}, ["Beta"])
		const menu = new BrMenu({}, [item1, item2])
		document.body.append(...(menu.nodes() as unknown as Node[]))
		void menu.open()
		const rootEl = menu.popoverElement as unknown as MockElement
		rootEl.append(inputEl)

		const item1El = item1.element() as unknown as MockElement
		const item2El = item2.element() as unknown as MockElement
		const prevFocus1 = item1El.focusCalls
		const prevFocus2 = item2El.focusCalls

		for (const key of ["ArrowDown", "ArrowUp", "Home", "End", "b", "Tab"]) {
			const ev = {
				type: "keydown",
				key,
				target: inputEl,
				preventDefault: vi.fn(),
			}
			rootEl.dispatchEvent(ev)
			expect(ev.preventDefault).not.toHaveBeenCalled()
		}

		expect(item1El.focusCalls).toBe(prevFocus1)
		expect(item2El.focusCalls).toBe(prevFocus2)
		expect(menu.isOpen).toBe(true)

		menu.remove()
	})

	it("closes the menu before firing onSelect so dialogs opened in onSelect stay mounted and open", async () => {
		const dialog = new BrDialog({}, ["Dialog body"])
		let menuWasOpenDuringOnSelect = true

		const item = new BrMenuItem(
			{
				onSelect: () => {
					menuWasOpenDuringOnSelect = menu.isOpen
					void dialog.open()
				},
			},
			["Open dialog"]
		)
		const menu = new BrMenu({}, [item])
		const config = new BrConfig({}, [menu, dialog])
		const configEl = config.element() as unknown as MockElement
		document.body.append(configEl as unknown as Node)

		const menuPromise = menu.open()

		const itemEl = item.element() as unknown as MockElement
		itemEl.focus()
		itemEl.dispatchEvent({ type: "click" })
		await menuPromise

		expect(menuWasOpenDuringOnSelect).toBe(false)
		expect(dialog.isOpen).toBe(true)
		const dialogEl = dialog.dialogElement as unknown as MockElement
		expect(dialogEl.isConnected).toBe(true)
		expect(dialogEl.parentNode).toBe(configEl)

		dialog.close()
		config.remove()
	})

	it("positions an imperative BrMenu inside BrConfig synchronously on first open", async () => {
		window.innerWidth = 1024
		window.innerHeight = 768
		const docEl = document.documentElement as unknown as {
			clientWidth: number
			clientHeight: number
		}
		docEl.clientWidth = 1024
		docEl.clientHeight = 768

		const trigger = new BrButton({}, ["Actions"])
		const config = new BrConfig({}, [trigger])
		const configEl = config.element() as unknown as MockElement
		document.body.append(configEl as unknown as Node)

		const triggerEl = trigger.element() as unknown as MockElement
		triggerEl.rect = { left: 400, right: 500, top: 300, bottom: 340 }
		triggerEl.offsetWidth = 100
		triggerEl.offsetHeight = 40

		const menu = new BrMenu({
			onCreate: (ref) => {
				const el = ref as unknown as MockElement
				el.rect = { left: 0, right: 200, top: 0, bottom: 100 }
				el.offsetWidth = 200
				el.offsetHeight = 100
			},
		}, [
			new BrMenuItem({}, ["Edit"]),
		])

		const p = menu.open({ anchor: trigger })
		const menuEl = menu.popoverElement as unknown as MockElement
		expect(menu.isOpen).toBe(true)
		expect(menuEl.isConnected).toBe(true)
		expect(menuEl.popoverOpen).toBe(true)
		expect(config.overlayHost).toBeDefined()
		expect(menuEl.parentNode).toBe(config.overlayHost)
		expect(menuEl.style.getPropertyValue(BrMenu.CSSVars.X)).toBe("350px")
		expect(menuEl.style.getPropertyValue(BrMenu.CSSVars.Y)).toBe("348px")
		expect(menuEl.style.getPropertyValue(BrMenu.CSSVars.MinWidth)).toBe("100px")

		menu.close()
		await p
		config.remove()
	})

	it("matches anchor min-width on root above/bottom BrMenu but never on BrSubMenu", () => {
		const sub = new BrSubMenu({ label: "Theme" }, [
			new BrMenuItem({}, ["System"]),
		])
		const bottomSub = new BrSubMenu({
			label: "Direction",
			position: BrMenu.Position.CenterBottomToRight,
		}, [
			new BrMenuItem({}, ["LTR"]),
		])
		const menu = new BrMenu({
			position: BrMenu.Position.CenterTopToRight,
		}, [sub, bottomSub])

		const trigger = new MockElement("button")
		trigger.rect = { left: 20, right: 260, top: 600, bottom: 640 }
		trigger.offsetWidth = 240
		trigger.offsetHeight = 40
		document.body.append(trigger as unknown as Node, ...(menu.nodes() as unknown as Node[]))

		void menu.open({ anchor: trigger as unknown as Element })
		const menuEl = menu.popoverElement as unknown as MockElement
		expect(menuEl.style.getPropertyValue(BrMenu.CSSVars.MinWidth)).toBe("240px")

		const subTrigger = sub.trigger! as unknown as MockElement
		subTrigger.rect = { left: 24, right: 256, top: 520, bottom: 548 }
		subTrigger.offsetWidth = 232
		subTrigger.offsetHeight = 28

		sub.openMenu(false)
		const subMenuEl = sub.menu!.popoverElement as unknown as MockElement
		expect(subMenuEl.style.getPropertyValue(BrMenu.CSSVars.MinWidth)).toBe("")

		const bottomSubTrigger = bottomSub.trigger! as unknown as MockElement
		bottomSubTrigger.rect = { left: 24, right: 256, top: 552, bottom: 580 }
		bottomSubTrigger.offsetWidth = 232
		bottomSubTrigger.offsetHeight = 28

		bottomSub.openMenu(false)
		const bottomSubMenuEl = bottomSub.menu!.popoverElement as unknown as MockElement
		expect(bottomSubMenuEl.style.getPropertyValue(BrMenu.CSSVars.MinWidth)).toBe("")

		menu.remove()

		// BrMenu.Default({ matchAnchorWidth: false }) disables anchor min-width matching
		const scopedMenu = new BrMenu({
			position: BrMenu.Position.CenterBottomToRight,
		}, [new BrMenuItem({}, ["One"])])
		const scope = new BrMenu.Default({ matchAnchorWidth: false }, {}, [scopedMenu])
		document.body.append(...(scope.nodes() as unknown as Node[]))
		void scopedMenu.open({ anchor: trigger as unknown as Element })
		expect(
			(scopedMenu.popoverElement as unknown as MockElement)
				.style.getPropertyValue(BrMenu.CSSVars.MinWidth)
		).toBe("")
		scope.remove()
	})

	it("ignores touch pointerenter/pointerleave so nested BrSubMenu stays open on tap", () => {
		vi.useFakeTimers()
		const leafItem = new BrMenuItem({}, ["ISO Coated v2"])
		const subLevel2 = new BrSubMenu({ label: "Image Settings" }, [leafItem])
		const siblingItem = new BrMenuItem({}, ["PNG"])
		const subLevel1 = new BrSubMenu({ label: "Export" }, [
			siblingItem,
			subLevel2,
		])
		const rootMenu = new BrMenu({}, [subLevel1])
		document.body.append(...(rootMenu.nodes() as unknown as Node[]))

		void rootMenu.open()
		const sub1El = subLevel1.element() as unknown as MockElement
		const sub1Trigger = subLevel1.trigger! as unknown as MockElement

		// Touch pointerenter does not trigger hover-open timer
		sub1El.dispatchEvent({ type: "pointerenter", pointerType: "touch" })
		vi.advanceTimersByTime(150)
		expect(subLevel1.isOpen).toBe(false)

		// Tap opens level 1 submenu
		sub1Trigger.dispatchEvent({ type: "click" })
		expect(subLevel1.isOpen).toBe(true)

		const sub2El = subLevel2.element() as unknown as MockElement
		const sub2Trigger = subLevel2.trigger! as unknown as MockElement
		const siblingEl = siblingItem.element() as unknown as MockElement

		// Tapping level 2 fires touch pointerleave on level 1 before/around click
		sub1El.dispatchEvent({ type: "pointerleave", pointerType: "touch" })
		sub2El.dispatchEvent({ type: "pointerleave", pointerType: "touch" })
		sub2Trigger.dispatchEvent({ type: "click" })
		expect(subLevel1.isOpen).toBe(true)
		expect(subLevel2.isOpen).toBe(true)

		// Advancing past hover-close delay keeps both submenus open
		vi.advanceTimersByTime(250)
		expect(subLevel1.isOpen).toBe(true)
		expect(subLevel2.isOpen).toBe(true)

		// Touch pointerenter on sibling item does not close level 2 submenu
		siblingEl.dispatchEvent({ type: "pointerenter", pointerType: "touch" })
		expect(subLevel2.isOpen).toBe(true)

		// Mouse pointerleave still closes level 1 after hover-close delay
		sub1El.dispatchEvent({ type: "pointerleave", pointerType: "mouse" })
		vi.advanceTimersByTime(180)
		expect(subLevel1.isOpen).toBe(false)
		expect(subLevel2.isOpen).toBe(false)

		rootMenu.remove()
	})
})
