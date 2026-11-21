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
import { BrCheckBox } from './components/checkbox'
import { BrRadioButton } from './components/radio-button'
import { BrSwitch } from './components/switch'
import { BrSlider } from './components/slider'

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

	const agreed = new State(false)
	const agreeIndeterminate = new State(true)
	const agreeCheckBox = new BrCheckBox([
		new BrText('Accept terms & conditions'),
	], {
		name: 'terms',
		value: 'accepted',
		checked: agreed,
		indeterminate: agreeIndeterminate,
	})
	const checkBoxStatusText = new BrParagraph([
		new BrText(State.merge(() => (
			`Terms checked: ${agreed.value}, indeterminate: ${agreeIndeterminate.value}`
		))),
	])

	const optLight = new State(true)
	const optDark = new State(false)
	const optSystem = new State(false)
	const selectedOption = State.merge(() => {
		if (optLight.value) {
			return 'Light'
		}
		if (optDark.value) {
			return 'Dark'
		}
		if (optSystem.value) {
			return 'System'
		}
		return 'None'
	})
	const radioLight = new BrRadioButton([new BrText('Light')], {
		name: 'theme-choice',
		value: 'light',
		checked: optLight,
	})
	const radioDark = new BrRadioButton([new BrText('Dark')], {
		name: 'theme-choice',
		value: 'dark',
		checked: optDark,
	})
	const radioSystem = new BrRadioButton([new BrText('System')], {
		name: 'theme-choice',
		value: 'system',
		checked: optSystem,
	})
	const radioResultText = new BrParagraph([
		new BrText(State.merge(() => `Selected option: ${selectedOption.value}`)),
	])

	const notificationsEnabled = new State(true)
	const notificationsSwitch = new BrSwitch([new BrText('Enable notifications')], {
		name: 'notifications',
		checked: notificationsEnabled,
	})
	const switchStatusText = new BrParagraph([
		new BrText(State.merge(() => `Notifications: ${notificationsEnabled.value}`)),
	])

	const volume = new State(45)
	const volumeSlider = new BrSlider({
		name: 'volume',
		min: 0,
		max: 100,
		step: 5,
		value: volume,
		ariaLabel: 'Volume',
		ariaValueText: State.merge(() => `${volume.value}%`),
	})
	const sliderStatusText = new BrParagraph([
		new BrText(State.merge(() => `Volume: ${volume.value}%`)),
	])

	root.append(
		btn.element(),
		h1,
		new BrLinkButton([
			new BrText('Something in the air'),
			new BrSpan('Tada' + ' bro', {
				style: {
					'font-weight': 'bold',
					color: 'blue'
				}
			})
		], {
			href: '#',
			size: BrLinkButton.Size.Small
		}).element(),
		popoverBtn.element(),
		pointerPopoverBtn.element(),
		dialogBtn.element(),
		dialogResultText.element(),
		agreeCheckBox.element(),
		checkBoxStatusText.element(),
		radioLight.element(),
		radioDark.element(),
		radioSystem.element(),
		radioResultText.element(),
		notificationsSwitch.element(),
		switchStatusText.element(),
		volumeSlider.element(),
		sliderStatusText.element(),
	)
}

main()
