import { State, type OptionalStateData, type StateData } from "../utils/state"
import {
	currentDefaultsMap,
	withDefaultsMap,
	type BrComponent,
} from "./component"

/**
 * Synchronizes a parent component's child `BrComponent` list and reactive subscriptions
 * with static or `State`-wrapped child arrays, invoking `updateHTMLStructure` on changes.
 */
export function manageChildren(
	children: OptionalStateData<StateData<BrComponent<any>>[]>,
	refs: BrComponent<any>[],
	subscribers: (() => void)[],
	childSubscribers: Map<State<BrComponent<any>>, () => void>,
	updateHTMLStructure: () => unknown
): void {
	const capturedDefaults = currentDefaultsMap()

	function clearChildren(): void {
		childSubscribers.forEach(fn => fn())
		childSubscribers.clear()
		refs.forEach(v => v.remove())
		refs.length = 0
	}

	function updateChildren(nextChildren: StateData<BrComponent<any>>[]): void {
		clearChildren()

		for (let i = 0; i < nextChildren.length; i++) {
			const child = nextChildren[i]!
			if (child instanceof State) {
				refs.push(child.value)
				const sb = child.subscribe(v => {
					refs[i]?.remove()
					refs[i] = v
					withDefaultsMap(capturedDefaults, () => updateHTMLStructure())
				})
				childSubscribers.get(child)?.()
				childSubscribers.set(child, sb)
			}
			else {
				refs.push(child)
			}
		}
	}

	if (children instanceof State) {
		if (children.value) {
			updateChildren(children.value)
		}
		else {
			clearChildren()
		}

		const sb = children.subscribe(components => {
			withDefaultsMap(capturedDefaults, () => {
				if (components === undefined) {
					clearChildren()
				}
				else if (Array.isArray(components)) {
					updateChildren(components)
				}

				updateHTMLStructure()
			})
		})

		subscribers.push(sb)
	}
	else if (children !== undefined) {
		updateChildren(children)
	}
}

/**
 * Invokes `onDone` immediately when `el` has no running animations, or once
 * all active animations settle (so closing transitions finish before teardown).
 */
export function afterAnimations(el: Element, onDone: () => void): void {
	const animations = typeof el.getAnimations === 'function'
		? el.getAnimations()
		: []
	if (animations.length === 0) {
		onDone()
		return
	}

	Promise.allSettled(animations.map(a => a.finished)).then(() => {
		onDone()
	})
}

/**
 * Replaces `container`'s child nodes with the flattened DOM nodes of `refs`,
 * supporting both single-node components and multi-node components like `BrFragment`.
 */
export function renderChildren(
	container: ParentNode,
	refs: BrComponent<any>[]
): void {
	const nodes: Node[] = []
	for (const ref of refs) {
		nodes.push(...ref.nodes())
	}

	container.replaceChildren(...nodes)
}

/**
 * Reconciles the DOM nodes strictly between `start` and `end` comments to match
 * `nextNodes` in order, keeping unchanged in-place nodes untouched.
 */
export function syncRange(
	start: Comment,
	end: Comment,
	nextNodes: Node[]
): void {
	const parent = end.parentNode
	if (!parent || start.parentNode !== parent) {
		return
	}

	const nextSet = new Set<Node>(nextNodes)
	let curr = start.nextSibling
	while (curr && curr !== end) {
		const next = curr.nextSibling
		if (!nextSet.has(curr)) {
			parent.removeChild(curr)
		}

		curr = next
	}

	// Insert backwards from `end` so unchanged nodes keep their exact DOM position
	let anchor: Node = end
	for (let i = nextNodes.length - 1; i >= 0; i--) {
		const node = nextNodes[i]!
		if (node.parentNode !== parent || node.nextSibling !== anchor) {
			parent.insertBefore(node, anchor)
		}

		anchor = node
	}
}

/**
 * Removes any leftover DOM nodes strictly between `start` and `end` comments
 * when both markers share a parent node.
 */
export function clearRange(
	start: Comment | undefined,
	end: Comment | undefined
): void {
	const parent = end?.parentNode
	if (!parent || !start || start.parentNode !== parent) {
		return
	}

	let curr = start.nextSibling
	while (curr && curr !== end) {
		const next = curr.nextSibling
		parent.removeChild(curr)
		curr = next
	}
}

/** Mounted component group and slot subscriptions managed by range-based primitives. */
export type SlotGroup = {
	components : BrComponent<any>[]
	subscribers: (() => void)[]
}

/**
 * Mounts a list of static or `State`-wrapped components into a `SlotGroup`,
 * invoking `onSlotChange` whenever any inner reactive `State<BrComponent>` slot updates.
 */
export function mountSlotGroup(
	raw: StateData<BrComponent<any>>[],
	onSlotChange: () => void
): SlotGroup {
	const capturedDefaults = currentDefaultsMap()
	const components: BrComponent<any>[] = []
	const subscribers: (() => void)[] = []

	for (let i = 0; i < raw.length; i++) {
		const slot = raw[i]!
		if (slot instanceof State) {
			components.push(slot.value)
			const sb = slot.subscribe((next) => {
				components[i]?.remove()
				components[i] = next
				withDefaultsMap(capturedDefaults, () => onSlotChange())
			})
			subscribers.push(sb)
		}
		else {
			components.push(slot)
		}
	}

	return { components, subscribers }
}

/** Unsubscribes slot listeners and removes all components in `group`. */
export function unmountSlotGroup(group: SlotGroup): void {
	group.subscribers.forEach(fn => fn())
	group.subscribers.length = 0
	group.components.forEach(comp => comp.remove())
	group.components.length = 0
}

/** Collects flattened DOM nodes for all components currently mounted in `group`. */
export function collectSlotNodes(group: SlotGroup | undefined): Node[] {
	if (!group) {
		return []
	}

	const nodes: Node[] = []
	for (const comp of group.components) {
		nodes.push(...comp.nodes())
	}

	return nodes
}

/** Shallow-compares two flat string parameter records. */
export function shallowEqualRecord(
	a?: Record<string, string>,
	b?: Record<string, string>
): boolean {
	if (a === b) {
		return true
	}

	if (!a || !b) {
		return false
	}

	const keysA = Object.keys(a)
	const keysB = Object.keys(b)
	if (keysA.length !== keysB.length) {
		return false
	}

	for (const key of keysA) {
		if (a[key] !== b[key]) {
			return false
		}
	}

	return true
}