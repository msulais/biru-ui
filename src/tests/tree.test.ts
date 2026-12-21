import { beforeEach, describe, expect, it, vi } from 'vitest'
import './_mock-dom.ts'
import { BrTree, BrTreeItem, State } from '../index.ts'

function findByClass(root: any, className: string): any {
	if (!root) {
		return null
	}
	if (root.classList?.contains(className)) {
		return root
	}
	const children = root.children ?? root.childNodes ?? []
	for (const child of children) {
		const found = findByClass(child, className)
		if (found) {
			return found
		}
	}
	return null
}

function findByTag(root: any, tagName: string): any {
	if (!root) {
		return null
	}
	if (String(root.tagName).toUpperCase() === tagName.toUpperCase()) {
		return root
	}
	const children = root.children ?? root.childNodes ?? []
	for (const child of children) {
		const found = findByTag(child, tagName)
		if (found) {
			return found
		}
	}
	return null
}

function dispatchClick(el: any): void {
	el.dispatchEvent({ type: 'click', bubbles: true, target: el, preventDefault() {}, stopPropagation() {} })
}

function dispatchKey(el: any, key: string): void {
	el.dispatchEvent({
		type           : 'keydown',
		key,
		bubbles        : true,
		target         : el,
		ctrlKey        : false,
		metaKey        : false,
		altKey         : false,
		preventDefault() {},
		stopPropagation() {},
	})
}

