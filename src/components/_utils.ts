import { State, type ReadableState } from "../utils/state.ts"
import {
	BrComponent,
	currentDefaultsMap,
	withDefaultsMap,
	type DefaultsMap,
} from "./component/component.ts"

export type { ReadableState }

/** Primitive text value rendered as a DOM `Text` node. */
export type ComponentTextChild = string | number

/** Non-reactive child value accepted directly or inside a reactive `State` child slot. */
export type ComponentChildValue = BrComponent<any> | ComponentTextChild | null | undefined

/** Lazy run-once child factory evaluated inside a `State.scope()` when mounted. */
export type ComponentChildFactory = () => ComponentChild

/** Single static, lazy, or reactive child accepted by container and control-flow components. */
export type ComponentChild =
	| ComponentChildValue
	| ComponentChildFactory
	| ReadableState<ComponentChildValue | ComponentChildFactory>

/** Static list of children accepted by components. */
export type ComponentChildren = ComponentChild[]

/** Optional static or reactive child list accepted by components. */
export type OptionalComponentChildren =
	| readonly ComponentChild[]
	| undefined
	| ReadableState<readonly ComponentChild[] | undefined>

function _isState<T>(value: unknown): value is ReadableState<T> {
	return value instanceof State
}

type _TextComponentHandle = {
	component: BrComponent<Text>
	setText  : (text: string) => void
}

function _createTextComponent(getInitialText: () => string): _TextComponentHandle {
	let textRef: Text | undefined
	const component = new BrComponent(() => document.createTextNode(getInitialText()), {
		onCreate: (ref) => {
			textRef = ref
		},
		onRemove: () => {
			textRef = undefined
		},
	})
	return {
		component,
		setText: (text) => {
			if (textRef && textRef.nodeValue !== text) {
				textRef.nodeValue = text
				if (textRef.parentNode) {
					_notifyChildrenChange(textRef.parentNode, true)
				}
			}
		},
	}
}

class _EmptyComponent extends BrComponent<DocumentFragment> {
	constructor() {
		super(() => document.createDocumentFragment())
	}

	public override nodes(): Node[] {
		return []
	}
}

const _EMPTY_COMPONENT = new _EmptyComponent()

/**
 * Normalizes a static, lazy factory, or reactive `ComponentChild` into `refs[index]`.
 * `null` and `undefined` render no DOM nodes. Function children run once on mount inside
 * a `State.scope()` that disposes on teardown. Reactive primitive text states update their
 * `Text` node in place without invoking `onUpdate`; transitions to or from other values
 * trigger `onUpdate`.
 */
export function mountChildSlot(
	child: ComponentChild,
	refs: BrComponent<any>[],
	index: number,
	capturedDefaults: DefaultsMap,
	onUpdate: () => unknown
): (() => void) | undefined {
	if (child === null || child === undefined) {
		refs[index] = _EMPTY_COMPONENT
		return undefined
	}

	if (typeof child === 'function') {
		const { result, dispose } = State.scope(() =>
			withDefaultsMap(capturedDefaults, () => child())
		)
		let innerCleanup: (() => void) | undefined
		try {
			innerCleanup = mountChildSlot(result, refs, index, capturedDefaults, onUpdate)
		}
		catch (err) {
			dispose()
			throw err
		}

		return () => {
			innerCleanup?.()
			dispose()
		}
	}

	if (child instanceof State) {
		let activeText: _TextComponentHandle | undefined
		let currentText = ''
		let innerCleanup: (() => void) | undefined

		const mountValue = (next: ComponentChild, isInitial: boolean): void => {
			if (typeof next === 'string' || typeof next === 'number') {
				currentText = String(next)
				if (!isInitial && activeText) {
					activeText.setText(currentText)
					return
				}

				if (!isInitial) {
					innerCleanup?.()
					innerCleanup = undefined
					refs[index]?.remove()
				}

				activeText = _createTextComponent(() => currentText)
				refs[index] = activeText.component
				if (!isInitial) {
					withDefaultsMap(capturedDefaults, () => onUpdate())
				}

				return
			}

			if (!isInitial) {
				innerCleanup?.()
				innerCleanup = undefined
				refs[index]?.remove()
				activeText = undefined
			}

			innerCleanup = mountChildSlot(next, refs, index, capturedDefaults, onUpdate)
			if (!isInitial) {
				withDefaultsMap(capturedDefaults, () => onUpdate())
			}
		}

		const sb = child.subscribe(next => {
			mountValue(next, false)
		})

		mountValue(child.value, true)

		return () => {
			sb()
			innerCleanup?.()
			innerCleanup = undefined
		}
	}

	if (child instanceof BrComponent) {
		refs[index] = child
		return undefined
	}

	const text = String(child)
	refs[index] = new BrComponent(() => document.createTextNode(text))
	return undefined
}

