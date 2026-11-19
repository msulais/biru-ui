import './styles/variables.scss'
import './styles/global.scss'
import * as Icons from "./enums/icons.enum.js"
import { BrButton } from "./components/button"
import { State } from "./utils/state"
import { BrText } from './components/text'
import { BrIcon } from './components/icon'
import { BrLinkButton } from './components/link-button.js'
import { BrHeading } from './components/heading'
import { BrParagraph } from './components/paragraph'
import { BrPopover } from './components/popover'
import { BrDialog } from './components/dialog'
import { BrSpan } from './components/span.js'

function main(): void {
	const root = document.querySelector('#app') ?? document.body
	const count = new State(0)
	const a = State.merge(() => `Count: ${count.value}`)
	const btn = new BrButton([
		new BrIcon(Icons.AccountBalance),
		new BrText(a),
	], {
		variant: [
			BrButton.Variant.Filled,
		],
		size: BrButton.Size.Small,
		events: {
			click: () => count.set(v => v + 1),
		}
	})

	const h1 = document.createElement('h1')
	count.subscribe(v => {
		h1.textContent = '<tada>: ' + v
	})

	const popover: BrPopover = new BrPopover([
		new BrHeading([new BrText('Popover Title')], { level: BrHeading.Level.H4 }),
		new BrParagraph([new BrText('Mounted lazily into body only while open.')]),
		new BrButton([
			new BrIcon(Icons.Close),
			new BrText('Close')
		], {
			variant: [BrButton.Variant.Filled],
			size: BrButton.Size.Small,
			events: {
				click: () => popover.hide(),
			},
			style: {
				'margin-top': '.5rem'
			}
		}),
	], {
		mode: 'manual',
		role: BrPopover.Role.Dialog,
		ariaLabel: 'Example popover',
	})

	const popoverBtn = new BrButton([new BrText('Open Popover')], {
		variant: [BrButton.Variant.Tonal],
		events: {
			click: (ev) => BrPopover.open(popover, {
				anchor: ev.currentTarget as HTMLElement,
				position: BrPopover.Position.CenterBottomToRight,
			}),
		},
	})

	const pointerPopover = new BrPopover([
		new BrSpan('Nightmare'),
		new BrHeading([new BrText('Pointer Popover')], { level: BrHeading.Level.H4 }),
		new BrParagraph([new BrText('Positioned at the pointer when no anchor is given.')]),
	], {
		role: BrPopover.Role.Dialog,
		ariaLabel: 'Pointer popover',
	})

	const pointerPopoverBtn = new BrButton([new BrText('Pointer Popover')], {
		variant: [BrButton.Variant.Outlined],
		events: {
			click: () => BrPopover.open(pointerPopover),
		},
	})

	const dialogResult = new State('none')
	const dialog: BrDialog = new BrDialog([
		new BrParagraph([new BrText('This modal dialog unmounts after closing.')]),
	], {
		header: [
			new BrText('Confirm Action?'),
		],
		footer: [
			new BrButton([new BrText('Cancel')], {
				variant: [BrButton.Variant.Outlined],
				events: {
					click: () => dialog.close('cancel'),
				},
			}),
			new BrButton([new BrText('Confirm')], {
				variant: [BrButton.Variant.Filled],
				events: {
					click: () => dialog.close('confirm'),
				},
			}),
		],
		role: BrDialog.Role.Dialog,
		ariaLabel: 'Confirm action dialog',
	})

	const dialogBtn = new BrButton([new BrText('Open Dialog')], {
		variant: [BrButton.Variant.Filled],
		events: {
			click: async () => {
				const result = await BrDialog.open(dialog)
				dialogResult.set(result || 'dismissed')
			},
		},
	})

	const dialogResultText = new BrParagraph([
		new BrText(State.merge(() => `Dialog result: ${dialogResult.value}`)),
	])

	root.append(
		btn.element(),
		h1,
		new BrLinkButton([
			new BrText('Something in the air')
		], {
			href: '#',
			size: BrLinkButton.Size.Small
		}).element(),
		popoverBtn.element(),
		pointerPopoverBtn.element(),
		dialogBtn.element(),
		dialogResultText.element(),
	)
}

main()