describe('BrTree', () => {
	beforeEach(() => {
		document.body.replaceChildren()
	})

	it('renders declarative hierarchy with ARIA roles and attributes', () => {
		const tree = new BrTree(
			{
				ariaLabel: 'Project files',
				variant  : BrTree.Variant.Outlined,
				size     : BrTree.Size.Small,
				lines    : true,
			},
			[
				new BrTreeItem({ id: 'src', label: 'src', expanded: true }, [
					new BrTreeItem({ id: 'index', label: 'index.ts' }),
					new BrTreeItem({ id: 'app', label: 'app.ts' }),
				]),
				new BrTreeItem({ id: 'readme', label: 'README.md' }),
			]
		)

		const root = tree.element()
		document.body.appendChild(root)

		expect(root.getAttribute('role')).toBe('tree')
		expect(root.getAttribute('aria-label')).toBe('Project files')
		expect(root.getAttribute('br:variant')).toBe('outlined')
		expect(root.getAttribute('br:size')).toBe('small')
		expect(root.getAttribute('br:lines')).toBe('')

		const src = tree.getItem('src')!
		const index = tree.getItem('index')!
		const app = tree.getItem('app')!
		const readme = tree.getItem('readme')!

		expect(src.liElement?.getAttribute('role')).toBe('treeitem')
		expect(src.liElement?.getAttribute('aria-level')).toBe('1')
		expect(src.liElement?.getAttribute('aria-posinset')).toBe('1')
		expect(src.liElement?.getAttribute('aria-setsize')).toBe('2')
		expect(src.liElement?.getAttribute('aria-expanded')).toBe('true')

		expect(index.liElement?.getAttribute('aria-level')).toBe('2')
		expect(index.liElement?.getAttribute('aria-posinset')).toBe('1')
		expect(index.liElement?.getAttribute('aria-setsize')).toBe('2')
		expect(index.liElement?.getAttribute('aria-expanded')).toBeNull()

		expect(app.liElement?.getAttribute('aria-posinset')).toBe('2')
		expect(readme.liElement?.getAttribute('aria-posinset')).toBe('2')
		expect(readme.liElement?.getAttribute('aria-setsize')).toBe('2')

		tree.remove()
	})

	it('expands and collapses when clicking anywhere on a branch row', () => {
		const onToggle = vi.fn()
		const tree = new BrTree(
			{ onItemToggle: onToggle },
			[
				new BrTreeItem({ id: 'docs', label: 'docs' }, [
					new BrTreeItem({ id: 'guide', label: 'guide.md' }),
				]),
			]
		)

		const root = tree.element()
		document.body.appendChild(root)

		const docs = tree.getItem('docs')!
		expect(docs.expanded).toBe(false)

		dispatchClick(docs.rowElement)
		expect(docs.expanded).toBe(true)
		expect(docs.liElement?.getAttribute('aria-expanded')).toBe('true')
		expect(onToggle).toHaveBeenCalledTimes(1)

		dispatchClick(docs.rowElement)
		expect(docs.expanded).toBe(false)
		expect(docs.liElement?.getAttribute('aria-expanded')).toBe('false')
		expect(onToggle).toHaveBeenCalledTimes(2)

		tree.remove()
	})

	it('supports single selection mode', () => {
		const selected = new State<string[]>([])
		const tree = new BrTree(
			{
				selectionMode: BrTree.SelectionMode.Single,
				selected,
			},
			[
				new BrTreeItem({ id: 'a', label: 'Alpha' }),
				new BrTreeItem({ id: 'b', label: 'Beta' }),
			]
		)

		document.body.appendChild(tree.element())

		const a = tree.getItem('a')!
		const b = tree.getItem('b')!

		dispatchClick(a.rowElement)
		expect(tree.getSelectedIds()).toEqual(['a'])
		expect(selected.value).toEqual(['a'])
		expect(a.liElement?.getAttribute('aria-selected')).toBe('true')
		expect(b.liElement?.getAttribute('aria-selected')).toBe('false')

		dispatchClick(b.rowElement)
		expect(tree.getSelectedIds()).toEqual(['b'])
		expect(a.liElement?.getAttribute('aria-selected')).toBe('false')
		expect(b.liElement?.getAttribute('aria-selected')).toBe('true')

		tree.remove()
	})

	it('supports multiple checkbox selection with parent-child cascade and indeterminate state', () => {
		const selected = new State<string[]>([])
		const tree = new BrTree(
			{
				selectionMode   : BrTree.SelectionMode.Multiple,
				cascadeSelection: true,
				selected,
			},
			[
				new BrTreeItem({ id: 'folder', label: 'Folder', expanded: true }, [
					new BrTreeItem({ id: 'c1', label: 'Child 1' }),
					new BrTreeItem({ id: 'c2', label: 'Child 2' }),
				]),
			]
		)

		document.body.appendChild(tree.element())

		const folder = tree.getItem('folder')!
		const c1 = tree.getItem('c1')!
		const c2 = tree.getItem('c2')!

		const getCheckbox = (item: BrTreeItem): HTMLInputElement =>
			findByTag(item.rowElement, 'INPUT') as HTMLInputElement

		tree.select('c1')
		expect(getCheckbox(c1).checked).toBe(true)
		expect(getCheckbox(c2).checked).toBe(false)
		expect(getCheckbox(folder).checked).toBe(false)
		expect(getCheckbox(folder).indeterminate).toBe(true)

		tree.select('c2')
		expect(getCheckbox(folder).checked).toBe(true)
		expect(getCheckbox(folder).indeterminate).toBe(false)

		tree.deselect('folder')
		expect(getCheckbox(c1).checked).toBe(false)
		expect(getCheckbox(c2).checked).toBe(false)
		expect(getCheckbox(folder).checked).toBe(false)
		expect(getCheckbox(folder).indeterminate).toBe(false)

		tree.select('folder')
		expect(getCheckbox(c1).checked).toBe(true)
		expect(getCheckbox(c2).checked).toBe(true)

		tree.remove()
	})

	it('hides checkboxes in multiple mode when hideCheckboxes is true', () => {
		const hideCheckboxes = new State(true)
		const tree = new BrTree(
			{
				selectionMode: BrTree.SelectionMode.Multiple,
				hideCheckboxes,
			},
			[
				new BrTreeItem({ id: 'a', label: 'Alpha' }),
				new BrTreeItem({ id: 'b', label: 'Beta' }),
			]
		)

		document.body.appendChild(tree.element())
		const a = tree.getItem('a')!

		expect(findByTag(a.rowElement, 'INPUT')).toBeNull()
		dispatchClick(a.rowElement)
		expect(tree.getSelectedIds()).toEqual(['a'])
		expect(a.liElement?.getAttribute('aria-selected')).toBe('true')

		hideCheckboxes.set(false)
		expect(findByTag(a.rowElement, 'INPUT')).not.toBeNull()

		hideCheckboxes.set(true)
		expect(findByTag(a.rowElement, 'INPUT')).toBeNull()

		tree.remove()
	})

	it('provides imperative expandAll, collapseAll, selectAll, and clearSelection helpers', () => {
		const tree = new BrTree(
			{ selectionMode: BrTree.SelectionMode.Multiple },
			[
				new BrTreeItem({ id: 'p1', label: 'Parent 1' }, [
					new BrTreeItem({ id: 'p1-c1', label: 'Child 1' }),
				]),
				new BrTreeItem({ id: 'p2', label: 'Parent 2' }, [
					new BrTreeItem({ id: 'p2-c1', label: 'Child 2' }),
				]),
			]
		)

		document.body.appendChild(tree.element())

		tree.expandAll()
		expect(tree.getExpandedIds().sort()).toEqual(['p1', 'p2'])

		tree.collapseAll()
		expect(tree.getExpandedIds()).toEqual([])

		tree.selectAll()
		expect(tree.getSelectedIds().length).toBe(4)

		tree.clearSelection()
		expect(tree.getSelectedIds()).toEqual([])

		tree.remove()
	})

	it('supports lazy/async child loading on expand', async () => {
		let resolveLoad!: () => void
		const loadPromise = new Promise<void>((res) => {
			resolveLoad = res
		})
		const onLoad = vi.fn(async (item: BrTreeItem) => {
			await loadPromise
			const group = item.ensureGroupElement()
			const child = new BrTreeItem({ id: 'lazy-child', label: 'Loaded child' })
			group.appendChild(child.element())
		})

		const tree = new BrTree({}, [
			new BrTreeItem({
				id         : 'lazy',
				label      : 'Lazy folder',
				hasChildren: true,
				onLoad,
			}),
		])

		document.body.appendChild(tree.element())
		const lazy = tree.getItem('lazy')!
		expect(lazy.isBranch).toBe(true)
		expect(lazy.loading).toBe(false)

		tree.expand('lazy')
		expect(onLoad).toHaveBeenCalledTimes(1)
		expect(lazy.loading).toBe(true)
		expect(lazy.liElement?.getAttribute('aria-busy')).toBe('true')

		resolveLoad()
		await new Promise((r) => setTimeout(r, 10))

		expect(lazy.loading).toBe(false)
		expect(lazy.liElement?.getAttribute('aria-busy')).toBeNull()
		expect(tree.getItem('lazy-child')).toBeDefined()

		tree.remove()
	})

	it('supports WAI-ARIA keyboard navigation and expand/collapse', () => {
		const tree = new BrTree({}, [
			new BrTreeItem({ id: 'one', label: 'One' }, [
				new BrTreeItem({ id: 'one-a', label: 'One A' }),
			]),
			new BrTreeItem({ id: 'two', label: 'Two' }),
		])

		document.body.appendChild(tree.element())
		const one = tree.getItem('one')!
		const oneA = tree.getItem('one-a')!
		const two = tree.getItem('two')!

		expect(one.rowElement?.getAttribute('tabindex')).toBe('0')

		dispatchKey(one.rowElement, 'ArrowRight')
		expect(one.expanded).toBe(true)

		dispatchKey(one.rowElement, 'ArrowRight')
		expect(oneA.rowElement?.getAttribute('tabindex')).toBe('0')

		dispatchKey(oneA.rowElement, 'ArrowDown')
		expect(two.rowElement?.getAttribute('tabindex')).toBe('0')

		dispatchKey(two.rowElement, 'Home')
		expect(one.rowElement?.getAttribute('tabindex')).toBe('0')

		dispatchKey(one.rowElement, 'End')
		expect(two.rowElement?.getAttribute('tabindex')).toBe('0')

		dispatchKey(one.rowElement, 'ArrowLeft')
		expect(one.expanded).toBe(false)

		tree.remove()
	})

	it('supports keyboard reordering via drag handle', () => {
		const onReorder = vi.fn()
		const tree = new BrTree(
			{
				reorderable: true,
				onReorder,
			},
			[
				new BrTreeItem({ id: 'first', label: 'First' }),
				new BrTreeItem({ id: 'second', label: 'Second' }),
				new BrTreeItem({ id: 'third', label: 'Third' }),
			]
		)

		document.body.appendChild(tree.element())
		const first = tree.getItem('first')!
		const handle = findByClass(first.rowElement, 'br:tree-item-drag-handle')
		expect(handle).toBeTruthy()

		dispatchKey(handle, ' ')
		expect(first.liElement?.getAttribute('br:dragging')).toBe('')

		dispatchKey(handle, 'ArrowDown')
		expect(tree.getItems().map((i) => i.id)).toEqual(['second', 'first', 'third'])

		dispatchKey(handle, 'Enter')
		expect(first.liElement?.getAttribute('br:dragging')).toBeNull()
		expect(onReorder).toHaveBeenCalledTimes(1)
		expect(onReorder.mock.calls[0]![0]).toMatchObject({
			fromIndex: 0,
			toIndex  : 1,
		})

		tree.remove()
	})

	it('enables br:wrap-text by default and toggles reactively via wrapText option', () => {
		const wrapText = new State<boolean | undefined>(undefined)
		const tree = new BrTree(
			{ wrapText },
			[new BrTreeItem({ id: 'long', label: 'A very long tree item label that wraps' })]
		)

		const root = tree.element()
		document.body.appendChild(root)
		expect(root.getAttribute('br:wrap-text')).toBe('')

		wrapText.set(false)
		expect(root.getAttribute('br:wrap-text')).toBeNull()

		wrapText.set(true)
		expect(root.getAttribute('br:wrap-text')).toBe('')

		tree.remove()
	})

	it('renders trailing slot and ignores clicks on interactive trailing controls', () => {
		const onAction = vi.fn()
		const actionBtn = document.createElement('button')
		actionBtn.textContent = 'More'
		actionBtn.addEventListener('click', onAction)

		const tree = new BrTree({}, [
			new BrTreeItem(
				{
					id      : 'folder',
					label   : 'Folder',
					trailing: '2 items',
				},
				[new BrTreeItem({ id: 'child', label: 'Child' })]
			),
		])

		document.body.appendChild(tree.element())
		const folder = tree.getItem('folder')!
		const trailing = findByClass(folder.rowElement, 'br:tree-item-trailing')
		expect(trailing).not.toBeNull()
		expect(trailing.textContent).toBe('2 items')

		// Clicking an interactive button inside trailing should not toggle expand
		trailing.appendChild(actionBtn)
		folder.rowElement?.dispatchEvent({
			type           : 'click',
			bubbles        : true,
			target         : actionBtn,
			preventDefault() {},
			stopPropagation() {},
		} as unknown as Event)
		expect(folder.expanded).toBe(false)

		tree.remove()
	})

	it('inherits scoped defaults via BrTree.Default', () => {
		const tree = new BrTree({}, [
			new BrTreeItem({ id: 'x', label: 'Item X' }),
		])
		const scope = new BrTree.Default(
			{
				variant: BrTree.Variant.Tonal,
				lines  : true,
			},
			{},
			[tree]
		)

		const el = scope.element()
		document.body.appendChild(el)
		const treeEl = tree.element()
		expect(treeEl.getAttribute('br:variant')).toBe('tonal')
		expect(treeEl.getAttribute('br:lines')).toBe('')
		scope.remove()
	})
})
