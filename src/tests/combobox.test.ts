import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { BrComboBoxSize, BrComboBoxVariant } from "../components/combobox/combobox"
import type { ComponentChildren } from "../components/_utils"
import { MockElement } from "./_mock-dom"
import { FilterList, Home } from "../enums/icons.enum"
import { BrComboBox, BrComboBoxGroup, BrComboBoxItem } from "../components/combobox/combobox"
import { BrComponent } from "../components/component/component"
import { BrElement } from "../components/element/element"
import { BrFor } from "../components/for/for"
import { BrIcon } from "../components/icon/icon"
import { BrPopover } from "../components/popover/popover"
import { State } from "../utils/state"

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

function setRect(el: MockElement, left: number, top: number, width: number, height: number): void {
	el.rect = {
		left,
		right: left + width,
		top,
		bottom: top + height,
	}
	el.offsetWidth = width
	el.offsetHeight = height
}

function dispatchKey(
	el: MockElement,
	key: string,
	extra?: Record<string, unknown>
): Record<string, unknown> {
	const ev: Record<string, unknown> & { type: string } = {
		type: "keydown",
		key,
		ctrlKey: false,
		metaKey: false,
		altKey: false,
		shiftKey: false,
		defaultPrevented: false,
		bubbles: true,
		...extra,
	}
	el.dispatchEvent(ev)
	return ev
}