/**
 * Synchronizes a parent component's child `BrComponent` list and reactive subscriptions
 * with static or `State`-wrapped child arrays, invoking `updateHTMLStructure` on changes.
 */
export function manageChildren(
	children: OptionalComponentChildren,
	refs: BrComponent<any>[],
	subscribers: (() => void)[],
	childSubscribers: Map<number, () => void>,
	updateHTMLStructure: () => unknown
): void {
	const capturedDefaults = currentDefaultsMap()

	function clearChildren(): void {
		childSubscribers.forEach(fn => fn())
		childSubscribers.clear()
		refs.forEach(v => v.remove())
		refs.length = 0
	}

	function updateChildren(nextChildren: readonly ComponentChild[]): void {
		clearChildren()

		for (let i = 0; i < nextChildren.length; i++) {
			const sb = mountChildSlot(
				nextChildren[i]!,
				refs,
				i,
				capturedDefaults,
				updateHTMLStructure
			)
			if (sb) {
				childSubscribers.get(i)?.()
				childSubscribers.set(i, sb)
			}
		}
	}

	if (_isState<readonly ComponentChild[] | undefined>(children)) {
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

/** Options for `onChildrenChange()`. */
export type ChildrenChangeOptions = {
	subtree?: boolean
}

type _ContainerListenerEntry = {
	listener: () => void
	subtree : boolean
}

const _containerListeners = new WeakMap<ParentNode, Set<_ContainerListenerEntry>>()

/**
 * Registers a synchronous listener invoked whenever `syncChildren()`, `syncRange()`,
 * `clearRange()`, or reactive text updates mutate `container` (or its descendants when
 * `options.subtree` is `true`). Returns an unsubscribe function.
 */
export function onChildrenChange(
	container: ParentNode,
	listener: () => void,
	options?: ChildrenChangeOptions
): () => void {
	let set = _containerListeners.get(container)
	if (!set) {
		set = new Set()
		_containerListeners.set(container, set)
	}

	const entry: _ContainerListenerEntry = {
		listener,
		subtree: Boolean(options?.subtree),
	}
	set.add(entry)

	return () => {
		const current = _containerListeners.get(container)
		if (!current) {
			return
		}

		current.delete(entry)
		if (current.size === 0) {
			_containerListeners.delete(container)
		}
	}
}

function _notifyChildrenChange(target: ParentNode, isTextMutation = false): void {
	if (!isTextMutation) {
		const direct = _containerListeners.get(target)
		if (direct && direct.size > 0) {
			for (const entry of [...direct]) {
				entry.listener()
			}
		}
	}

	let curr: ParentNode | null = isTextMutation ? target : target.parentNode
	while (curr) {
		const set = _containerListeners.get(curr)
		if (set && set.size > 0) {
			for (const entry of [...set]) {
				if (entry.subtree) {
					entry.listener()
				}
			}
		}

		curr = curr.parentNode
	}
}

/**
 * Reconciles `container`'s direct child nodes to match `nextNodes` in order
 * without detaching unchanged in-place nodes (preserving focus, caret, and scroll).
 */
export function syncChildren(
	container: ParentNode,
	nextNodes: readonly Node[]
): void {
	const nextSet = new Set<Node>(nextNodes)
	let curr = container.firstChild
	while (curr) {
		const next = curr.nextSibling
		if (!nextSet.has(curr)) {
			container.removeChild(curr)
		}

		curr = next
	}

	let anchor: Node | null = null
	for (let i = nextNodes.length - 1; i >= 0; i--) {
		const node = nextNodes[i]!
		if (node.parentNode !== container || node.nextSibling !== anchor) {
			container.insertBefore(node, anchor)
		}

		anchor = node
	}

	_notifyChildrenChange(container)
}

/**
 * Reconciles `container`'s child nodes with the flattened DOM nodes of `refs`,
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

	syncChildren(container, nodes)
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

	_notifyChildrenChange(parent)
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

	_notifyChildrenChange(parent)
}

/** Mounted component group and slot subscriptions managed by range-based primitives. */
export type SlotGroup = {
	components : BrComponent<any>[]
	subscribers: (() => void)[]
}

/**
 * Mounts a list of static or reactive `ComponentChild` entries into a `SlotGroup`,
 * invoking `onSlotChange` whenever any reactive slot swaps components.
 */
export function mountSlotGroup(
	raw: readonly ComponentChild[],
	onSlotChange: () => void
): SlotGroup {
	const capturedDefaults = currentDefaultsMap()
	const components: BrComponent<any>[] = []
	const subscribers: (() => void)[] = []

	for (let i = 0; i < raw.length; i++) {
		const sb = mountChildSlot(raw[i]!, components, i, capturedDefaults, onSlotChange)
		if (sb) {
			subscribers.push(sb)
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

const _beforeOverlayOpenListeners = new Set<(source?: Element) => void>()

/** Registers a listener invoked right before a non-tooltip overlay opens. */
export function onBeforeOverlayOpen(listener: (source?: Element) => void): () => void {
	_beforeOverlayOpenListeners.add(listener)
	return () => {
		_beforeOverlayOpenListeners.delete(listener)
	}
}

/** Notifies listeners (such as `BrTooltip`) that a non-tooltip overlay is about to open. */
export function notifyBeforeOverlayOpen(source?: Element): void {
	for (const listener of [..._beforeOverlayOpenListeners]) {
		listener(source)
	}
}

const _configHosts = new Set<HTMLElement>()
const _openModals: HTMLDialogElement[] = []

/** Records a modal `<dialog>` element as the most recently opened modal. */
export function trackOpenModal(el: HTMLDialogElement): void {
	const idx = _openModals.indexOf(el)
	if (idx !== -1) {
		_openModals.splice(idx, 1)
	}

	_openModals.push(el)
}

/** Removes a modal `<dialog>` element from the open modal stack. */
export function untrackOpenModal(el: HTMLDialogElement): void {
	const idx = _openModals.indexOf(el)
	if (idx !== -1) {
		_openModals.splice(idx, 1)
	}
}

/**
 * Returns the most recently opened modal `<dialog>` element that is still
 * connected and open (pruning stale entries).
 */
export function getTopOpenModal(): HTMLDialogElement | undefined {
	for (let i = _openModals.length - 1; i >= 0; i--) {
		const modal = _openModals[i]!
		const isModal = typeof modal.matches !== 'function' || _matchesPseudo(modal, ':modal')
		if (modal.isConnected && modal.open && isModal) {
			return modal
		}

		_openModals.splice(i, 1)
	}

	return undefined
}

/** Function registered by `BrConfig` to mount imperative overlays in its built-in overlay host. */
export type ConfigOverlayMounter = (
	overlay: BrComponent<any>,
	defaults?: DefaultsMap,
	target?: HTMLElement
) => () => void

const _configOverlayMounters = new WeakMap<HTMLElement, ConfigOverlayMounter>()

/** Registers a mounted `BrConfig` host element for fallback overlay resolution. */
export function registerConfigHost(el: HTMLElement): void {
	_configHosts.add(el)
}

/** Unregisters a `BrConfig` host element upon teardown. */
export function unregisterConfigHost(el: HTMLElement): void {
	_configHosts.delete(el)
	_configOverlayMounters.delete(el)
}

/** Registers a `BrConfig` instance's imperative overlay mounter on its host element. */
export function registerConfigOverlayMounter(
	el: HTMLElement,
	mounter: ConfigOverlayMounter
): void {
	_configOverlayMounters.set(el, mounter)
}

function _getSoleRootConfigHost(): HTMLElement | undefined {
	let soleRootHost: HTMLElement | undefined
	let rootCount = 0
	for (const host of _configHosts) {
		if (!host.isConnected) {
			continue
		}

		if (findConfigContainer(host.parentNode)) {
			continue
		}

		soleRootHost = host
		rootCount += 1
		if (rootCount > 1) {
			return undefined
		}
	}

	return rootCount === 1 ? soleRootHost : undefined
}

function _mountOverlayInElement(
	host: HTMLElement,
	overlay: BrComponent<any>,
	defaults?: DefaultsMap
): () => void {
	const resolvedDefaults = defaults ?? currentDefaultsMap()
	const nodes = withDefaultsMap(resolvedDefaults, () => overlay.nodes())
	for (const node of nodes) {
		host.appendChild(node)
	}

	let cleaned = false
	return (): void => {
		if (cleaned) {
			return
		}

		cleaned = true
		for (const node of nodes) {
			if (node.parentNode === host) {
				host.removeChild(node)
			}
		}

		overlay.remove()
	}
}

/**
 * Mounts an imperative overlay component into the highest open modal `<dialog>`
 * (when one is active, keeping the overlay interactive above the modal backdrop)
 * or into the resolved `BrConfig` host's built-in overlay host so it inherits
 * theme, accent, density, locale, and `DefaultsMap`.
 * Returns a teardown callback, or `undefined` if neither is available.
 */
export function mountOverlayInConfig(
	overlay: BrComponent<any>,
	defaults?: DefaultsMap,
	hint?: Node | EventTarget | null
): (() => void) | undefined {
	const active = typeof document !== 'undefined'
		? (document as Document & { activeElement?: Element | null }).activeElement
		: null

	const topModal = getTopOpenModal()
		?? findModalContainer(hint)
		?? findModalContainer(active)

	if (topModal) {
		const modalConfigHost = findConfigContainer(topModal)
			?? findConfigContainer(hint)
			?? findConfigContainer(active)
			?? _getSoleRootConfigHost()
		const modalMounter = modalConfigHost
			? _configOverlayMounters.get(modalConfigHost)
			: undefined
		if (modalMounter) {
			return modalMounter(overlay, defaults, topModal)
		}

		return _mountOverlayInElement(topModal, overlay, defaults)
	}

	const hostFromHint = findConfigContainer(hint)
	const hostMounter = hostFromHint ? _configOverlayMounters.get(hostFromHint) : undefined
	if (hostMounter) {
		return hostMounter(overlay, defaults)
	}

	const hostFromActive = findConfigContainer(active)
	const activeMounter = hostFromActive ? _configOverlayMounters.get(hostFromActive) : undefined
	if (activeMounter) {
		return activeMounter(overlay, defaults)
	}

	const soleRootHost = _getSoleRootConfigHost()
	if (soleRootHost) {
		const mounter = _configOverlayMounters.get(soleRootHost)
		if (mounter) {
			return mounter(overlay, defaults)
		}
	}

	return undefined
}

function _matchesPseudo(
	el: { matches?: (selector: string) => boolean },
	selector: string
): boolean {
	if (typeof el.matches !== 'function') {
		return false
	}

	try {
		return el.matches(selector)
	}
	catch {
		return false
	}
}

function _isTopLayerElement(node: unknown): node is HTMLElement {
	if (!node || typeof node !== 'object') {
		return false
	}

	const el = node as { matches?: (selector: string) => boolean }
	if (
		_matchesPseudo(el, ':modal')
		|| _matchesPseudo(el, ':popover-open')
		|| _matchesPseudo(el, ':fullscreen')
	) {
		return true
	}

	if (typeof document !== 'undefined' && document.fullscreenElement === node) {
		return true
	}

	return false
}

/** Walks up `parentNode` from `node` to find the nearest active modal `<dialog>`. */
export function findModalContainer(
	node?: Node | EventTarget | null
): HTMLDialogElement | undefined {
	let curr: unknown = node
	while (curr && typeof curr === 'object') {
		const el = curr as {
			matches?: (selector: string) => boolean
			parentNode?: Node | null
		}
		if (_matchesPseudo(el, ':modal')) {
			return curr as HTMLDialogElement
		}

		curr = el.parentNode ?? null
	}

	return undefined
}

/** Walks up `parentNode` from `node` to find the nearest active top-layer container. */
export function findTopLayerContainer(node?: Node | EventTarget | null): HTMLElement | undefined {
	let curr: unknown = node
	while (curr && typeof curr === 'object') {
		if (_isTopLayerElement(curr)) {
			return curr
		}

		curr = (curr as { parentNode?: Node | null }).parentNode ?? null
	}

	return undefined
}

/** Walks up `parentNode` from `node` to find the nearest `.br:config` container. */
export function findConfigContainer(node?: Node | EventTarget | null): HTMLElement | undefined {
	let curr: unknown = node
	while (curr && typeof curr === 'object') {
		const el = curr as {
			classList?: { contains?: (token: string) => boolean }
			parentNode?: Node | null
		}
		if (typeof el.classList?.contains === 'function' && el.classList.contains('br:config')) {
			return curr as HTMLElement
		}

		curr = el.parentNode ?? null
	}

	return undefined
}

/**
 * Resolves the mount container for imperative Top Layer overlays in priority order:
 * explicit `container` -> nearest top-layer ancestor (`:modal`, `:popover-open`,
 * `:fullscreen`) of `hint` or `document.activeElement` -> nearest `.br:config` of
 * `hint` or `document.activeElement` -> sole connected root `BrConfig` host -> `document.body`.
 */
export function resolveConfigContainer(
	explicitContainer?: ParentNode,
	hint?: Node | EventTarget | null
): ParentNode | undefined {
	if (explicitContainer) {
		return explicitContainer
	}

	const active = typeof document !== 'undefined'
		? (document as Document & { activeElement?: Element | null }).activeElement
		: null

	const topLayerFromHint = findTopLayerContainer(hint)
	if (topLayerFromHint) {
		return topLayerFromHint
	}

	const topLayerFromActive = findTopLayerContainer(active)
	if (topLayerFromActive) {
		return topLayerFromActive
	}

	const fromHint = findConfigContainer(hint)
	if (fromHint) {
		return fromHint
	}

	const fromActive = findConfigContainer(active)
	if (fromActive) {
		return fromActive
	}

	let soleRootHost: HTMLElement | undefined
	let rootCount = 0
	for (const host of _configHosts) {
		if (!host.isConnected) {
			continue
		}

		if (findConfigContainer(host.parentNode)) {
			continue
		}

		soleRootHost = host
		rootCount += 1
		if (rootCount > 1) {
			break
		}
	}

	if (rootCount === 1 && soleRootHost) {
		return soleRootHost
	}

	return typeof document !== 'undefined' ? document.body : undefined
}

/**
 * Returns `true` when `node` or its nearest enclosing ancestor with an
 * explicit `dir` attribute (such as `.br:config`) resolves to `'rtl'`.
 */
export function isRtlElement(node?: Node | EventTarget | null): boolean {
	let curr: unknown = node
	while (curr && typeof curr === 'object') {
		const el = curr as {
			getAttribute?: (name: string) => string | null
			parentNode  ?: Node | null
		}
		if (typeof el.getAttribute === 'function') {
			const dir = el.getAttribute('dir')?.toLowerCase()
			if (dir === 'rtl') {
				return true
			}

			if (dir === 'ltr') {
				return false
			}
		}

		curr = el.parentNode ?? null
	}

	if (
		typeof getComputedStyle === 'function'
		&& typeof Element !== 'undefined'
		&& node instanceof Element
	) {
		return getComputedStyle(node).direction === 'rtl'
	}

	return false
}

/**
 * Returns `true` when `target` is a native form input/editable control
 * (`INPUT`, `TEXTAREA`, `SELECT`) or resides inside a `contenteditable` subtree,
 * indicating enclosing components must not hijack keyboard input.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
	if (!target || typeof target !== 'object') {
		return false
	}

	type EditableNode = {
		tagName          ?: string
		isContentEditable?: boolean
		getAttribute     ?: (name: string) => string | null
		parentNode       ?: Node | null
	}

	const raw = target as EditableNode
	let curr: EditableNode | null = raw.tagName !== undefined
		? raw
		: (raw.parentNode && typeof raw.parentNode === 'object'
			? (raw.parentNode as EditableNode)
			: null)

	if (!curr) {
		return false
	}

	const tag = curr.tagName?.toUpperCase()
	if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
		return true
	}

	while (curr) {
		if (curr.isContentEditable) {
			return true
		}

		if (typeof curr.getAttribute === 'function') {
			const contentEditable = curr.getAttribute('contenteditable')
			if (contentEditable !== null && contentEditable !== 'false') {
				return true
			}
		}

		const parent: Node | null | undefined = curr.parentNode
		curr = parent && typeof parent === 'object' && 'tagName' in parent
			? (parent as EditableNode)
			: null
	}

	return false
}