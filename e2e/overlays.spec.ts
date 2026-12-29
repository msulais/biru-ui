import { expect, test } from 'playwright/test'

test.describe('Overlays (Top Layer)', () => {
	test('BrPopover opens anchored near trigger on first open and closes via Escape', async ({ page }) => {
		await page.goto('/popover')

		const trigger = page.getByRole('button', { name: 'Open Anchored Popover' })
		await trigger.scrollIntoViewIfNeeded()
		await expect(trigger).toBeVisible()

		await trigger.click()
		const triggerBox = await trigger.boundingBox()
		expect(triggerBox).not.toBeNull()
		const popover = page.locator('.br\\:popover:popover-open')
		await expect(popover).toBeVisible()

		const coords = await popover.evaluate((el) => {
			const style = getComputedStyle(el)
			const rect = el.getBoundingClientRect()
			return {
				x: style.getPropertyValue('--br-popover-x').trim(),
				y: style.getPropertyValue('--br-popover-y').trim(),
				left: rect.left,
				top: rect.top,
				bottom: rect.bottom,
			}
		})

		expect(coords.x).not.toBe('0px')
		expect(coords.y).not.toBe('0px')
		const below = coords.top >= triggerBox!.y + triggerBox!.height - 2
		const above = coords.bottom <= triggerBox!.y + 2
		expect(below || above).toBe(true)
		expect(Math.abs(coords.left - triggerBox!.x)).toBeLessThan(200)

		await page.keyboard.press('Escape')
		await expect(popover).toHaveCount(0)
	})

	test('BrPopover opens pointer popover near pointer coordinates', async ({ page }) => {
		await page.goto('/popover')

		const trigger = page.getByRole('button', { name: 'Open Pointer Popover' })
		await expect(trigger).toBeVisible()
		const box = await trigger.boundingBox()
		expect(box).not.toBeNull()

		const clickX = box!.x + box!.width / 2
		const clickY = box!.y + box!.height / 2
		await page.mouse.click(clickX, clickY)

		const popover = page.locator('.br\\:popover:popover-open')
		await expect(popover).toBeVisible()

		const coords = await popover.evaluate((el) => {
			const style = getComputedStyle(el)
			return {
				x: style.getPropertyValue('--br-popover-x').trim(),
				y: style.getPropertyValue('--br-popover-y').trim(),
			}
		})
		expect(coords.x).not.toBe('0px')
		expect(coords.y).not.toBe('0px')

		await page.keyboard.press('Escape')
		await expect(popover).toHaveCount(0)
	})

	test('BrMenu opens anchored on first open, supports keyboard nav, and closes on select', async ({ page }) => {
		await page.goto('/menu')

		const trigger = page.getByRole('button', { name: 'Open Menu' })
		await trigger.scrollIntoViewIfNeeded()
		await expect(trigger).toBeVisible()

		await trigger.click()
		const triggerBox = await trigger.boundingBox()
		expect(triggerBox).not.toBeNull()
		const menu = page.locator('.br\\:menu:popover-open')
		await expect(menu).toBeVisible()
		await expect(menu).toHaveAttribute('role', 'menu')

		const coords = await menu.evaluate((el) => {
			const style = getComputedStyle(el)
			const rect = el.getBoundingClientRect()
			return {
				x: style.getPropertyValue('--br-popover-x').trim(),
				y: style.getPropertyValue('--br-popover-y').trim(),
				left: rect.left,
				top: rect.top,
				bottom: rect.bottom,
			}
		})
		expect(coords.x).not.toBe('0px')
		expect(coords.y).not.toBe('0px')
		const below = coords.top >= triggerBox!.y + triggerBox!.height - 2
		const above = coords.bottom <= triggerBox!.y + 2
		expect(below || above).toBe(true)
		expect(Math.abs(coords.left - triggerBox!.x)).toBeLessThan(200)

		await page.keyboard.press('ArrowDown')
		const renameItem = page.getByRole('menuitem', { name: /Rename/ })
		await expect(renameItem).toBeFocused()

		await renameItem.click()
		await expect(menu).toHaveCount(0)
		await expect(page.getByText('lastAction=Rename')).toBeVisible()
	})

	test('BrMenu and BrPopover match anchor min-width on above/center/bottom placements only', async ({ page }) => {
		await page.goto('/menu')

		// Sidebar "Options" button opens a CenterTopToRight BrMenu above it
		const optionsBtn = page.getByRole('button', { name: 'Demo options' })
		await expect(optionsBtn).toBeVisible()
		const optionsBox = await optionsBtn.boundingBox()
		expect(optionsBox).not.toBeNull()

		await optionsBtn.click()
		const optionsMenu = page.locator('.br\\:menu:popover-open')
		await expect(optionsMenu).toBeVisible()

		const menuMetrics = await optionsMenu.evaluate((el) => ({
			width: el.getBoundingClientRect().width,
			minWidthVar: el.style.getPropertyValue('--br-popover-min-width').trim(),
		}))
		expect(menuMetrics.minWidthVar).not.toBe('')
		expect(menuMetrics.width).toBeGreaterThanOrEqual(optionsBox!.width - 1)

		await page.keyboard.press('Escape')
		await expect(optionsMenu).toHaveCount(0)

		// On /popover, matchAnchorWidth defaults to false and applies only when enabled on Center* positions
		await page.goto('/popover')
		const trigger = page.getByRole('button', { name: 'Open Anchored Popover' })
		await trigger.scrollIntoViewIfNeeded()
		await trigger.click()
		const defaultPopover = page.locator('.br\\:popover:popover-open')
		await expect(defaultPopover).toBeVisible()
		const defaultMinWidth = await defaultPopover.evaluate(
			(el) => el.style.getPropertyValue('--br-popover-min-width').trim()
		)
		expect(defaultMinWidth).toBe('')
		await page.keyboard.press('Escape')

		await page.getByRole('switch', { name: 'Match anchor width' }).click()
		await trigger.click()
		const matchedPopover = page.locator('.br\\:popover:popover-open')
		await expect(matchedPopover).toBeVisible()
		const matchedMinWidth = await matchedPopover.evaluate(
			(el) => el.style.getPropertyValue('--br-popover-min-width').trim()
		)
		expect(matchedMinWidth).not.toBe('')
		await page.keyboard.press('Escape')

		const rightCenterRadio = page.getByRole('radio', { name: 'RightCenter' })
		await rightCenterRadio.click()
		await trigger.click()
		const sidePopover = page.locator('.br\\:popover:popover-open')
		await expect(sidePopover).toBeVisible()
		const sideMinWidth = await sidePopover.evaluate(
			(el) => el.style.getPropertyValue('--br-popover-min-width').trim()
		)
		expect(sideMinWidth).toBe('')
		await page.keyboard.press('Escape')
	})

	test('BrDialog opens modally, dismisses with Escape, and resolves returnValue', async ({ page }) => {
		await page.goto('/dialog')

		const openBtn = page.getByRole('button', { name: 'Open Dialog' })
		await openBtn.click()

		const dialog = page.locator('dialog.br\\:dialog')
		await expect(dialog).toBeVisible()
		await expect(dialog).toHaveAttribute('aria-modal', 'true')

		await page.keyboard.press('Escape')
		await expect(dialog).toHaveCount(0)
		await expect(page.getByText('Last result: dismissed')).toBeVisible()

		await openBtn.click()
		await expect(dialog).toBeVisible()
		await dialog.getByRole('button', { name: 'Confirm' }).click()
		await expect(dialog).toHaveCount(0)
		await expect(page.getByText('Last result: confirm')).toBeVisible()
	})

	test('BrDrawer opens on right edge, dismisses with Escape, and resolves returnValue', async ({ page }) => {
		await page.goto('/drawer')

		const openBtn = page.getByRole('button', { name: 'Open Drawer' })
		await openBtn.click()

		const drawer = page.locator('dialog.br\\:drawer')
		await expect(drawer).toBeVisible()
		await expect(drawer).toHaveAttribute('br:side', 'right')

		await page.keyboard.press('Escape')
		await expect(drawer).toHaveCount(0)
		await expect(page.getByText('Last result: dismissed')).toBeVisible()

		await openBtn.click()
		await expect(drawer).toBeVisible()
		await drawer.getByRole('button', { name: 'Apply' }).click()
		await expect(drawer).toHaveCount(0)
		await expect(page.getByText('Last result: apply')).toBeVisible()
	})
})
