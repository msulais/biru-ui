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

	test('BrConfig switches control and caption font-size tokens by density while keeping base scale fixed', async ({ page }) => {
		await page.goto('/theming')

		const preview = page.locator('.br\\:config[br\\:background="false"]').first()
		await expect(preview).toHaveAttribute('br:density', 'compact')

		const readSizes = () => preview.evaluate((el) => {
			const probe = (token: string) => {
				const span = document.createElement('span')
				span.style.fontSize = `var(${token})`
				el.appendChild(span)
				const size = getComputedStyle(span).fontSize
				span.remove()
				return size
			}
			return {
				caption: probe('--br-config-font-size-caption'),
				control: probe('--br-config-font-size-control'),
				xs: probe('--br-config-font-size-xs'),
			}
		})

		expect(await readSizes()).toEqual({
			caption: '12px',
			control: '14px',
			xs: '14px',
		})

		await page.getByRole('button', { name: 'Comfortable', exact: true }).click()
		await expect(preview).toHaveAttribute('br:density', 'comfortable')

		expect(await readSizes()).toEqual({
			caption: '14px',
			control: '16px',
			xs: '14px',
		})
	})

	test('BrTable keeps comfortable density rows at 40px minimum height without extra padding bloat', async ({ page }) => {
		await page.goto('/table')

		const rootConfig = page.locator('.br\\:config').first()
		await rootConfig.evaluate((el) => el.setAttribute('br:density', 'comfortable'))

		const table = page.locator('.br\\:table').first()
		await expect(table).toBeVisible()

		const measureRows = () => table.evaluate((el) => {
			const headerRow = el.querySelector('thead tr')!
			const bodyRows = [...el.querySelectorAll('tbody tr')]
			return {
				header: Math.round(headerRow.getBoundingClientRect().height),
				body: bodyRows.map((tr) => Math.round(tr.getBoundingClientRect().height)),
			}
		})

		const withSelection = await measureRows()
		expect(withSelection.header).toBeGreaterThanOrEqual(40)
		expect(withSelection.header).toBeLessThanOrEqual(42)
		for (const h of withSelection.body) {
			expect(h).toBeGreaterThanOrEqual(40)
			expect(h).toBeLessThanOrEqual(42)
		}

		// Plain rows without selection column should still respect the 40px minimum height
		await page.getByLabel('None', { exact: true }).click()
		const withoutSelection = await measureRows()
		expect(withoutSelection.header).toBeGreaterThanOrEqual(40)
		expect(withoutSelection.header).toBeLessThanOrEqual(42)
		for (const h of withoutSelection.body) {
			expect(h).toBeGreaterThanOrEqual(40)
			expect(h).toBeLessThanOrEqual(42)
		}
	})

	test('BrSkeleton renders multi-line shimmer and toggles wrapped content cleanly', async ({ page }) => {
		await page.goto('/skeleton')

		const standalone = page.locator('.br\\:skeleton[br\\:lines="3"]').first()
		await expect(standalone).toBeVisible()
		await expect(standalone.locator('[br\\:line]')).toHaveCount(3)

		const lineWidths = await standalone.locator('[br\\:line]').evaluateAll((els) => (
			els.map((el) => Math.round(el.getBoundingClientRect().width))
		))
		expect(lineWidths[0]).toBeGreaterThan(0)
		expect(lineWidths[2]!).toBeLessThan(lineWidths[0]!)

		const wrappedBtn = page.getByRole('button', { name: 'Read more' })
		await expect(wrappedBtn).toBeHidden()

		await page.locator('input[name="demo-skeleton-card-loading"]').click()
		await expect(wrappedBtn).toBeVisible()
	})
})