describe("BrComboBox", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	afterEach(() => {
		vi.useRealTimers()
	})

	it("exports static constants for BrComboBox and BrComboBoxItem", () => {
		expect(BrComboBox.Classes.ComboBox).toBe("br:combobox")
		expect(BrComboBox.Attributes.Variant).toBe("br:variant")
		expect(BrComboBox.Attributes.Size).toBe("br:size")
		expect(BrComboBox.Attributes.Placeholder).toBe("br:placeholder")
		expect(BrComboBox.Variant).toEqual({
			Outlined: "outlined",
			Tonal: "tonal",
			Transparent: "transparent",
		})
		expect(BrComboBox.Size).toEqual({
			Small: "small",
			Medium: "medium",
			Large: "large",
		})

		expect(BrComboBoxItem.Attributes.Active).toBe("br:active")
		expect(BrComboBoxItem.Attributes.Size).toBe("br:size")
		expect(BrComboBoxItem.Classes.Button).toBe("br:button")
	})

	it("renders trigger button, embedded BrPopover listbox, and medium BrButton options by default", () => {
		const itemA = new BrComboBoxItem({
			value: "home",
		}, [new BrIcon(Home), "Home"])
		const itemB = new BrComboBoxItem({
			value: "settings",
		}, ["Settings"])
		const combo = new BrComboBox({
			id: "nav-select",
			placeholder: "Pick a page",
			ariaLabel: "Page selector",
		}, [itemA, itemB])

		const el = combo.element() as unknown as MockElement
		expect(el.tagName).toBe("DIV")
		expect(el.classList.contains("br:combobox")).toBe(true)
		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:size")).toBe("medium")

		const trigger = combo.trigger as unknown as MockElement
		expect(trigger.tagName).toBe("BUTTON")
		expect(trigger.type).toBe("button")
		expect(trigger.getAttribute("id")).toBe("nav-select")
		expect(trigger.getAttribute("role")).toBe("combobox")
		expect(trigger.getAttribute("aria-haspopup")).toBe("listbox")
		expect(trigger.getAttribute("aria-expanded")).toBe("false")
		expect(trigger.getAttribute("aria-label")).toBe("Page selector")

		const popover = combo.popover!
		expect(popover).toBeInstanceOf(BrPopover)
		document.body.append(el as unknown as Node)
		combo.open()
		const popoverEl = popover.popoverElement as unknown as MockElement
		expect(popoverEl.getAttribute("popover")).toBe("auto")

		const listbox = findFirst(popoverEl, node => node.getAttribute("role") === "listbox")!
		expect(listbox).toBeDefined()
		expect(trigger.getAttribute("aria-controls")).toBe(listbox.getAttribute("id"))

		const options = findAll(listbox, node => node.getAttribute("role") === "option")
		expect(options.length).toBe(2)

		const opt0 = options[0]!
		expect(opt0.tagName).toBe("BUTTON")
		expect(opt0.type).toBe("button")
		expect(opt0.classList.contains("br:button")).toBe(true)
		expect(opt0.getAttribute("br:size")).toBe("medium")
		expect(opt0.getAttribute("tabindex")).toBe("-1")
		expect(opt0.getAttribute("aria-selected")).toBe("false")
		expect(opt0.getAttribute("id")).toBe(itemA.itemId)

		const opt0Span = opt0.children[0] as MockElement
		const opt0Check = opt0.children[1] as MockElement
		expect(opt0Span.tagName).toBe("SPAN")
		expect(opt0Check.classList.contains("br:icon")).toBe(true)
		expect(opt0Check.getAttribute("aria-hidden")).toBe("true")
		expect(combo.searchInput).toBeUndefined()
	})

	it("applies reactive variant, size, disabled, required, ariaInvalid, and leading slot", () => {
		const variant = new State<BrComboBoxVariant>("outlined")
		const size = new State<BrComboBoxSize>("small")
		const disabled = new State(false)
		const required = new State(true)
		const ariaInvalid = new State(false)
		const leading = new State<BrComponent<any> | undefined>(new BrIcon(FilterList))

		const combo = new BrComboBox({
			variant,
			size,
			disabled,
			required,
			ariaInvalid,
			leading,
		}, [
			new BrComboBoxItem({ value: "one" }, ["One"]),
		])

		const el = combo.element() as unknown as MockElement
		const trigger = combo.trigger as unknown as MockElement

		expect(el.getAttribute("br:variant")).toBe("outlined")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(trigger.disabled).toBe(false)
		expect(trigger.getAttribute("aria-required")).toBe("true")
		expect(trigger.getAttribute("aria-invalid")).toBeNull()
		expect(trigger.children.length).toBe(3)
		expect((trigger.children[0] as MockElement).tagName).toBe("SPAN")

		variant.set("transparent")
		size.set("large")
		disabled.set(true)
		required.set(false)
		ariaInvalid.set(true)
		leading.set(undefined)

		expect(el.getAttribute("br:variant")).toBe("transparent")
		expect(el.getAttribute("br:size")).toBe("large")
		expect(trigger.disabled).toBe(true)
		expect(trigger.getAttribute("aria-required")).toBeNull()
		expect(trigger.getAttribute("aria-invalid")).toBe("true")
		expect(trigger.children.length).toBe(2)

		variant.set("bogus" as unknown as BrComboBoxVariant)
		size.set("huge" as unknown as BrComboBoxSize)
		expect(el.getAttribute("br:variant")).toBe("tonal")
		expect(el.getAttribute("br:size")).toBe("medium")
	})

	it(
		"renders placeholder, auto textContent label, explicit label, and renderSelected",
		() => {
			const placeholder = new State("Choose option...")
			const itemLabel = new State<string | undefined>(undefined)
			const value = new State<string | undefined>(undefined)
			const slotText = new State("Initial Custom")
			let customRemoved = false

			const item1 = new BrComboBoxItem({
				value: "dash",
				label: itemLabel,
			}, [new BrIcon(Home), "Dashboard"])
			const item2 = new BrComboBoxItem({
				value: "settings",
			}, ["Settings"])

			const combo = new BrComboBox({
				value,
				placeholder,
			}, [item1, item2])
			combo.element()
			const trigger = combo.trigger as unknown as MockElement
		const valueSpan = trigger.children[0] as MockElement

		expect(valueSpan.getAttribute("br:placeholder")).toBe("")
		expect(valueSpan.textContent).toBe("Choose option...")

		placeholder.set("Select item...")
		expect(valueSpan.textContent).toBe("Select item...")

		// Auto-extracted textContent excludes SVG icon text
		value.set("dash")
		expect(valueSpan.getAttribute("br:placeholder")).toBeNull()
		expect(valueSpan.textContent).toBe("Dashboard")

		// Reactive explicit label overrides textContent
		itemLabel.set("Main Dashboard")
		expect(valueSpan.textContent).toBe("Main Dashboard")

		// Custom renderSelected mounts reactive children and cleans up when replaced
		const customCombo = new BrComboBox({
			value: "1",
			renderSelected: (item) => [
				new BrElement("span", {
					onRemove: () => {
						if (item.value === "1") {
							customRemoved = true
						}
					},
				}, [(item.value === "1" ? slotText : item.label)]),
			],
		}, [
			new BrComboBoxItem({ value: "1" }, ["One"]),
			new BrComboBoxItem({ value: "2" }, ["Two"]),
		])
		const customEl = customCombo.element() as unknown as MockElement
		const customValueSpan = (customCombo.trigger as unknown as MockElement)
			.children[0] as MockElement
		expect(customValueSpan.textContent).toBe("Initial Custom")

		slotText.set("Updated Custom")
		expect(customValueSpan.textContent).toBe("Updated Custom")

		customCombo.value = "2"
		expect(customRemoved).toBe(true)
		expect(customValueSpan.textContent).toBe("Two")
		expect(customEl.tagName).toBe("DIV")
	})

	it(
		"opens/closes via methods, trigger click, reopen guard, reactive open, and width",
		() => {
		const open = new State(false)
		const disabled = new State(false)
		const combo = new BrComboBox({
			open,
			disabled,
		}, [
			new BrComboBoxItem({ value: "a" }, ["Alpha"]),
			new BrComboBoxItem({ value: "b" }, ["Beta"]),
		])

		const el = combo.element() as unknown as MockElement
		const trigger = combo.trigger as unknown as MockElement
		setRect(trigger, 40, 60, 240, 32)
		document.body.append(el as unknown as Node)

		// Open via method
		combo.open()
		expect(combo.isOpen).toBe(true)
		expect(open.value).toBe(true)
		expect(trigger.getAttribute("aria-expanded")).toBe("true")
		expect(
			(combo.popover!.popoverElement as unknown as MockElement)
				.style.getPropertyValue(BrPopover.CSSVars.MinWidth)
		).toBe("240px")

		// Reopen-bounce guard: pointerdown while open -> native light-dismiss -> mouse click stays closed
		trigger.dispatchEvent({ type: "pointerdown", button: 0 })
		combo.popover!.close()
		expect(combo.isOpen).toBe(false)
		trigger.dispatchEvent({ type: "click", detail: 1 })
		expect(combo.isOpen).toBe(false)

		// Subsequent normal click opens
		trigger.dispatchEvent({ type: "pointerdown", button: 0 })
		trigger.dispatchEvent({ type: "click", detail: 1 })
		expect(combo.isOpen).toBe(true)

		// Window resize updates --br-popover-min-width while open
		setRect(trigger, 40, 60, 320, 32)
		;(window as unknown as { dispatchEvent: (e: { type: string }) => void })
			.dispatchEvent({ type: "resize" })
		expect(
			(combo.popover!.popoverElement as unknown as MockElement)
				.style.getPropertyValue(BrPopover.CSSVars.MinWidth)
		).toBe("320px")

		// Side-positioned BrComboBox does not force trigger width via --br-popover-min-width
		const sideCombo = new BrComboBox({
			position: BrPopover.Position.RightCenterToBottom,
		}, [
			new BrComboBoxItem({ value: "x" }, ["X"]),
		])
		const sideEl = sideCombo.element() as unknown as MockElement
		setRect(sideCombo.trigger as unknown as MockElement, 40, 60, 260, 32)
		document.body.append(sideEl as unknown as Node)
		sideCombo.open()
		expect(
			(sideCombo.popover!.popoverElement as unknown as MockElement)
				.style.getPropertyValue(BrPopover.CSSVars.MinWidth)
		).toBe("")
		sideCombo.remove()

		// Becoming disabled closes immediately and blocks reopen
		disabled.set(true)
		expect(combo.isOpen).toBe(false)
		expect(open.value).toBe(false)

		combo.open()
		expect(combo.isOpen).toBe(false)
		expect(combo.toggle(true)).toBe(false)

		disabled.set(false)
		open.set(true)
		expect(combo.isOpen).toBe(true)
		combo.close()
		expect(combo.isOpen).toBe(false)
		expect(open.value).toBe(false)
	})

	it(
		"handles selection, disabled options, reactive value, hidden input, and change",
		() => {
		const pre = new BrComboBox({ value: "1", name: "choice" }, [
			new BrComboBoxItem({ value: "1" }, ["First"]),
			new BrComboBoxItem({ value: "2" }, ["Second"]),
		])
		expect(pre.value).toBe("1")
		expect(pre.name).toBe("choice")
		pre.value = "2"
		expect(pre.value).toBe("2")
		expect((pre.element().children[1] as unknown as MockElement).value).toBe("2")

		const value = new State<string | undefined>("a")
		const name = new State<string | undefined>("fruit")
		const disabled = new State(false)
		const onChanges: (string | undefined)[] = []
		const domChanges: string[] = []

		const itemA = new BrComboBoxItem({ value: "a" }, ["Apple"])
		const itemB = new BrComboBoxItem({ value: "b", disabled: true }, ["Banana"])
		const itemC = new BrComboBoxItem({ value: "c" }, ["Cherry"])

		const combo: BrComboBox<string> = new BrComboBox({
			value,
			name,
			disabled,
			onChange: (v) => onChanges.push(v),
			events: {
				change: () => domChanges.push(combo.value ?? ""),
			},
		}, [itemA, itemB, itemC])

		const el = combo.element() as unknown as MockElement
		document.body.append(el as unknown as Node)

		const hidden = findFirst(el, n => n.tagName === "INPUT" && n.getAttribute("type") === "hidden")!
		expect(hidden).toBeDefined()
		expect(hidden.getAttribute("name")).toBe("fruit")
		expect(hidden.value).toBe("a")
		expect(itemA.selected).toBe(true)
		expect(combo.selectedItem).toBe(itemA)

		combo.open()
		// Clicking disabled option is ignored
		;(itemB.element() as unknown as MockElement).dispatchEvent({ type: "click" })
		expect(combo.value).toBe("a")
		expect(combo.isOpen).toBe(true)
		expect(onChanges).toEqual([])

		// Clicking enabled option selects it, closes popover, focuses trigger, and emits change
		;(itemC.element() as unknown as MockElement).dispatchEvent({ type: "click" })
		expect(combo.value).toBe("c")
		expect(value.value).toBe("c")
		expect(combo.isOpen).toBe(false)
		expect(itemA.selected).toBe(false)
		expect(itemC.selected).toBe(true)
		expect(hidden.value).toBe("c")
		expect((combo.trigger as unknown as MockElement).focusCalls).toBe(1)
		expect(onChanges).toEqual(["c"])
		expect(domChanges).toEqual(["c"])

		// Clicking already-selected option closes without duplicate change emission
		combo.open()
		;(itemC.element() as unknown as MockElement).dispatchEvent({ type: "click" })
		expect(combo.isOpen).toBe(false)
		expect(onChanges).toEqual(["c"])

		// Programmatic updates sync hidden input without firing user change
		value.set("a")
		expect(hidden.value).toBe("a")
		expect(onChanges).toEqual(["c"])

		disabled.set(true)
		expect(hidden.disabled).toBe(true)

		// Clearing name removes hidden input
		name.set("")
		expect(findFirst(el, n => n.tagName === "INPUT")).toBeUndefined()
		expect(combo.name).toBe("")
	})

	it("supports full non-searchable keyboard navigation and type-ahead", () => {
		vi.useFakeTimers()

		const itemA = new BrComboBoxItem({ value: "apple" }, ["Apple"])
		const itemB = new BrComboBoxItem({ value: "apricot", disabled: true }, ["Apricot"])
		const itemC = new BrComboBoxItem({ value: "banana" }, ["Banana"])
		const itemD = new BrComboBoxItem({ value: "blueberry" }, ["Blueberry"])
		const itemE = new BrComboBoxItem({ value: "cherry" }, ["Cherry"])

		const combo = new BrComboBox({
			placeholder: "Fruit",
		}, [itemA, itemB, itemC, itemD, itemE])
		const el = combo.element() as unknown as MockElement
		const trigger = combo.trigger as unknown as MockElement
		document.body.append(el as unknown as Node)

		// Closed ArrowDown opens and highlights first enabled item
		dispatchKey(trigger, "ArrowDown")
		expect(combo.isOpen).toBe(true)
		expect(itemA.active).toBe(true)
		expect(trigger.getAttribute("aria-activedescendant")).toBe(itemA.itemId)

		// ArrowDown skips disabled itemB and moves to itemC
		dispatchKey(trigger, "ArrowDown")
		expect(itemA.active).toBe(false)
		expect(itemC.active).toBe(true)

		// End jumps to last enabled item, ArrowDown wraps to first
		dispatchKey(trigger, "End")
		expect(itemE.active).toBe(true)
		dispatchKey(trigger, "ArrowDown")
		expect(itemA.active).toBe(true)

		// ArrowUp wraps to last enabled item, Home jumps to first
		dispatchKey(trigger, "ArrowUp")
		expect(itemE.active).toBe(true)
		dispatchKey(trigger, "Home")
		expect(itemA.active).toBe(true)

		// PageDown / PageUp clamp within bounds
		dispatchKey(trigger, "PageDown")
		expect(itemE.active).toBe(true)
		dispatchKey(trigger, "PageUp")
		expect(itemA.active).toBe(true)

		// Escape closes without selecting, stops propagation, and restores trigger focus
		const escEv = dispatchKey(trigger, "Escape")
		expect(escEv.defaultPrevented).toBe(true)
		expect(combo.isOpen).toBe(false)
		expect(combo.value).toBeUndefined()
		expect(trigger.focusCalls).toBe(1)

		// Closed ArrowUp opens and highlights last enabled item (when none selected)
		dispatchKey(trigger, "ArrowUp")
		expect(combo.isOpen).toBe(true)
		expect(itemE.active).toBe(true)

		// Type-ahead multi-char prefix and repeated char cycling + 500ms reset
		dispatchKey(trigger, "b")
		expect(itemC.active).toBe(true) // Banana
		dispatchKey(trigger, "l")
		expect(itemD.active).toBe(true) // Blueberry
		dispatchKey(trigger, " ")
		expect(combo.isOpen).toBe(true) // Space extends buffer while buffer active

		vi.advanceTimersByTime(550)
		// Buffer cleared; repeated 'b' cycles Banana -> Blueberry -> Banana
		dispatchKey(trigger, "b")
		expect(itemC.active).toBe(true)
		dispatchKey(trigger, "b")
		expect(itemD.active).toBe(true)

		// Enter selects active item and focuses trigger
		dispatchKey(trigger, "Enter")
		expect(combo.value).toBe("blueberry")
		expect(combo.isOpen).toBe(false)

		// Closed Space opens and highlights selected item
		dispatchKey(trigger, " ")
		expect(combo.isOpen).toBe(true)
		expect(itemD.active).toBe(true)

		// Alt+ArrowUp selects active and closes
		dispatchKey(trigger, "ArrowDown")
		expect(itemE.active).toBe(true)
		dispatchKey(trigger, "ArrowUp", { altKey: true })
		expect(combo.value).toBe("cherry")
		expect(combo.isOpen).toBe(false)

		// Closed printable char opens and highlights type-ahead match
		dispatchKey(trigger, "a")
		expect(combo.isOpen).toBe(true)
		expect(itemA.active).toBe(true)

		// Tab closes without preventDefault
		const tabEv = dispatchKey(trigger, "Tab")
		expect(tabEv.defaultPrevented).toBe(false)
		expect(combo.isOpen).toBe(false)
	})

	it(
		"supports searchable popover BrInput, keyboard flow, filtering, groups, and empty",
		() => {
		const searchQuery = new State("")
		const searchable = new State(true)
		const item1 = new BrComboBoxItem({
			value: "jkt",
			keywords: ["indonesia", "asia"],
		}, ["Jakarta"])
		const item2 = new BrComboBoxItem({
			value: "tyo",
			keywords: ["japan", "asia"],
		}, ["Tokyo"])
		const item3 = new BrComboBoxItem({
			value: "lon",
			keywords: ["uk", "europe"],
		}, ["London"])

		const groupAsia = new BrComboBoxGroup("Asia", {}, [item1, item2])
		const groupEurope = new BrComboBoxGroup("Europe", {}, [item3])

		const combo = new BrComboBox({
			searchable,
			searchQuery,
			searchPlaceholder: "Type city...",
			emptyText: "Nothing matches",
		}, [groupAsia, groupEurope])

		const el = combo.element() as unknown as MockElement
		const trigger = combo.trigger as unknown as MockElement
		document.body.append(el as unknown as Node)

		// Open via click mounts and focuses search input and sets aria-activedescendant on it
		trigger.dispatchEvent({ type: "click", detail: 1 })
		expect(combo.isOpen).toBe(true)

		const searchInputComp = combo.searchInput!
		expect(searchInputComp).toBeDefined()
		const searchInput = searchInputComp.input as unknown as MockElement
		expect(searchInput.getAttribute("role")).toBe("combobox")
		expect(searchInput.getAttribute("aria-autocomplete")).toBe("list")
		expect(searchInput.getAttribute("placeholder")).toBe("Type city...")
		expect(searchInput.focusCalls).toBe(1)
		expect(searchInput.getAttribute("aria-activedescendant")).toBe(item1.itemId)
		expect(trigger.getAttribute("aria-activedescendant")).toBeNull()

		// Home/End work normally inside search input when query is non-empty
		searchInput.value = "japan"
		searchInput.dispatchEvent({ type: "input" })
		expect(searchQuery.value).toBe("japan")
		expect(item1.element().getAttribute("hidden")).toBe("")
		expect(item2.element().getAttribute("hidden")).toBeNull()
		expect(item3.element().getAttribute("hidden")).toBe("")
		expect(groupAsia.element().getAttribute("hidden")).toBeNull()
		expect(groupEurope.element().getAttribute("hidden")).toBe("")
		expect(item2.active).toBe(true)

		const homeWhileTyped = dispatchKey(searchInput, "Home")
		expect(homeWhileTyped.defaultPrevented).toBe(false)

		// Clear search button appears when query is non-empty and resets query
		const clearBtn = findFirst(
			searchInputComp.element() as unknown as MockElement,
			n => n.tagName === "BUTTON" && n.getAttribute("aria-label") === "Clear search"
		)!
		expect(clearBtn).toBeDefined()
		clearBtn.dispatchEvent({ type: "click" })
		expect(searchQuery.value).toBe("")
		expect(item1.element().getAttribute("hidden")).toBeNull()
		expect(groupEurope.element().getAttribute("hidden")).toBeNull()

		// Home/End jump when query is empty
		const homeWhenEmpty = dispatchKey(searchInput, "End")
		expect(homeWhenEmpty.defaultPrevented).toBe(true)
		expect(item3.active).toBe(true)

		// Empty query shows status element
		searchQuery.set("zzzzz")
		const emptyEl = findFirst(
			combo.popover!.popoverElement as unknown as MockElement,
			n => n.getAttribute("role") === "status"
		)!
		expect(emptyEl.textContent).toBe("Nothing matches")
		expect(emptyEl.getAttribute("hidden")).toBeNull()

		// Escape closes, clears searchQuery, unhides items, and returns focus to trigger
		dispatchKey(searchInput, "Escape")
		expect(combo.isOpen).toBe(false)
		expect(searchQuery.value).toBe("")
		expect(item1.element().getAttribute("hidden")).toBeNull()
		expect(emptyEl.getAttribute("hidden")).toBe("")
		expect(trigger.focusCalls).toBe(1)

		// Printable char on closed trigger opens popover and seeds search query
		dispatchKey(trigger, "l")
		expect(combo.isOpen).toBe(true)
		expect(searchQuery.value).toBe("l")
		expect(item3.active).toBe(true)

		// Enter on search input selects highlighted match and closes
		dispatchKey(combo.searchInput!.input as unknown as MockElement, "Enter")
		expect(combo.value).toBe("lon")
		expect(combo.isOpen).toBe(false)

		// Tab inside open searchable popover restores focus to trigger and closes
		combo.open()
		const tabEv = dispatchKey(combo.searchInput!.input as unknown as MockElement, "Tab")
		expect(tabEv.defaultPrevented).toBe(false)
		expect(combo.isOpen).toBe(false)
		expect(trigger.focusCalls).toBe(3)

		// Toggling searchable reactively removes search input without unmounting listbox
		searchable.set(false)
		expect(combo.searchInput).toBeUndefined()
		expect(combo.items.length).toBe(3)
	})

	it("supports custom filter predicate, dynamic BrFor/State items, and clean remove/reopen", () => {
		const list = new State([
			{ id: "us", label: "United States" },
			{ id: "id", label: "Indonesia" },
		])
		const value = new State<string | undefined>("us")
		const open = new State(false)
		let childRemoved = false

		const combo = new BrComboBox({
			value,
			open,
			searchable: true,
			filter: (item, q) => item.value.startsWith(q.toLowerCase()),
		}, [
			new BrFor(list, { key: entry => entry.id }, (entry) => (
				new BrComboBoxItem({
					value: State.computed(() => entry.value.id),
					onRemove: () => {
						if (entry.value.id === "us") {
							childRemoved = true
						}
					},
				}, [
					(State.computed(() => entry.value.label)),
				])
			)),
		])

		const el1 = combo.element() as unknown as MockElement
		document.body.append(el1 as unknown as Node)
		expect(combo.items.length).toBe(2)
		expect((combo.trigger!.children[0] as unknown as MockElement).textContent)
			.toBe("United States")

		// Dynamic BrFor addition works when opening
		list.set([
			{ id: "us", label: "United States" },
			{ id: "id", label: "Indonesia" },
			{ id: "jp", label: "Japan" },
		])
		expect(combo.items.length).toBe(3)

		combo.open()
		expect(combo.isOpen).toBe(true)
		combo.searchInput!.value = "jp"
		;(combo.searchInput!.input as unknown as MockElement).dispatchEvent({ type: "input" })
		expect(combo.items[0]!.element().getAttribute("hidden")).toBe("")
		expect(combo.items[2]!.element().getAttribute("hidden")).toBeNull()

		// Pointermove activates hovered option
		;(combo.items[2]!.element() as unknown as MockElement).dispatchEvent({
			type: "pointermove",
		})
		expect(combo.items[2]!.active).toBe(true)

		// Teardown preserves external open/value States and detaches listeners
		combo.remove()
		expect(el1.removed).toBe(true)
		expect(childRemoved).toBe(true)
		expect(combo.trigger).toBeUndefined()
		expect(combo.popover).toBeUndefined()
		expect(combo.searchInput).toBeUndefined()
		expect(combo.isOpen).toBe(false)
		expect(open.value).toBe(true)
		expect(value.value).toBe("us")

		// Reopening the same instance creates a fresh DOM subtree cleanly
		open.set(false)
		value.set("jp")
		const el2 = combo.element() as unknown as MockElement
		expect(el2).not.toBe(el1)
		document.body.append(el2 as unknown as Node)
		expect((combo.trigger!.children[0] as unknown as MockElement).textContent).toBe("Japan")
	})

	it("cleans up reactive children State<BrComponent[]> cleanly", () => {
		const items = new State<ComponentChildren>([
			new BrComboBoxItem({ value: "1" }, ["One"]),
		])
		const combo = new BrComboBox({ value: "1" }, items)
		combo.element()
		expect(combo.items.length).toBe(1)

		items.set([
			new BrComboBoxItem({ value: "2" }, ["Two"]),
			new BrComboBoxItem({ value: "3" }, ["Three"]),
		])
		expect(combo.items.length).toBe(2)
		expect((combo.trigger!.children[0] as unknown as MockElement).textContent).toBe("1")

		combo.value = "2"
		expect((combo.trigger!.children[0] as unknown as MockElement).textContent).toBe("Two")
	})

	it("extends BrElement across BrComboBox, BrComboBoxItem, and BrComboBoxGroup with parts", () => {
		const triggerClass = new State<string | undefined>("cb-trigger-a")
		const item = new BrComboBoxItem({
			value: "apple",
			className: "item-btn",
			attributes: { "data-item": "apple" },
			parts: {
				content: { className: "item-content" },
			},
		}, ["Apple"])

		const group = new BrComboBoxGroup("Fruits", {
			id: "fruit-group",
			className: "group-wrap",
			parts: {
				heading: { className: "group-head" },
				body: { className: "group-body" },
			},
		}, [item])

		const combo = new BrComboBox({
			id: "fruit-select",
			name: "fruit",
			className: "combo-wrap",
			attributes: { "data-combo": "fruit" },
			leading: new BrIcon(FilterList),
			parts: {
				trigger: { className: triggerClass, attributes: { "data-part": "trigger" } },
				leading: { className: "combo-lead" },
				value: { className: "combo-value" },
				listbox: { className: "combo-listbox" },
				empty: { className: "combo-empty" },
				hiddenInput: { className: "combo-hidden" },
			},
		}, [group])

		expect(combo).toBeInstanceOf(BrElement)
		expect(group).toBeInstanceOf(BrElement)
		expect(item).toBeInstanceOf(BrElement)

		const el = combo.element() as unknown as MockElement
		expect(combo.items[0]).toBe(item)
		expect(el.classList.contains("br:combobox")).toBe(true)
		expect(el.classList.contains("combo-wrap")).toBe(true)
		expect(el.getAttribute("data-combo")).toBe("fruit")
		expect(el.getAttribute("id")).toBeNull()

		const trigger = combo.trigger as unknown as MockElement
		const leadingEl = trigger.children[0] as MockElement
		const valueEl = trigger.children[1] as MockElement
		const hiddenEl = findFirst(el, n => n.tagName === "INPUT" && n.type === "hidden")!
		expect(trigger.getAttribute("id")).toBe("fruit-select")
		expect(trigger.classList.contains("cb-trigger-a")).toBe(true)
		expect(trigger.getAttribute("data-part")).toBe("trigger")
		expect(leadingEl.classList.contains("combo-lead")).toBe(true)
		expect(valueEl.classList.contains("combo-value")).toBe(true)
		expect(hiddenEl.classList.contains("combo-hidden")).toBe(true)

		document.body.append(el as unknown as Node)
		combo.open()
		const popEl = combo.popover!.popoverElement as unknown as MockElement
		const listboxEl = findFirst(popEl, n => n.getAttribute("role") === "listbox")!
		const emptyEl = findFirst(popEl, n => n.tagName === "P")!
		expect(listboxEl.classList.contains("combo-listbox")).toBe(true)
		expect(emptyEl.classList.contains("combo-empty")).toBe(true)

		const groupEl = group.element() as unknown as MockElement
		expect(groupEl.getAttribute("id")).toBe("fruit-group")
		expect(groupEl.classList.contains("group-wrap")).toBe(true)
		expect((groupEl.children[0] as MockElement).classList.contains("group-head")).toBe(true)
		expect((groupEl.children[1] as MockElement).classList.contains("group-body")).toBe(true)

		const itemEl = combo.items[0]!.element() as unknown as MockElement
		expect(itemEl.classList.contains("br:button")).toBe(true)
		expect(itemEl.classList.contains("item-btn")).toBe(true)
		expect(itemEl.getAttribute("data-item")).toBe("apple")
		expect((itemEl.children[0] as MockElement).classList.contains("item-content")).toBe(true)

		triggerClass.set("cb-trigger-b")
		expect(trigger.classList.contains("cb-trigger-b")).toBe(true)

		combo.remove()
		triggerClass.set("after-remove")
		expect(trigger.classList.contains("after-remove")).toBe(false)

		combo.element()
		expect((combo.trigger as unknown as MockElement).classList.contains("after-remove")).toBe(true)
		combo.remove()
	})

	it("scales search input and options to medium for medium/large and small for small", () => {
		const size = new State<BrComboBoxSize>("small")
		const list = new State([{ id: "one", label: "One" }])

		const combo = new BrComboBox({
			size,
			searchable: true,
		}, [
			new BrFor(list, { key: entry => entry.id }, (entry) => (
				new BrComboBoxItem({ value: entry.value.id }, [entry.value.label])
			)),
		])

		const el = combo.element() as unknown as MockElement
		document.body.append(el as unknown as Node)
		combo.open()
		const searchEl = combo.searchInput!.element() as unknown as MockElement
		const optionSize = (idx: number) => (
			(combo.items[idx]!.element() as unknown as MockElement).getAttribute("br:size")
		)

		expect(el.getAttribute("br:size")).toBe("small")
		expect(searchEl.getAttribute("br:size")).toBe("small")
		expect(optionSize(0)).toBe("small")

		size.set("large")
		expect(el.getAttribute("br:size")).toBe("large")
		expect(searchEl.getAttribute("br:size")).toBe("medium")
		expect(optionSize(0)).toBe("medium")

		// Dynamic items added while large/medium inherit medium
		list.set([
			{ id: "one", label: "One" },
			{ id: "two", label: "Two" },
		])
		expect(optionSize(1)).toBe("medium")

		size.set("medium")
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(searchEl.getAttribute("br:size")).toBe("medium")
		expect(optionSize(0)).toBe("medium")
		expect(optionSize(1)).toBe("medium")

		size.set("small")
		expect(el.getAttribute("br:size")).toBe("small")
		expect(searchEl.getAttribute("br:size")).toBe("small")
		expect(optionSize(0)).toBe("small")
		expect(optionSize(1)).toBe("small")

		// Invalid size falls back to medium for trigger and popover controls
		size.set("huge" as unknown as BrComboBoxSize)
		expect(el.getAttribute("br:size")).toBe("medium")
		expect(searchEl.getAttribute("br:size")).toBe("medium")
		expect(optionSize(0)).toBe("medium")
		expect(optionSize(1)).toBe("medium")
	})
})
