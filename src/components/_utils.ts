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