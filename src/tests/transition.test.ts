import { beforeEach, describe, expect, it } from "vitest"
import type { ComponentChild } from "../components/_utils"
import type { MockComment, MockElement } from "./_mock-dom"
import "./_mock-dom"
import { BrComponent } from "../components/component/component"
import { BrElement } from "../components/element/element"
import { BrTransition } from "../components/transition/transition"
import { State } from "../utils/state"

type _DeferredAnim = {
	finished: Promise<void>
	resolve : () => void
	cancel  : () => void
	cancelled: boolean
}

function _createDeferredAnim(): _DeferredAnim {
	let resolve!: () => void
	const finished = new Promise<void>((res) => {
		resolve = res
	})
	const anim: _DeferredAnim = {
		finished,
		resolve,
		cancelled: false,
		cancel: () => {
			anim.cancelled = true
		},
	}
	return anim
}

async function _flushMicrotasks(turns = 4): Promise<void> {
	for (let i = 0; i < turns; i++) {
		await Promise.resolve()
	}
}

describe("BrTransition", () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it("renders comment-anchored markers, toggles conditional `when`, and preserves siblings", () => {
		const show = new State(false)
		let factoryCalls = 0
		let removeCalls = 0

		const tr = new BrTransition({
			when: show,
			label: "  panel-tr  ",
		}, () => {
			factoryCalls++
			return [
				new BrElement("div", {
					onRemove: () => {
						removeCalls++
					},
				}, [`Panel #${factoryCalls}`]),
			]
		})

		expect(factoryCalls).toBe(0)

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		const lead = document.createTextNode("[")
		const trail = document.createTextNode("]")
		hostEl.append(lead, tr.element(), trail)

		expect((tr.startMarker as unknown as MockComment).data).toBe("panel-tr")
		expect((tr.endMarker as unknown as MockComment).data).toBe("/panel-tr")
		expect(factoryCalls).toBe(0)
		expect(host.textContent).toBe("[]")

		show.set(true)
		expect(factoryCalls).toBe(1)
		expect(host.textContent).toBe("[Panel #1]")
		expect(host.children[0]).toBe(lead)
		expect(host.children[host.children.length - 1]).toBe(trail)

		show.set(false)
		expect(removeCalls).toBe(1)
		expect(host.textContent).toBe("[]")

		tr.remove()
		expect(tr.startMarker).toBeUndefined()
		expect(tr.endMarker).toBeUndefined()
	})

	it("waits for running animations before unmounting leaving branch", async () => {
		const show = new State(true)
		let activeEl: MockElement | undefined
		let removed = false
		let leaveAnim: _DeferredAnim | undefined

		const tr = new BrTransition({
			when: show,
			preset: BrTransition.Preset.Fade,
			onBeforeLeave: (el) => {
				activeEl = el as unknown as MockElement
				leaveAnim = _createDeferredAnim()
				activeEl.animations = [leaveAnim]
			},
		}, () => [
			new BrElement("div", {
				onRemove: () => {
					removed = true
				},
			}, ["Hello"]),
		])

		const hostEl = document.createElement("div")
		const host = hostEl as unknown as MockElement
		document.body.append(hostEl)
		hostEl.append(tr.element())
		expect(host.textContent).toBe("Hello")

		show.set(false)
		// Still in DOM while leave animation is running
		expect(removed).toBe(false)
		expect(host.textContent).toBe("Hello")
		expect(activeEl?.getAttribute(BrTransition.Attributes.Transition)).toBe("fade")
		expect(activeEl?.getAttribute(BrTransition.Attributes.Phase)).toBe("leave-active")

		activeEl!.animations = []
		leaveAnim!.resolve()
		await _flushMicrotasks()

		expect(removed).toBe(true)
		expect(host.textContent).toBe("")
		tr.remove()
	})

	it("coordinates branch switches in simultaneous, out-in, and in-out modes", async () => {
		// 1. out-in: waits for old branch leave before mounting new branch
		const step = new State("A")
		let leaveAnim: _DeferredAnim | undefined
		const mountedOrder: string[] = []

		const outIn = new BrTransition({
			key: step,
			mode: BrTransition.Mode.OutIn,
			onBeforeLeave: (el) => {
				leaveAnim = _createDeferredAnim()
				;(el as unknown as MockElement).animations = [leaveAnim]
			},
		}, () => {
			const label = step.value
			mountedOrder.push(label)
			return [new BrElement("span", {}, [label])]
		})

		const hostA = document.createElement("div")
		document.body.append(hostA)
		hostA.append(outIn.element())
		expect(hostA.textContent).toBe("A")
		expect(mountedOrder).toEqual(["A"])

		step.set("B")
		// B must not be mounted until A finishes leaving
		expect(mountedOrder).toEqual(["A"])
		expect(hostA.textContent).toBe("A")

		leaveAnim!.resolve()
		await _flushMicrotasks()
		expect(mountedOrder).toEqual(["A", "B"])
		expect(hostA.textContent).toBe("B")
		outIn.remove()

		// 2. in-out: mounts and enters new branch first, then leaves old branch
		const view = new State("One")
		let enterAnim: _DeferredAnim | undefined
		let leftOld = false

		const inOut = new BrTransition({
			key: view,
			mode: BrTransition.Mode.InOut,
			onBeforeEnter: (el) => {
				enterAnim = _createDeferredAnim()
				;(el as unknown as MockElement).animations = [enterAnim]
			},
			onAfterLeave: () => {
				leftOld = true
			},
		}, () => [new BrElement("span", {}, [view.value])])

		const hostB = document.createElement("div")
		document.body.append(hostB)
		hostB.append(inOut.element())
		expect(hostB.textContent).toBe("One")

		view.set("Two")
		// Both One and Two are present while Two is entering; One hasn't left yet
		expect(hostB.textContent).toBe("OneTwo")
		expect(leftOld).toBe(false)

		enterAnim!.resolve()
		await _flushMicrotasks()
		expect(leftOld).toBe(true)
		expect(hostB.textContent).toBe("Two")
		inOut.remove()

		// 3. simultaneous: both present while leaving anim runs
		const tab = new State("X")
		let simLeave: _DeferredAnim | undefined

		const sim = new BrTransition({
			key: tab,
			mode: BrTransition.Mode.Simultaneous,
			onBeforeLeave: (el) => {
				simLeave = _createDeferredAnim()
				;(el as unknown as MockElement).animations = [simLeave]
			},
		}, () => [new BrElement("span", {}, [tab.value])])

		const hostC = document.createElement("div")
		document.body.append(hostC)
		hostC.append(sim.element())
		tab.set("Y")
		expect(hostC.textContent).toBe("XY")

		simLeave!.resolve()
		await _flushMicrotasks()
		expect(hostC.textContent).toBe("Y")
		sim.remove()
	})

	it("supports reactive fallback and reactive single-child State swaps", () => {
		const loggedIn = new State(false)
		const withFallback = new BrTransition({
			when: loggedIn,
			fallback: () => [new BrElement("p", {}, ["Guest"])],
		}, () => [new BrElement("p", {}, ["Member"])])

		const hostA = document.createElement("div")
		hostA.append(withFallback.element())
		expect(hostA.textContent).toBe("Guest")

		loggedIn.set(true)
		expect(hostA.textContent).toBe("Member")

		loggedIn.set(false)
		expect(hostA.textContent).toBe("Guest")
		withFallback.remove()

		// Reactive single child State
		const active = new State<ComponentChild>(new BrElement("div", {}, ["First"]))
		const swaps: string[] = []
		const reactiveTr = new BrTransition({
			onAfterEnter: (el) => {
				swaps.push(`enter:${el.textContent}`)
			},
			onAfterLeave: (el) => {
				swaps.push(`leave:${el.textContent}`)
			},
		}, active)

		const hostB = document.createElement("div")
		hostB.append(reactiveTr.element())
		expect(hostB.textContent).toBe("First")
		expect(swaps).toEqual([])

		active.set(new BrElement("div", {}, ["Second"]))
		expect(hostB.textContent).toBe("Second")
		expect(swaps).toEqual(["leave:First", "enter:Second"])

		active.set(null)
		expect(hostB.textContent).toBe("")
		expect(swaps).toEqual(["leave:First", "enter:Second", "leave:Second"])
		reactiveTr.remove()
	})

	it("respects `appear` on initial mount", async () => {
		const events: string[] = []
		const noAppear = new BrTransition({
			appear: false,
			onBeforeEnter: () => events.push("no-appear"),
		}, [new BrElement("div", {}, ["Static"])])

		const hostA = document.createElement("div")
		document.body.append(hostA)
		hostA.append(noAppear.element())
		await _flushMicrotasks()
		expect(events).toEqual([])
		noAppear.remove()

		const withAppear = new BrTransition({
			appear: true,
			onBeforeEnter: () => events.push("before"),
			onAfterEnter: () => events.push("after"),
		}, [new BrElement("div", {}, ["Animated"])])

		const hostB = document.createElement("div")
		document.body.append(hostB)
		hostB.append(withAppear.element())
		await _flushMicrotasks()
		expect(events).toEqual(["before", "after"])
		withAppear.remove()
	})

	it("measures scrollHeight / scrollWidth for collapse preset and restores inline styles", async () => {
		const show = new State(false)
		let enterAnim: _DeferredAnim | undefined
		let leaveAnim: _DeferredAnim | undefined
		let capturedEl: MockElement | undefined

		const tr = new BrTransition({
			when: show,
			preset: BrTransition.Preset.Collapse,
			axis: BrTransition.Axis.Vertical,
			onBeforeEnter: (el) => {
				capturedEl = el as unknown as MockElement
				capturedEl.scrollHeight = 140
				capturedEl.offsetHeight = 140
				enterAnim = _createDeferredAnim()
				capturedEl.animations = [enterAnim]
			},
			onBeforeLeave: (el) => {
				const mock = el as unknown as MockElement
				mock.offsetHeight = 140
				leaveAnim = _createDeferredAnim()
				mock.animations = [leaveAnim]
			},
		}, () => [
			new BrElement("div", { style: { overflow: "auto" } }, ["Accordion content"]),
		])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(tr.element())

		show.set(true)
		expect(capturedEl?.getAttribute(BrTransition.Attributes.Transition)).toBe("collapse")
		expect(capturedEl?.getAttribute(BrTransition.Attributes.Axis)).toBe("vertical")
		expect(capturedEl?.getAttribute(BrTransition.Attributes.Phase)).toBe("enter-active")
		expect(capturedEl?.style.getPropertyValue("overflow")).toBe("hidden")
		expect(capturedEl?.style.getPropertyValue("height")).toBe("140px")

		capturedEl!.animations = []
		enterAnim!.resolve()
		await _flushMicrotasks()

		// Restores original inline styles and removes transition attributes
		expect(capturedEl?.style.getPropertyValue("overflow")).toBe("auto")
		expect(capturedEl?.style.getPropertyValue("height")).toBe("")
		expect(capturedEl?.getAttribute(BrTransition.Attributes.Transition)).toBeNull()
		expect(capturedEl?.getAttribute(BrTransition.Attributes.Axis)).toBeNull()

		// Leave collapse sets height to 0px
		show.set(false)
		expect(capturedEl?.style.getPropertyValue("overflow")).toBe("hidden")
		expect(capturedEl?.style.getPropertyValue("height")).toBe("0px")
		expect(capturedEl?.getAttribute(BrTransition.Attributes.Phase)).toBe("leave-active")

		capturedEl!.animations = []
		leaveAnim!.resolve()
		await _flushMicrotasks()
		expect(host.textContent).toBe("")
		tr.remove()
	})

	it("preserves DOM node with `keepMounted: true` and handles mid-leave interruption", async () => {
		const show = new State(true)
		let mountCount = 0
		let removeCount = 0
		let leaveAnim: _DeferredAnim | undefined
		let nodeRef: MockElement | undefined

		const tr = new BrTransition({
			when: show,
			keepMounted: true,
			onBeforeLeave: (el) => {
				leaveAnim = _createDeferredAnim()
				;(el as unknown as MockElement).animations = [leaveAnim]
			},
		}, () => {
			mountCount++
			return [
				new BrElement("div", {
					onCreate: (el) => {
						nodeRef = el as unknown as MockElement
					},
					onRemove: () => {
						removeCount++
					},
				}, ["Stateful"]),
			]
		})

		const host = document.createElement("div")
		document.body.append(host)
		host.append(tr.element())
		const firstNode = nodeRef
		expect(mountCount).toBe(1)
		expect(firstNode?.getAttribute("hidden")).toBeNull()

		// Complete leave -> hidden attribute set, NOT unmounted
		show.set(false)
		firstNode!.animations = []
		leaveAnim!.resolve()
		await _flushMicrotasks()

		expect(removeCount).toBe(0)
		expect(firstNode?.getAttribute("hidden")).toBe("")

		// Re-open -> removes hidden, reuses exact same DOM node
		show.set(true)
		expect(mountCount).toBe(1)
		expect(firstNode?.getAttribute("hidden")).toBeNull()

		// Interrupt mid-leave: start leaving, then immediately set show = true
		show.set(false)
		const interruptedLeave = leaveAnim!
		show.set(true)
		firstNode!.animations = []
		interruptedLeave.resolve()
		await _flushMicrotasks()

		expect(firstNode?.getAttribute("hidden")).toBeNull()
		expect(removeCount).toBe(0)

		tr.remove()
		expect(removeCount).toBe(1)
	})

	it("supports custom CSS vars, WAAPI/Promise hooks, cancellation, and BrTransition.Default", async () => {
		const show = new State(false)
		let capturedEl: MockElement | undefined
		const customAnim = _createDeferredAnim()
		const log: string[] = []

		const tree = new BrTransition.Default({
			preset: BrTransition.Preset.SlideUp,
			duration: 320,
			delay: "40ms",
			easing: "ease-out",
			distance: "1.5rem",
		}, {}, [
			new BrTransition({
				when: show,
				onBeforeEnter: (el) => {
					capturedEl = el as unknown as MockElement
					log.push("beforeEnter")
				},
				onEnter: () => {
					log.push("enter")
					return customAnim as unknown as Animation
				},
				onAfterEnter: () => {
					log.push("afterEnter")
				},
			}, () => [new BrElement("div", {}, ["Slide"])]),
		])

		const host = document.createElement("div")
		document.body.append(host)
		host.append(tree.element())

		show.set(true)
		expect(log).toEqual(["beforeEnter", "enter"])
		expect(capturedEl?.getAttribute(BrTransition.Attributes.Transition)).toBe("slide-up")
		expect(capturedEl?.style.getPropertyValue("--br-transition-duration")).toBe("320ms")
		expect(capturedEl?.style.getPropertyValue("--br-transition-delay")).toBe("40ms")
		expect(capturedEl?.style.getPropertyValue("--br-transition-distance")).toBe("1.5rem")
		expect(capturedEl?.style.getPropertyValue("transition-timing-function")).toBe("ease-out")

		customAnim.resolve()
		await _flushMicrotasks()
		expect(log).toEqual(["beforeEnter", "enter", "afterEnter"])
		// Inline overrides cleaned up after transition
		expect(capturedEl?.style.getPropertyValue("--br-transition-duration")).toBe("")
		expect(capturedEl?.style.getPropertyValue("transition-timing-function")).toBe("")

		// Test cancellation on remove mid-enter
		const show2 = new State(false)
		const anim2 = _createDeferredAnim()
		let afterEnter2 = false
		const tr2 = new BrTransition({
			when: show2,
			onEnter: () => anim2 as unknown as Animation,
			onAfterEnter: () => {
				afterEnter2 = true
			},
		}, () => [new BrElement("div", {}, ["CancelMe"])])

		host.append(tr2.element())
		show2.set(true)
		tr2.remove()
		expect(anim2.cancelled).toBe(true)
		anim2.resolve()
		await _flushMicrotasks()
		expect(afterEnter2).toBe(false)

		tree.remove()
	})

	it("disposes State.scope cleanups inside branch factories and supports reopen after remove()", () => {
		const show = new State(true)
		const counter = new State(0)
		let effectRuns = 0
		let cleanups = 0

		const tr = new BrTransition({ when: show }, () => {
			State.effect(() => {
				void counter.value
				effectRuns++
			})
			State.onCleanup(() => {
				cleanups++
			})
			return [new BrComponent(() => document.createTextNode("Scoped"))]
		})

		const host = document.createElement("div")
		host.append(tr.element())
		expect(effectRuns).toBe(1)
		expect(cleanups).toBe(0)

		counter.set(1)
		expect(effectRuns).toBe(2)

		show.set(false)
		expect(cleanups).toBe(1)
		counter.set(2)
		expect(effectRuns).toBe(2)

		// Reopen after full remove()
		tr.remove()
		show.set(true)
		host.append(tr.element())
		expect(host.textContent).toBe("Scoped")
		expect(effectRuns).toBe(3)

		tr.remove()
		expect(cleanups).toBe(2)
	})
})
