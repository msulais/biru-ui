# Comment-Anchored Ranges (Agent Reference)

How zero-wrapper multi-node primitives (`BrFragment`, `BrIf`, `BrFor`, `BrDefault`, `BrContext`, `BrView`, `BrViews`) manage DOM nodes without adding wrapper elements (`src/components/_utils.ts`, `src/components/fragment/fragment.ts`).

## Why Comment Boundaries

Wrapper `<div>`s break CSS direct-child combinators (`>`), `:first-child` / `:last-child`, adjacent sibling selectors (`+`), `<table>` / `<ul>` / flex / grid layouts. Instead, range components bracket their rendered nodes between two `Comment` markers:

```html
<!-- br:fragment -->
  ...child nodes...
<!-- /br:fragment -->
```

## Core Helpers (`src/components/_utils.ts`)

- `syncChildren(container, nextNodes)` — Reconciles a container's direct children in place without detaching unchanged nodes (preserving focus, caret, and scroll).
- `renderChildren(container, refs)` — Flattens `ref.nodes()` for each `BrComponent` (including nested `BrFragment`s) and calls `syncChildren()`.
- `syncRange(start, end, nextNodes)` — Reconciles only the sibling nodes strictly between `start` and `end` comments, inserting backwards from `end` so unchanged nodes keep their exact DOM position.
- `clearRange(start, end)` — Removes all nodes strictly between `start` and `end` when both share a parent.
- `onChildrenChange(container, listener, { subtree? })` — Registers a synchronous listener notified whenever `syncChildren()`, `syncRange()`, `clearRange()`, or reactive text updates mutate `container` (or its descendants when `subtree: true`). Used by container components (`BrNavigationRail`, `BrTabs`, `BrList`, `BrComboBox`, `BrScrollArea`) to react to dynamic `BrIf`/`BrFor` children without `MutationObserver`.
- `mountSlotGroup(raw, onSlotChange)` / `unmountSlotGroup(group)` / `collectSlotNodes(group)` — Mounts a `ComponentChild[]` list with captured `DefaultsMap`, collects flattened DOM nodes across nested fragments, and cleans up all slot subscriptions + child components on teardown.

## Invariants When Authoring Multi-Node Components

1. **Always override `.nodes(): Node[]`** to return `[startMarker, ...flattenedChildNodes, endMarker]` (calling `this.element()` first if lazily created).
2. **Never assume a child is a single DOM node.** Always flatten via `child.nodes()` instead of `child.element()`.
3. **Preserve `DefaultsMap` during `.nodes()`** if the component is a provider (see `BrContext.nodes()` and `BrDefault.nodes()`), because nested lazy fragments may instantiate during `child.nodes()`.
4. **Teardown order in `.remove()`:** unsubscribe reactive listeners → remove child components / dispose `State.scope()` → `clearRange(start, end)` → remove `start` and `end` markers → clear marker references so `.element()` can reopen cleanly.
