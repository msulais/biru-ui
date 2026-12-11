import type { DemoPage } from '../types'
import type { BrFilePickerAreaVariant } from '../../components/file-picker-area/file-picker-area'
import { UploadFile } from '../../enums/icons.enum'
import { State } from '../../utils/state'
import { BrButton } from '../../components/button/button'
import { BrElement } from '../../components/element/element'
import { BrFilePickerArea } from '../../components/file-picker-area/file-picker-area'
import { BrRadioButton } from '../../components/radio-button/radio-button'
import { BrSwitch } from '../../components/switch/switch'
import { controlField, el, playground } from '../helpers'

const VARIANTS: { label: string, value: BrFilePickerAreaVariant }[] = [
	{ label: 'Outlined', value: BrFilePickerArea.Variant.Outlined },
	{ label: 'Tonal', value: BrFilePickerArea.Variant.Tonal },
]

/** Demo page definition for `BrFilePickerArea`. */
export const filePickerAreaPage: DemoPage = {
	id: 'file-picker-area',
	category: 'Form Controls',
	title: 'File Picker Area',
	subtitle: 'BrFilePickerArea',
	icon: UploadFile,
	keywords: [
		'file',
		'folder',
		'directory',
		'upload',
		'dropzone',
		'drag',
		'drop',
		'picker',
		'input',
	],
	description: 'Drag-and-drop and click-to-browse file picker area supporting folder '
		+ 'selection (directory), accept/size/count validation, custom action children, and an '
		+ 'optional built-in file/folder list with remove buttons.',
	api: {
		importFrom: './components/file-picker-area/file-picker-area',
		exports: [
			'BrFilePickerArea',
			'type BrFilePickerAreaVariant',
			'type BrFilePickerRejectionReason',
			'type BrFilePickerRejection',
			'type BrFilePickerAreaLabels',
			'type BrFilePickerAreaParts',
			'type BrFilePickerAreaOptions',
			'type BrFilePickerAreaDefaultOptions',
		],
		signatures: [
			'new BrFilePickerArea(options?: BrFilePickerAreaOptions, children?: OptionalComponentChildren)',
			'new BrFilePickerArea.Default(defaults: BrFilePickerAreaDefaultOptions, options: BrDefaultProviderOptions, children?: BrDefaultChildren)',
		],
		extends: "BrElement<'div'>",
		extendsPageId: 'element',
		domElement: '<div class="br:file-picker-area">',
		rootClass: 'br:file-picker-area',
		stylesheet: 'src/components/file-picker-area/file-picker-area.scss',
	},
	example: [
		{
			title: 'File & Folder Picker with Built-in List & Custom Button',
			code: [
				"import { State } from './utils/state'",
				"import { BrButton } from './components/button/button'",
				"import { BrFilePickerArea } from './components/file-picker-area/file-picker-area'",
				'',
				'const files = new State<File[]>([])',
				'',
				'const picker = new BrFilePickerArea({',
				'\tfiles,',
				'\tmultiple: true,',
				'\tdirectory: false,',
				'\tshowFileList: true,',
				'\tlabels: {',
				'\t\tdescription: \'PNG, JPG, or PDF up to 10 MB\',',
				'\t},',
				'\tchildren: [',
				'\t\tnew BrButton({ variant: [BrButton.Variant.Outlined] }, [\'Import from URL\']),',
				'\t],',
				'\tonChange: (next) => console.log(next),',
				'})',
				'',
				'document.body.append(picker.element())',
			].join('\n'),
		},
	],
	options: [
		{ name: 'files', type: 'OptionalStateData<File[]>', description: 'Controlled or initial flat File[] list.' },
		{ name: 'directory', type: 'OptionalStateData<boolean>', description: 'Enables folder picking (webkitdirectory) and recursive folder drag-and-drop (default false).' },
		{ name: 'multiple', type: 'OptionalStateData<boolean>', description: 'Allows selecting multiple files (default false).' },
		{ name: 'append', type: 'OptionalStateData<boolean>', description: 'Appends new files instead of replacing when multiple or directory is enabled (default false).' },
		{ name: 'accept', type: 'OptionalStateData<string>', description: 'Comma-separated MIME types, wildcards, or file extensions.' },
		{ name: 'maxSize', type: 'OptionalStateData<number>', description: 'Maximum allowed file size in bytes.' },
		{ name: 'maxFiles', type: 'OptionalStateData<number>', description: 'Maximum total number of accepted files.' },
		{ name: 'showFileList', type: 'OptionalStateData<boolean>', description: 'Renders a built-in BrList of selected files or top-level folder names with remove buttons (default false).' },
		{ name: 'children', type: 'OptionalComponentChildren', description: 'Optional extra content (such as custom action buttons) rendered inside the dropzone below the default prompt.' },
		{ name: 'disabled', type: 'OptionalStateData<boolean>', description: 'Disables click, keyboard, and drag-and-drop interactions (default false).' },
		{ name: 'variant', type: 'OptionalStateData<BrFilePickerAreaVariant>', description: 'Dropzone surface preset: outlined (default) or tonal.' },
		{ name: 'onChange', type: '(files: File[]) => unknown', description: 'Invoked whenever the selected file list changes.' },
		{ name: 'onReject', type: '(rejections: BrFilePickerRejection[]) => unknown', description: 'Invoked when dropped or picked files fail validation.' },
	],
	related: ['list', 'input', 'button'],
	render() {
		const variant = new State<BrFilePickerAreaVariant>(BrFilePickerArea.Variant.Outlined)
		const directory = new State(false)
		const multiple = new State(true)
		const showFileList = new State(true)
		const disabled = new State(false)
		const files = new State<File[]>([])
		const customActionClicks = new State(0)

		const variantRadios = VARIANTS.map(v => {
			const checked = new State(v.value === BrFilePickerArea.Variant.Outlined)
			checked.subscribe(on => on && variant.set(v.value))
			return new BrRadioButton({
				name: 'demo-file-picker-variant',
				value: v.value,
				checked,
			}, [v.label])
		})

		const preview = el('div', {
			style: { display: 'flex', 'flex-direction': 'column', gap: '0.75rem', width: '100%' },
		}, [
			new BrFilePickerArea({
				variant,
				directory,
				multiple,
				showFileList,
				disabled,
				files,
				labels: {
					description: 'Drag files or folders here, or click to open the system picker',
				},
				children: [
					new BrButton(
						{
							variant: [BrButton.Variant.Outlined],
							size   : BrButton.Size.Small,
							disabled,
							events : {
								click: () => customActionClicks.set(v => v + 1),
							},
						},
						[State.computed(() => `Custom action (${customActionClicks.value})`)]
					),
				],
			}),
			new BrElement('p', {}, [
				State.computed(() => `Selected files: ${files.value.length}`),
			]),
		])

		return el('div', { attrs: { 'data-demo': 'stack' } }, [
			playground({
				preview: [preview],
				controls: [
					controlField('Variant', variantRadios),
					controlField('Options', [
						new BrSwitch({ checked: directory }, ['Directory']),
						new BrSwitch({ checked: multiple }, ['Multiple']),
						new BrSwitch({ checked: showFileList }, ['Show file list']),
						new BrSwitch({ checked: disabled }, ['Disabled']),
					]),
				],
			}),
		])
	},
}
