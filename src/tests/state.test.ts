import { describe, expect, it } from "vitest"
import { State } from "../utils/state"

describe("State", () => {
	it("runs notify() untracked so subscriber reads do not leak into enclosing State.computed()", () => {
		const trigger = new State(true)
		const inner = new State(0)
		let outerRuns = 0

		const outer = State.computed(() => {
			outerRuns++
			return trigger.value ? "on" : "off"
		})

		outer.subscribe(() => {
			void inner.value
		}, true)

		expect(outerRuns).toBe(1)

		trigger.set(false)
		expect(outerRuns).toBe(2)

		// Reading inner.value inside outer's subscriber must NOT attach inner to outer
		inner.set(1)
		inner.set(2)
		expect(outerRuns).toBe(2)
	})

	it("prunes stale dependencies in State.effect() so unused State.computed() returns to sleep", () => {
		const useA = new State(true)
		const a = new State(1)
		const b = new State(10)

		let aComputeCount = 0
		let bComputeCount = 0
		const mergedA = State.computed(() => {
			aComputeCount++
			return a.value * 2
		})
		const mergedB = State.computed(() => {
			bComputeCount++
			return b.value * 2
		})

		const seen: number[] = []
		const stop = State.effect(() => {
			seen.push(useA.value ? mergedA.value : mergedB.value)
		})

		expect(seen).toEqual([2])
		expect(aComputeCount).toBe(2)
		expect(bComputeCount).toBe(0)

		useA.set(false)
		expect(seen).toEqual([2, 20])
		expect(bComputeCount).toBe(2)

		// mergedA was pruned and went back to sleep, so updating a no longer runs mergedA or effect
		const aRunsBefore = aComputeCount
		a.set(2)
		a.set(3)
		expect(aComputeCount).toBe(aRunsBefore)
		expect(seen).toEqual([2, 20])

		// Updating b still triggers the active branch
		b.set(15)
		expect(seen).toEqual([2, 20, 30])

		stop()
	})

	it("snapshots subscribers in notify() so listeners added mid-pass do not fire immediately", () => {
		const count = new State(0)
		let lateCalls = 0

		count.subscribe(() => {
			count.subscribe(() => {
				lateCalls++
			})
		})

		count.set(1)
		expect(lateCalls).toBe(0)

		count.set(2)
		expect(lateCalls).toBe(1)
	})

	it("computes chained sleeping State.computed() once per upstream update without duplicate runs", () => {
		const a = new State(1)
		let bRuns = 0
		let cRuns = 0

		const b = State.computed(() => {
			bRuns++
			return a.value + 1
		})
		const c = State.computed(() => {
			cRuns++
			return b.value * 10
		})

		const values: number[] = []
		const stop = c.subscribe(v => values.push(v), true)

		expect(values).toEqual([20])
		bRuns = 0
		cRuns = 0

		a.set(2)
		expect(values).toEqual([20, 30])
		expect(bRuns).toBe(1)
		expect(cRuns).toBe(1)

		a.set(3)
		expect(values).toEqual([20, 30, 40])
		expect(bRuns).toBe(2)
		expect(cRuns).toBe(2)

		stop()
	})
})
