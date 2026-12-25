import { expect, test } from 'playwright/test'

test.describe('BrWysiwygEditor', () => {
	test('formats text, shows floating selection toolbar, and edits links', async ({ page }) => {
		await page.goto('/wysiwyg-editor')

		const editor = page.locator('.br\\:wysiwyg-editor').first()
		const surface = editor.locator('.br\\:wysiwyg-content')
		await expect(surface).toBeVisible()

		// Hovering a toolbar button opens a BrTooltip instead of native [title]
		const boldBtn = editor.locator('[data-br-toolbar] [data-br-cmd="bold"]')
		await expect(boldBtn).not.toHaveAttribute('title')
		await boldBtn.hover()
		const tip = page.locator('.br\\:tooltip:popover-open')
		await expect(tip).toBeVisible({ timeout: 2000 })
		await expect(tip).toContainText('Bold (Ctrl+B)')

		// Clear surface and type fresh text
		await surface.click()
		await page.keyboard.press('Control+a')
		await page.keyboard.press('Backspace')
		await page.keyboard.type('Hello Biru Editor')

		// Select the word "Biru" via Range in browser
		await surface.evaluate((el) => {
			const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
			const textNode = walker.nextNode() as Text
			const idx = textNode.nodeValue!.indexOf('Biru')
			const range = document.createRange()
			range.setStart(textNode, idx)
			range.setEnd(textNode, idx + 4)
			const sel = window.getSelection()!
			sel.removeAllRanges()
			sel.addRange(range)
			document.dispatchEvent(new Event('selectionchange'))
		})

		// Floating toolbar should appear in 'both' mode
		const floating = editor.locator('[data-br-floating-toolbar]')
		await expect(floating).toBeVisible()

		// Click Bold in floating toolbar -> creates flat <span class="b7e4-bold">
		await floating.locator('[data-br-cmd="bold"]').click()
		const boldSpan = surface.locator('span.b7e4-bold')
		await expect(boldSpan).toContainText('Biru')

		// Apply Italic + Underline + Strike onto the same selection -> single flat span, zero nested spans
		await floating.locator('[data-br-cmd="italic"]').click()
		await floating.locator('[data-br-cmd="underline"]').click()
		await floating.locator('[data-br-cmd="strike"]').click()
		await expect(surface.locator('span span')).toHaveCount(0)
		const multiSpan = surface.locator('span').first()
		const multiClass = await multiSpan.getAttribute('class')
		expect(multiClass).toBe('b7e4-bold b7e4-italic b7e4-strike b7e4-underline')
		const multiComputed = await multiSpan.evaluate(el => {
			const cs = getComputedStyle(el)
			return {
				weight: cs.fontWeight,
				style : cs.fontStyle,
				deco  : cs.textDecorationLine,
			}
		})
		expect(Number(multiComputed.weight)).toBeGreaterThanOrEqual(700)
		expect(multiComputed.style).toBe('italic')
		expect(multiComputed.deco).toContain('underline')
		expect(multiComputed.deco).toContain('line-through')

		// Overlapping partial toggle: select "ru Ed" (half styled, half plain) and toggle Italic
		await surface.evaluate((el) => {
			const range = document.createRange()
			const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
			let offset = 0
			let startSet = false
			let node: Text | null
			while ((node = walker.nextNode() as Text | null)) {
				const len = (node.nodeValue ?? '').length
				if (!startSet && offset + len >= 8) {
					range.setStart(node, 8 - offset)
					startSet = true
				}
				if (offset + len >= 13) {
					range.setEnd(node, 13 - offset)
					break
				}
				offset += len
			}
			const sel = window.getSelection()!
			sel.removeAllRanges()
			sel.addRange(range)
			document.dispatchEvent(new Event('selectionchange'))
		})
		await floating.locator('[data-br-cmd="italic"]').click()
		// Still zero nested spans after overlapping multi-style split
		await expect(surface.locator('span span')).toHaveCount(0)

		// Toggle italic again -> removes italic across the entire overlapping slice cleanly
		await floating.locator('[data-br-cmd="italic"]').click()
		await expect(surface.locator('span span')).toHaveCount(0)

		// Re-select "Biru" and apply link via top toolbar Link button
		await surface.evaluate((el) => {
			const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
			let offset = 0
			let startSet = false
			const range = document.createRange()
			let node: Text | null
			while ((node = walker.nextNode() as Text | null)) {
				const len = (node.nodeValue ?? '').length
				if (!startSet && offset + len >= 6) {
					range.setStart(node, 6 - offset)
					startSet = true
				}
				if (offset + len >= 10) {
					range.setEnd(node, 10 - offset)
					break
				}
				offset += len
			}
			const sel = window.getSelection()!
			sel.removeAllRanges()
			sel.addRange(range)
			document.dispatchEvent(new Event('selectionchange'))
		})
		const topBar = editor.locator('[data-br-toolbar]')
		await topBar.locator('[data-br-cmd="link"]').click()

		const urlInput = page.locator('.br\\:wysiwyg-popover input[aria-label="Link URL"]')
		await expect(urlInput).toBeVisible()
		await urlInput.fill('example.com/biru')
		await page.locator('.br\\:wysiwyg-popover button:has-text("Apply")').click()

		const link = surface.locator('a[href="https://example.com/biru"]')
		await expect(link).toBeVisible()
		await expect(link).toHaveAttribute('rel', 'noopener noreferrer')

		// Click link to show top-right Link options button, open its BrMenu, and unlink it
		await link.click()
		const linkBtn = editor.locator('[data-br-options-trigger="link"]')
		await expect(linkBtn).toBeVisible()
		await linkBtn.click()
		const linkMenu = page.locator('.br\\:menu:popover-open')
		await expect(linkMenu).toBeVisible()
		await linkMenu.locator('[data-br-cmd="unlink"]').click()
		await expect(surface.locator('a[href="https://example.com/biru"]')).toHaveCount(0)
	})

	test('supports tables, columns, page breaks, and toolbar mode switching', async ({ page }) => {
		await page.goto('/wysiwyg-editor')

		const editor = page.locator('.br\\:wysiwyg-editor').first()
		const surface = editor.locator('.br\\:wysiwyg-content')
		await expect(surface).toBeVisible()

		// Sample HTML includes table, 2-column block, and page break
		await expect(surface.locator('table')).toBeVisible()
		await expect(surface.locator('div[data-br-columns="2"]')).toBeVisible()
		await expect(surface.locator('hr[data-br-page-break="true"]')).toBeVisible()

		// Click inside table cell -> top-right table options button appears; open menu & add row
		const tableEl = surface.locator('table').first()
		const firstBodyCell = tableEl.locator('tbody td').first()
		const initialRowCount = await tableEl.locator('tbody tr').count()
		await firstBodyCell.click()

		const tableBtn = editor.locator('[data-br-options-trigger="table"]')
		await expect(tableBtn).toBeVisible()

		// Confirm option button sits outside the top-right edge of the focused table cell
		const [cellBox, btnBox] = await Promise.all([
			firstBodyCell.boundingBox(),
			tableBtn.boundingBox(),
		])
		expect(cellBox).not.toBeNull()
		expect(btnBox).not.toBeNull()
		expect(btnBox!.x).toBeGreaterThanOrEqual(cellBox!.x + cellBox!.width)
		expect(btnBox!.x).toBeLessThan(cellBox!.x + cellBox!.width + 20)
		expect(btnBox!.y).toBeGreaterThanOrEqual(cellBox!.y - 4)
		expect(btnBox!.y).toBeLessThan(cellBox!.y + 24)

		await tableBtn.click()
		const tableMenu = page.locator('.br\\:menu:popover-open')
		await expect(tableMenu).toBeVisible()
		await tableMenu.locator('[data-br-cmd="tableAddRowBelow"]').click()
		await expect(tableEl.locator('tbody tr')).toHaveCount(initialRowCount + 1)

		// Click inside Left Column -> option button sits on right edge of Left Column (not outer container)
		const colsEl = surface.locator('div[data-br-columns]').first()
		const leftCol = colsEl.locator('> div[data-br-column]').first()
		const rightCol = colsEl.locator('> div[data-br-column]').nth(1)
		await expect(colsEl).toHaveAttribute('style', /display:\s*grid.*grid-template-columns:\s*1fr 1fr/)
		await leftCol.locator('p').first().click()
		const colsBtn = editor.locator('[data-br-options-trigger="columns"]')
		await expect(colsBtn).toBeVisible()

		const [leftColBox, leftBtnBox] = await Promise.all([
			leftCol.boundingBox(),
			colsBtn.boundingBox(),
		])
		expect(leftColBox).not.toBeNull()
		expect(leftBtnBox).not.toBeNull()
		expect(leftBtnBox!.x).toBeGreaterThanOrEqual(leftColBox!.x + leftColBox!.width)
		expect(leftBtnBox!.x).toBeLessThan(leftColBox!.x + leftColBox!.width + 20)

		// Moving focus to Right Column moves the option button to Right Column's right edge
		await rightCol.locator('p').first().click()
		const [rightColBox, rightBtnBox] = await Promise.all([
			rightCol.boundingBox(),
			colsBtn.boundingBox(),
		])
		expect(rightColBox).not.toBeNull()
		expect(rightBtnBox).not.toBeNull()
		expect(rightBtnBox!.x).toBeGreaterThanOrEqual(rightColBox!.x + rightColBox!.width)

		await colsBtn.click()
		const colsMenu = page.locator('.br\\:menu:popover-open')
		await expect(colsMenu).toBeVisible()
		await colsMenu.locator('[data-br-cmd="columnsConfigure"]').click()

		const colsPopover = page.locator('.br\\:wysiwyg-columns-popover:popover-open')
		await expect(colsPopover).toBeVisible()
		const countInput = colsPopover.locator('input[aria-label="Column count"]')
		await countInput.fill('5')

		// Switch Col 1 to px with 180px width; leave remaining columns as 1fr
		const col1Row = colsPopover.locator('[data-br-col-index="0"]')
		await col1Row.locator('[data-br-col-unit="px"]').click()
		await col1Row.locator('input[aria-label="Column 1 width in px"]').fill('180')
		await colsPopover.locator('[data-br-cmd="columnsApply"]').click()

		const updatedCols = surface.locator('div[data-br-columns="5"]')
		await expect(updatedCols).toBeVisible()
		await expect(updatedCols).toHaveAttribute(
			'style',
			/display:\s*grid;\s*grid-template-columns:\s*180px 1fr 1fr 1fr 1fr/
		)
		await expect(updatedCols.locator('> div[data-br-column]')).toHaveCount(5)

		// Highlight a word so we can verify print-color-adjust: exact on inline highlights too
		await surface.evaluate((el) => {
			const p = el.querySelector('p')!
			const span = document.createElement('span')
			span.setAttribute('style', 'background-color: #fef08a')
			span.textContent = 'Highlighted'
			p.append(' ', span)
		})

		// Verify print media CSS hides toolbar, preserves background colors, and sets page-break behavior
		await page.emulateMedia({ media: 'print' })
		await expect(editor.locator('[data-br-toolbar]')).toBeHidden()
		const breakAfter = await surface.locator('hr[data-br-page-break="true"]').evaluate((el) => {
			return getComputedStyle(el).breakAfter
		})
		expect(breakAfter).toBe('page')

		const printAdjusts = await Promise.all([
			surface.locator('table th').first().evaluate(el => getComputedStyle(el).printColorAdjust),
			surface.locator('span.b7e4-code').first().evaluate(el => getComputedStyle(el).printColorAdjust),
			surface.locator('span[style*="background-color"]').first().evaluate(el => getComputedStyle(el).printColorAdjust),
		])
		expect(printAdjusts).toEqual(['exact', 'exact', 'exact'])
	})

	test('applies font-size and loads local fonts via window.queryLocalFonts', async ({ page }) => {
		await page.addInitScript(() => {
			;(window as unknown as {
				queryLocalFonts?: () => Promise<Array<{
					family: string
					fullName: string
					postscriptName: string
					style: string
				}>>
			}).queryLocalFonts = async () => [
				{ family: 'JetBrains Mono', fullName: 'JetBrains Mono Regular', postscriptName: 'JetBrainsMono-Regular', style: 'Regular' },
				{ family: 'JetBrains Mono', fullName: 'JetBrains Mono Bold', postscriptName: 'JetBrainsMono-Bold', style: 'Bold' },
				{ family: 'Inter Display', fullName: 'Inter Display Regular', postscriptName: 'InterDisplay-Regular', style: 'Regular' },
			]
		})

		await page.goto('/wysiwyg-editor')

		const editor = page.locator('.br\\:wysiwyg-editor').first()
		const surface = editor.locator('.br\\:wysiwyg-content')
		await surface.click()
		await page.keyboard.press('Control+a')
		await page.keyboard.press('Backspace')
		await page.keyboard.type('Custom Font Sample')
		await page.keyboard.press('Control+a')

		// Apply font size 24px via preset, then manual input 22 (normalized to 22px)
		const topBar = editor.locator('[data-br-toolbar]')
		await topBar.locator('[data-br-cmd="fontSize"]').click()
		const sizePopover = page.locator('.br\\:wysiwyg-size-popover:popover-open')
		await expect(sizePopover).toBeVisible()
		await sizePopover.locator('[data-br-font-size="24px"]').click()
		await expect(surface.locator('span[style*="font-size: 24px"]')).toContainText('Custom Font Sample')

		await topBar.locator('[data-br-cmd="fontSize"]').click()
		await expect(sizePopover).toBeVisible()
		const customSizeInput = sizePopover.locator('input[aria-label="Custom font size"]')
		await customSizeInput.fill('22')
		await customSizeInput.press('Enter')
		await expect(surface.locator('span[style*="font-size: 22px"]')).toContainText('Custom Font Sample')

		// Open Font Family popover, load local fonts via queryLocalFonts(), filter, and apply
		await topBar.locator('[data-br-cmd="fontFamily"]').click()
		const fontPopover = page.locator('.br\\:wysiwyg-font-popover:popover-open')
		await expect(fontPopover).toBeVisible()

		const loadBtn = fontPopover.locator('[data-br-cmd="loadLocalFonts"]')
		await expect(loadBtn).toBeVisible()
		await loadBtn.click()
		await expect(loadBtn).toBeHidden()

		await fontPopover.locator('input[aria-label="Search font family"]').fill('JetBrains')
		const jbOption = fontPopover.locator('[data-br-font-option="JetBrains Mono"]')
		await expect(jbOption).toBeVisible()
		await jbOption.click()

		const styledSpan = surface.locator('span').first()
		const styleAttr = await styledSpan.getAttribute('style')
		expect(styleAttr).toContain("font-family: 'JetBrains Mono'")
		expect(styleAttr).toContain('font-size: 22px')
		await expect(surface.locator('span span')).toHaveCount(0)

		// Apply a text color swatch then reset to Automatic
		await topBar.locator('[data-br-cmd="textColor"]').click()
		const colorPopover = page.locator('.br\\:wysiwyg-color-popover:popover-open')
		await expect(colorPopover).toBeVisible()
		await colorPopover.locator('button[aria-label="#dc2626"]').click()
		expect(await surface.locator('span').first().getAttribute('style')).toContain('color: #dc2626')

		await colorPopover.locator('[data-br-cmd="textColorAutomatic"]').click()
		const afterAutoStyle = await surface.locator('span').first().getAttribute('style')
		expect(afterAutoStyle).not.toContain('color:')
		expect(afterAutoStyle).toContain('font-size: 22px')
	})

	test('drags top ruler handles to adjust margin-left and margin-right on selected block only', async ({ page }) => {
		await page.goto('/wysiwyg-editor')

		const editor = page.locator('.br\\:wysiwyg-editor').first()
		const surface = editor.locator('.br\\:wysiwyg-content')
		const ruler = editor.locator('[data-br-ruler]')
		await expect(ruler).toBeVisible()

		// Use two distinct blocks already in the sample document: <h2> and <p>
		const firstBlock = surface.locator('h2').first()
		const secondBlock = surface.locator('> p').first()
		await expect(firstBlock).toBeVisible()
		await expect(secondBlock).toBeVisible()

		// Place caret in first block (<h2>) and drag left + right ruler handles
		await firstBlock.click()

		const leftHandle = editor.locator('[data-br-ruler-handle="left"]')
		const leftBox = (await leftHandle.boundingBox())!
		await page.mouse.move(leftBox.x + leftBox.width / 2, leftBox.y + leftBox.height / 2)
		await page.mouse.down()
		await page.mouse.move(leftBox.x + leftBox.width / 2 + 48, leftBox.y + leftBox.height / 2, { steps: 5 })
		await page.mouse.up()

		const rightHandle = editor.locator('[data-br-ruler-handle="right"]')
		const rightBox = (await rightHandle.boundingBox())!
		await page.mouse.move(rightBox.x + rightBox.width / 2, rightBox.y + rightBox.height / 2)
		await page.mouse.down()
		await page.mouse.move(rightBox.x + rightBox.width / 2 - 64, rightBox.y + rightBox.height / 2, { steps: 5 })
		await page.mouse.up()

		// Only the first block gets margin-left / margin-right; second stays at 0
		const [firstMargins, secondMargins] = await Promise.all([
			firstBlock.evaluate(el => ({
				left : Number.parseFloat(getComputedStyle(el).marginLeft),
				right: Number.parseFloat(getComputedStyle(el).marginRight),
			})),
			secondBlock.evaluate(el => ({
				left : Number.parseFloat(getComputedStyle(el).marginLeft),
				right: Number.parseFloat(getComputedStyle(el).marginRight),
			})),
		])
		expect(firstMargins.left).toBeGreaterThanOrEqual(40)
		expect(firstMargins.right).toBeGreaterThanOrEqual(56)
		expect(secondMargins.left).toBe(0)
		expect(secondMargins.right).toBe(0)

		// Moving caret to second block resets ruler handles to 0; returning to first restores them
		await secondBlock.click()
		await expect(leftHandle).toHaveAttribute('aria-valuenow', '0')
		await expect(rightHandle).toHaveAttribute('aria-valuenow', '0')

		await firstBlock.click()
		expect(Number(await leftHandle.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(40)
		expect(Number(await rightHandle.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(56)

		// Double-clicking left handle resets first block's margin-left to 0
		await leftHandle.dblclick()
		await expect(leftHandle).toHaveAttribute('aria-valuenow', '0')
		expect(await firstBlock.evaluate(el => Number.parseFloat(getComputedStyle(el).marginLeft))).toBe(0)

		// Drag First-line indent (top ▼) 32px right -> positive text-indent, margin-left stays 0
		const firstLineHandle = editor.locator('[data-br-ruler-handle="firstLine"]')
		const flBox = (await firstLineHandle.boundingBox())!
		await page.mouse.move(flBox.x + flBox.width / 2, flBox.y + flBox.height / 2)
		await page.mouse.down()
		await page.mouse.move(flBox.x + flBox.width / 2 + 32, flBox.y + flBox.height / 2, { steps: 5 })
		await page.mouse.up()

		const afterFirstLine = await firstBlock.evaluate(el => ({
			marginLeft: Number.parseFloat(getComputedStyle(el).marginLeft),
			textIndent: Number.parseFloat(getComputedStyle(el).textIndent),
		}))
		expect(afterFirstLine.marginLeft).toBe(0)
		expect(afterFirstLine.textIndent).toBeGreaterThanOrEqual(24)

		// Drag Hanging / continuation-line indent (middle ▲) 56px right -> margin-left increases,
		// while first-line absolute position stays fixed (text-indent becomes negative)
		const hangingHandle = editor.locator('[data-br-ruler-handle="hanging"]')
		const hangBox = (await hangingHandle.boundingBox())!
		await page.mouse.move(hangBox.x + hangBox.width / 2, hangBox.y + hangBox.height / 2)
		await page.mouse.down()
		await page.mouse.move(hangBox.x + hangBox.width / 2 + 56, hangBox.y + hangBox.height / 2, { steps: 5 })
		await page.mouse.up()

		const afterHanging = await firstBlock.evaluate(el => ({
			marginLeft: Number.parseFloat(getComputedStyle(el).marginLeft),
			textIndent: Number.parseFloat(getComputedStyle(el).textIndent),
		}))
		expect(afterHanging.marginLeft).toBeGreaterThanOrEqual(48)
		expect(afterHanging.textIndent).toBeLessThan(0)
		expect(afterHanging.marginLeft + afterHanging.textIndent).toBe(afterFirstLine.textIndent)

		// Focus Right Column -> ruler left & right handles align with Right Column's inner content edges
		const rightCol = surface.locator('div[data-br-columns] > div[data-br-column]').nth(1)
		const rightColP = rightCol.locator('p').first()
		await rightColP.click()

		const [colInner, colLeftHandleBox, colRightHandleBox] = await Promise.all([
			rightCol.evaluate((el) => {
				const r = el.getBoundingClientRect()
				const cs = getComputedStyle(el)
				return {
					left : r.left + Number.parseFloat(cs.borderLeftWidth) + Number.parseFloat(cs.paddingLeft),
					right: r.right - Number.parseFloat(cs.borderRightWidth) - Number.parseFloat(cs.paddingRight),
				}
			}),
			leftHandle.boundingBox(),
			rightHandle.boundingBox(),
		])
		expect(Math.abs((colLeftHandleBox!.x + colLeftHandleBox!.width / 2) - colInner.left)).toBeLessThanOrEqual(3)
		expect(Math.abs((colRightHandleBox!.x + colRightHandleBox!.width / 2) - colInner.right)).toBeLessThanOrEqual(3)

		// Dragging left handle inside Right Column indents Right Column's paragraph
		await page.mouse.move(colLeftHandleBox!.x + colLeftHandleBox!.width / 2, colLeftHandleBox!.y + colLeftHandleBox!.height / 2)
		await page.mouse.down()
		await page.mouse.move(colLeftHandleBox!.x + colLeftHandleBox!.width / 2 + 24, colLeftHandleBox!.y + colLeftHandleBox!.height / 2, { steps: 4 })
		await page.mouse.up()
		expect(await rightColP.evaluate(el => Number.parseFloat(getComputedStyle(el).marginLeft))).toBeGreaterThanOrEqual(20)

		// Focus middle table cell ("12,400") -> ruler handles align with cell's inner edges & indent cell text
		const tableEl = surface.locator('table').first()
		const midCell = tableEl.locator('tbody tr').first().locator('td').nth(1)
		await midCell.click()

		const [cellInner, cellLeftHandleBox, cellRightHandleBox] = await Promise.all([
			midCell.evaluate((el) => {
				const r = el.getBoundingClientRect()
				const cs = getComputedStyle(el)
				return {
					left : r.left + Number.parseFloat(cs.borderLeftWidth) + Number.parseFloat(cs.paddingLeft),
					right: r.right - Number.parseFloat(cs.borderRightWidth) - Number.parseFloat(cs.paddingRight),
				}
			}),
			leftHandle.boundingBox(),
			rightHandle.boundingBox(),
		])
		expect(Math.abs((cellLeftHandleBox!.x + cellLeftHandleBox!.width / 2) - cellInner.left)).toBeLessThanOrEqual(3)
		expect(Math.abs((cellRightHandleBox!.x + cellRightHandleBox!.width / 2) - cellInner.right)).toBeLessThanOrEqual(3)

		await page.mouse.move(cellLeftHandleBox!.x + cellLeftHandleBox!.width / 2, cellLeftHandleBox!.y + cellLeftHandleBox!.height / 2)
		await page.mouse.down()
		await page.mouse.move(cellLeftHandleBox!.x + cellLeftHandleBox!.width / 2 + 20, cellLeftHandleBox!.y + cellLeftHandleBox!.height / 2, { steps: 4 })
		await page.mouse.up()

		const cellP = midCell.locator('p').first()
		await expect(cellP).toBeVisible()
		expect(await cellP.evaluate(el => Number.parseFloat(getComputedStyle(el).marginLeft))).toBeGreaterThanOrEqual(16)
		expect(await tableEl.evaluate(el => Number.parseFloat(getComputedStyle(el).marginLeft))).toBe(0)
	})

	test('positions an image relative to its block (in front / behind text) and drags it', async ({ page }) => {
		await page.goto('/wysiwyg-editor')

		const editor = page.locator('.br\\:wysiwyg-editor').first()
		const surface = editor.locator('.br\\:wysiwyg-content')
		const topBar = editor.locator('[data-br-toolbar]')

		// Insert a 1x1 PNG data-URL signature image via the Image popover
		await surface.locator('> p').first().click()
		await topBar.locator('[data-br-cmd="image"]').click()
		const imgPopover = page.locator('.br\\:wysiwyg-popover:popover-open')
		await expect(imgPopover).toBeVisible()
		await imgPopover.locator('input[aria-label="Image URL"]').fill(
			'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
		)
		await imgPopover.locator('input[aria-label="Image alt text"]').fill('Signature')
		await imgPopover.locator('button:has-text("Insert")').click()

		const img = surface.locator('img[alt="Signature"]')
		await expect(img).toBeVisible()

		// Click image -> open top-right Image options menu -> Position -> In front of text
		await img.click()
		const imgOptsBtn = editor.locator('[data-br-options-trigger="image"]')
		await expect(imgOptsBtn).toBeVisible()
		await imgOptsBtn.click()

		const imgMenu = page.locator('.br\\:menu:popover-open').first()
		await expect(imgMenu).toBeVisible()
		await imgMenu.getByRole('menuitem', { name: 'Position' }).click()
		await page.locator('[data-br-cmd="img-pos-front"]').click()

		await expect(img).toHaveAttribute('data-br-position', 'front')
		const posStyle = await img.evaluate(el => ({
			position: getComputedStyle(el).position,
			zIndex  : getComputedStyle(el).zIndex,
			parentPos: getComputedStyle(el.parentElement!).position,
		}))
		expect(posStyle.position).toBe('absolute')
		expect(posStyle.zIndex).toBe('2')
		expect(posStyle.parentPos).toBe('relative')

		// Give image a visible width then drag SE corner resize handle to widen it
		await img.evaluate(el => {
			;(el as HTMLImageElement).style.width = '80px'
		})
		await img.click()
		const seHandle = editor.locator('[data-br-resize-handle="se"]')
		await expect(seHandle).toBeVisible()
		const seBox = (await seHandle.boundingBox())!
		await page.mouse.move(seBox.x + seBox.width / 2, seBox.y + seBox.height / 2)
		await page.mouse.down()
		await page.mouse.move(seBox.x + seBox.width / 2 + 60, seBox.y + seBox.height / 2, { steps: 5 })
		await page.mouse.up()

		const resizedWidth = await img.evaluate(el => Number.parseFloat((el as HTMLElement).style.width))
		expect(resizedWidth).toBeGreaterThanOrEqual(130)

		// Drag positioned image body directly to move it relative to its anchor block
		const box = (await img.boundingBox())!
		await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
		await page.mouse.down()
		await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 20, { steps: 5 })
		await page.mouse.up()

		const dragged = await img.evaluate(el => ({
			left: Number.parseFloat((el as HTMLElement).style.left),
			top : Number.parseFloat((el as HTMLElement).style.top),
		}))
		expect(dragged.left).toBeGreaterThanOrEqual(36)
		expect(dragged.top).toBeGreaterThanOrEqual(16)
	})

	test('opens HTML source dialog from toolbar and edits document HTML directly', async ({ page }) => {
		await page.goto('/wysiwyg-editor')

		const editor = page.locator('.br\\:wysiwyg-editor').first()
		const surface = editor.locator('.br\\:wysiwyg-content')
		const topBar = editor.locator('[data-br-toolbar]')

		await topBar.locator('[data-br-cmd="source"]').click()
		const dialog = page.locator('dialog.br\\:wysiwyg-source-dialog[open]')
		await expect(dialog).toBeVisible()

		const textarea = dialog.locator('textarea[aria-label="HTML source code"]')
		await expect(textarea).toBeVisible()
		const currentHtml = await textarea.inputValue()
		expect(currentHtml).toContain('Quarterly Product Brief')

		// Edit HTML directly (including an unsafe script tag that must be stripped on apply)
		await textarea.fill('<h1>Edited Source</h1>\n<p><strong>Direct</strong> edit</p><script>alert(1)</script>')
		await dialog.locator('[data-br-cmd="applyHtmlSource"]').click()

		await expect(dialog).toHaveCount(0)
		await expect(surface.locator('h1')).toHaveText('Edited Source')
		await expect(surface.locator('span.b7e4-bold')).toHaveText('Direct')
		await expect(surface.locator('script')).toHaveCount(0)
	})

	test('supports horizontal scroll toolbar via BrScrollArea and white paper mode', async ({ page }) => {
		await page.goto('/wysiwyg-editor')

		const editor = page.locator('.br\\:wysiwyg-editor').first()
		const surface = editor.locator('.br\\:wysiwyg-content')
		const toolbar = editor.locator('[data-br-toolbar]')
		const viewport = toolbar.locator('> [br\\:viewport]')
		await expect(toolbar).toBeVisible()
		await expect(toolbar).not.toHaveAttribute('data-br-toolbar-scroll', 'true')

		// Enable "Horizontal scroll toolbar" switch in demo controls
		await page.locator('label', { hasText: 'Horizontal scroll toolbar' }).click()
		await expect(editor).toHaveAttribute('br:toolbar-scroll', 'true')
		await expect(toolbar).toHaveAttribute('data-br-toolbar-scroll', 'true')
		await expect(toolbar).toHaveAttribute('br:controls', 'auto')

		// Single-row layout overflows horizontally inside BrScrollArea viewport and shows end arrow
		const metrics = await viewport.evaluate(el => ({
			scrollWidth: el.scrollWidth,
			clientWidth: el.clientWidth,
		}))
		expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth)

		const endControl = toolbar.locator('> [br\\:control="end"] button')
		await expect(endControl).toBeVisible()
		await endControl.click()
		await expect.poll(async () => viewport.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)

		// Enable "Paper mode" switch -> forces white paper (#ffffff) and dark ink (#0f172a)
		await page.locator('label', { hasText: 'Paper mode' }).click()
		await expect(editor).toHaveAttribute('br:paper', 'true')
		const paperColors = await surface.evaluate(el => {
			const cs = getComputedStyle(el)
			return { bg: cs.backgroundColor, color: cs.color }
		})
		expect(paperColors.bg).toBe('rgb(255, 255, 255)')
		expect(paperColors.color).toBe('rgb(15, 23, 42)')
	})
})
