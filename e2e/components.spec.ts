import { expect, test } from 'playwright/test'

test.describe('Core Components & Demo Shell', () => {
	test('loads overview and routes across demo pages without errors', async ({ page }) => {
		const errors: string[] = []
		page.on('pageerror', (err) => errors.push(err.message))
		page.on('console', (msg) => {
			if (msg.type() === 'error') {
				errors.push(msg.text())
			}
		})

		await page.goto('/')
		await expect(page.locator('.br\\:config').first()).toBeVisible()

		for (const route of ['/tabs', '/tooltip', '/snackbar', '/config']) {
			await page.goto(route)
			await expect(page.locator('.br\\:config').first()).toBeVisible()
		}

		expect(errors).toEqual([])
	})

	test('BrTooltip opens in the top layer positioned near trigger on focus', async ({ page }) => {
		await page.goto('/tooltip')

		const trigger = page.getByRole('button', { name: 'Hover / Hold / Focus' })
		await expect(trigger).toBeVisible()
		await trigger.hover()

		const tooltip = page.locator('.br\\:tooltip:popover-open')
		await expect(tooltip).toBeVisible({ timeout: 2000 })
		await expect(tooltip).toHaveAttribute('role', 'tooltip')

		const coords = await tooltip.evaluate((el) => {
			const style = getComputedStyle(el)
			return {
				x: style.getPropertyValue('--br-popover-x').trim(),
				y: style.getPropertyValue('--br-popover-y').trim(),
			}
		})
		expect(coords.x).not.toBe('0px')
		expect(coords.y).not.toBe('0px')

		await page.mouse.move(0, 0)
		await expect(tooltip).toHaveCount(0)
	})

	test('BrTabs switches active tab and updates aria-selected', async ({ page }) => {
		await page.goto('/tabs')

		const tablist = page.getByRole('tablist').first()
		await expect(tablist).toBeVisible()

		const tabs = tablist.getByRole('tab')
		const count = await tabs.count()
		expect(count).toBeGreaterThanOrEqual(2)

		await tabs.nth(1).click()
		await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
		await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'false')
	})

	test('BrSnackBar opens, displays notification, and dismisses', async ({ page }) => {
		await page.goto('/snackbar')

		await page.getByRole('button', { name: 'Open SnackBar' }).click()
		const snackbar = page.locator('.br\\:snackbar')
		await expect(snackbar).toBeVisible()
		await expect(snackbar).toContainText('Notification #1')

		await page.getByRole('button', { name: 'Dismiss All' }).click()
		await expect(snackbar).toHaveCount(0)
		await expect(page.getByText('Last result: #1 -> "dismiss-all"')).toBeVisible()
	})
})
