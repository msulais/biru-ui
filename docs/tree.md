# BrTree

Hierarchical tree view (`ul[role="tree"]`) with declarative `BrTreeItem` nesting, optional indent guide lines, `none` / `single` / `multiple` (checkbox with parent–child cascade and indeterminate state) selection, lazy/async child loading, drag-and-drop and keyboard reordering, WAI-ARIA keyboard navigation, and imperative helpers.

## Basic Usage

```ts
import { BrTree, BrTreeItem, BrIcon, Icons, State } from 'biru-ui'

const selected = new State<string[]>([])

const tree = new BrTree(
	{
		ariaLabel: 'Project files',
		variant: BrTree.Variant.Outlined,
		lines: true,
		selectionMode: BrTree.SelectionMode.Multiple,
		selected,
	},
	[
		new BrTreeItem(
			{
				id: 'src',
				label: 'src',
				leading: new BrIcon(Icons.Folder),
				trailing: '2 files',
				expanded: true,
			},
			[
				new BrTreeItem({ id: 'index', label: 'index.ts', leading: new BrIcon(Icons.Description) }),
				new BrTreeItem({ id: 'app', label: 'app.ts', leading: new BrIcon(Icons.Description) }),
			]
		),
		new BrTreeItem({ id: 'readme', label: 'README.md', leading: new BrIcon(Icons.Description) }),
	]
)

document.body.appendChild(tree.element())
```

## Lazy Loading

Set `hasChildren: true` and provide an `onLoad` handler on `BrTreeItem`. Expanding the item displays a spinner (`aria-busy="true"`) until the promise resolves.

To keep multi-selection without rendering checkboxes, pass `hideCheckboxes: true` on `BrTree` (or via `BrTree.Default`).

Long labels and subtitles wrap by default (`wrapText: true`). Pass `wrapText: false` to truncate overflowing text with an ellipsis.

```ts
new BrTreeItem({
	id: 'remote',
	label: 'Remote files',
	hasChildren: true,
	onLoad: async (item) => {
		const children = await fetchChildren(item.id)
		const group = item.ensureGroupElement()
		for (const child of children) {
			group.appendChild(new BrTreeItem({ id: child.id, label: child.name }).element())
		}
	},
})
```

## Reordering

Enable `reorderable: true` on `BrTree` to show drag handles (or set `reorderTrigger: BrTree.ReorderTrigger.Item` to drag from anywhere on the row).

- **Pointer:** Drag top 25% (`before`), middle 50% (`inside`), or bottom 25% (`after`).
- **Keyboard:** Focus the drag handle and press `Space` / `Enter` to grab, `ArrowUp` / `ArrowDown` to move among siblings, `ArrowRight` / `ArrowLeft` to indent/outdent, `Space` / `Enter` to drop, or `Escape` to cancel.

## Imperative Helpers

- `tree.expand(id)` / `tree.collapse(id)` / `tree.toggle(id)`
- `tree.expandAll()` / `tree.collapseAll()`
- `tree.select(id)` / `tree.deselect(id)` / `tree.selectAll()` / `tree.clearSelection()`
- `tree.getSelectedIds()` / `tree.getExpandedIds()`
- `tree.getItem(id)` / `tree.getItems()`
- `tree.refresh()`
