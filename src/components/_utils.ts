import { State, type OptionalStateData, type StateData } from "../utils/state"
import type { BrComponent } from "./component"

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
					updateHTMLStructure()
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
			if (components === undefined) {
				clearChildren()
			}
			else if (Array.isArray(components)) {
				updateChildren(components)
			}

			updateHTMLStructure()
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