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

	it("notifies subscribers, effects, and computed states after in-place object/array mutations", () => {
		const arr = new State([1, 2, 3])
		const user = new State({ name: "Biru", count: 0 })

		const sum = State.computed(() => arr.value.reduce((acc, n) => acc + n, 0))
		const summary = State.computed(() => `${user.value.name}:${user.value.count}`)

		const arrSnapshots: number[][] = []
		const effectSummaries: string[] = []
		const stopSub = arr.subscribe(list => arrSnapshots.push([...list]))
		const stopSum = sum.subscribe(() => undefined)
		const stopEffect = State.effect(() => {
			effectSummaries.push(`${summary.value}|${sum.value}`)
		})

		expect(effectSummaries).toEqual(["Biru:0|6"])

		// In-place mutation passed back to .set() keeps the same reference and is skipped
		arr.value.push(4)
		arr.set(arr.value)
		expect(arrSnapshots).toEqual([])
		expect(sum.value).toBe(6)

		// Mutating in place and calling .notify() triggers once with updated state
		arr.value.push(100)
		arr.value.pop()
		arr.notify()
		expect(arrSnapshots).toEqual([[1, 2, 3, 4]])
		expect(sum.value).toBe(10)
		expect(effectSummaries).toEqual(["Biru:0|6", "Biru:0|10"])

		// Object mutation + .notify()
		user.value.name = "Biru UI"
		user.value.count++
		user.notify()
		expect(summary.value).toBe("Biru UI:1")
		expect(effectSummaries).toEqual(["Biru:0|6", "Biru:0|10", "Biru UI:1|10"])

		// Multiple .notify() calls on the same state inside State.batch() coalesce into one
		State.batch(() => {
			arr.value.push(5)
			arr.notify()
			arr.value.push(6)
			arr.notify()
		})
		expect(arrSnapshots).toEqual([[1, 2, 3, 4], [1, 2, 3, 4, 5, 6]])
		expect(sum.value).toBe(21)
		expect(effectSummaries).toEqual([
			"Biru:0|6",
			"Biru:0|10",
			"Biru UI:1|10",
			"Biru UI:1|21",
		])

		stopEffect()
		stopSum()
		stopSub()
	})

	it("propagates explicit notify() through State.computed() for object and array references", () => {
		const items = new State([1, 2, 3])
		const items2 = State.computed(() => items.value)
		const items3 = State.computed(() => items2.value)
		const seen: number[][] = []

		const stop = items3.subscribe(value => seen.push([...value]))

		items.value.push(10)
		items.notify()
		expect(seen).toEqual([[1, 2, 3, 10]])

		State.batch(() => {
			items.value.push(20)
			items.notify()
			items.value.push(30)
			items.notify()
		})
		expect(seen).toEqual([
			[1, 2, 3, 10],
			[1, 2, 3, 10, 20, 30],
		])

		stop()
	})

	it("propagates nested object mutations through chained State.computed() on notify()", () => {
		const user = new State({ profile: { name: "Biru" } })
		const profile = State.computed(() => user.value.profile)
		const name = State.computed(() => profile.value.name)
		const names: string[] = []

		const stop = name.subscribe(v => names.push(v))

		user.value.profile.name = "Biru UI"
		user.notify()
		expect(names).toEqual(["Biru UI"])

		stop()
	})

	it("skips unchanged primitive State.computed() on notify() and reused objects on set()", () => {
		const arr = new State([1, 2, 3])
		const length = State.computed(() => arr.value.length)
		let lengthCalls = 0
		const stopLen = length.subscribe(() => {
			lengthCalls++
		})

		arr.value.push(100)
		arr.value.pop()
		arr.notify()
		expect(lengthCalls).toBe(0)

		const count = new State(1)
		const cached = { ok: true }
		const derived = State.computed(() => (count.value > 0 ? cached : undefined))
		let derivedCalls = 0
		const stopDerived = derived.subscribe(() => {
			derivedCalls++
		})

		count.set(2)
		expect(derivedCalls).toBe(0)

		stopDerived()
		stopLen()
	})

	it("collects effects, subscriptions, and onCleanup callbacks in State.scope() and disposes in LIFO order", () => {
		const count = new State(0)
		const log: string[] = []

		const { result, dispose } = State.scope(() => {
			State.onCleanup(() => log.push("cleanup-1"))
			State.effect(() => {
				log.push(`effect:${count.value}`)
			})
			count.subscribe(v => log.push(`sub:${v}`))
			State.onCleanup(() => log.push("cleanup-2"))
			return 42
		})

		expect(result).toBe(42)
		expect(log).toEqual(["effect:0"])

		count.set(1)
		expect(log).toEqual(["effect:0", "effect:1", "sub:1"])

		dispose()
		expect(log).toEqual(["effect:0", "effect:1", "sub:1", "cleanup-2", "cleanup-1"])

		// Idempotent second dispose and no further notifications
		dispose()
		count.set(2)
		expect(log).toEqual(["effect:0", "effect:1", "sub:1", "cleanup-2", "cleanup-1"])
	})

	it("disposes nested State.scope() with parent and cleans up on throw", () => {
		const log: string[] = []
		const outer = State.scope(() => {
			State.onCleanup(() => log.push("outer"))
			const innerA = State.scope(() => {
				State.onCleanup(() => log.push("innerA"))
			})
			State.scope(() => {
				State.onCleanup(() => log.push("innerB"))
			})
			innerA.dispose()
		})

		expect(log).toEqual(["innerA"])
		outer.dispose()
		expect(log).toEqual(["innerA", "innerB", "outer"])

		// Partial cleanups run if callback throws
		const throwLog: string[] = []
		expect(() => {
			State.scope(() => {
				State.onCleanup(() => throwLog.push("partial"))
				throw new Error("boom")
			})
		}).toThrow("boom")
		expect(throwLog).toEqual(["partial"])

		// Top-level State.onCleanup is a safe no-op
		expect(() => State.onCleanup(() => {})).not.toThrow()
	})

	it("runs State.onCleanup() inside State.effect() before each re-run and on stop", () => {
		const count = new State(0)
		const inner = new State("a")
		const log: string[] = []

		const { dispose } = State.scope(() => {
			State.effect(() => {
				const c = count.value
				log.push(`run:${c}`)
				State.onCleanup(() => log.push(`clean:${c}`))
				State.effect(() => {
					log.push(`inner:${c}:${inner.value}`)
				})
			})
		})

		expect(log).toEqual(["run:0", "inner:0:a"])

		inner.set("b")
		expect(log).toEqual(["run:0", "inner:0:a", "inner:0:b"])

		count.set(1)
		expect(log).toEqual(["run:0", "inner:0:a", "inner:0:b", "clean:0", "run:1", "inner:1:b"])

		inner.set("c")
		expect(log).toEqual([
			"run:0", "inner:0:a", "inner:0:b",
			"clean:0", "run:1", "inner:1:b", "inner:1:c",
		])

		dispose()
		expect(log).toEqual([
			"run:0", "inner:0:a", "inner:0:b",
			"clean:0", "run:1", "inner:1:b", "inner:1:c",
			"clean:1",
		])

		count.set(2)
		inner.set("d")
		expect(log).toEqual([
			"run:0", "inner:0:a", "inner:0:b",
			"clean:0", "run:1", "inner:1:b", "inner:1:c",
			"clean:1",
		])
	})

	it("keeps shared State.computed() awake for outside subscribers when a scope disposes", () => {
		const base = new State(1)
		let computeCalls = 0
		const doubled = State.computed(() => {
			computeCalls++
			return base.value * 2
		})

		const scopedSeen: number[] = []
		const outsideSeen: number[] = []

		const scope = State.scope(() => {
			doubled.subscribe(v => scopedSeen.push(v), true)
		})
		const stopOutside = doubled.subscribe(v => outsideSeen.push(v), true)

		base.set(2)
		expect(scopedSeen).toEqual([2, 4])
		expect(outsideSeen).toEqual([2, 4])

		// Disposing scope unsubscribes scoped listener only; outside listener stays live
		scope.dispose()
		base.set(3)
		expect(scopedSeen).toEqual([2, 4])
		expect(outsideSeen).toEqual([2, 4, 6])

		// Stopping last subscriber puts computed back to sleep
		stopOutside()
		const callsBeforeSleep = computeCalls
		base.set(4)
		expect(computeCalls).toBe(callsBeforeSleep)
	})
})
