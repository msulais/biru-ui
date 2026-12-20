import type { Locale } from "./types.ts"

function _ruFilePlural(count: number): string {
	const mod10 = count % 10
	const mod100 = count % 100
	if (mod10 === 1 && mod100 !== 11) {
		return `${count} файл`
	}

	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return `${count} файла`
	}

	return `${count} файлов`
}

/** Russian (Russia) locale pack for Biru UI. */
export const ruRU: Locale = {
	code: 'ru-RU',
	common: {
		cancel : 'Отмена',
		confirm: 'Подтвердить',
		save   : 'Сохранить',
		reset  : 'Сбросить',
		clear  : 'Очистить',
		retry  : 'Повторить',
		remove : 'Удалить',
		close  : 'Закрыть',
		off    : 'Выкл.',
	},
	breadcrumb: {
		nav            : 'Навигационная цепочка',
		expandCollapsed: 'Показать скрытые элементы навигации',
	},
	list: {
		dragHandle: 'Изменить порядок элемента',
		grabbed   : 'Элемент захвачен, позиция {position} из {total}. Используйте стрелки для перемещения, Enter или Пробел для фиксации, Escape для отмены.',
		moved     : 'Элемент перемещён на позицию {position} из {total}.',
		dropped   : 'Элемент размещён на позиции {position} из {total}.',
		cancelled : 'Изменение порядка отменено.',
	},
	comboBox: {
		searchPlaceholder: 'Поиск...',
		emptyText        : 'Ничего не найдено',
	},
	datePicker: {
		today: 'Сегодня',
		clear: 'Очистить',
	},
	timePicker: {
		am     : 'AM',
		pm     : 'PM',
		cancel : 'Отмена',
		confirm: 'Подтвердить',
	},
	filePickerArea: {
		titleSingle   : 'Перетащите файл сюда или нажмите для выбора',
		titleMultiple : 'Перетащите файлы сюда или нажмите для выбора',
		titleDirectory: 'Перетащите папку сюда или нажмите для выбора',
		remove        : 'Удалить',
		fileCount     : _ruFilePlural,
	},
	pagination: {
		nav         : 'Навигация по страницам',
		first       : 'На первую страницу',
		previous    : 'На предыдущую страницу',
		next        : 'На следующую страницу',
		last        : 'На последнюю страницу',
		page        : 'Страница {page}',
		pageSize    : 'На странице',
		goToPage    : 'Перейти к странице',
		summary     : 'Показано {start}–{end} из {total}',
		pageSummary : 'Страница {page} из {totalPages}',
		emptySummary: '0 элементов',
	},
	table: {
		tableOptions          : 'Параметры таблицы',
		fitColumn             : 'Подогнать столбец',
		fitAllColumns         : 'Подогнать все столбцы',
		wrapText              : 'Переносить текст',
		columns               : 'Столбцы',
		columnWidth           : 'Ширина столбца',
		columnsAndOrder       : 'Столбцы и порядок',
		columnWidthDialogTitle: 'Ширина столбца',
		columnOrderDialogTitle: 'Столбцы и порядок',
		columnLabel           : 'Столбец',
		widthPxLabel          : 'Ширина (px)',
		useFitWidth           : 'Использовать автоширину',
		reorderHint           : 'Перетащите элементы или используйте кнопки со стрелками для изменения порядка столбцов.',
		moveUp                : 'Вверх',
		moveDown              : 'Вниз',
		reset                 : 'Сбросить',
		cancel                : 'Отмена',
		save                  : 'Сохранить',
		selectAll             : 'Выбрать все строки',
		selectRow             : 'Выбрать строку',
		resizeColumn          : 'Изменить ширину столбца',
		sortBy                : 'Сортировать по',
		empty                 : 'Нет данных',
	},
	image: {
		retry    : 'Повторить',
		zoomOut  : 'Уменьшить',
		resetZoom: 'Сбросить масштаб',
		zoomIn   : 'Увеличить',
		download : 'Скачать',
		close    : 'Закрыть',
	},
	video: {
		error               : 'Не удалось воспроизвести видео.',
		retry               : 'Повторить',
		play                : 'Воспроизвести',
		pause               : 'Пауза',
		replay              : 'Повторить воспроизведение',
		volume              : 'Громкость',
		mute                : 'Выключить звук',
		unmute              : 'Включить звук',
		showElapsedTime     : 'Показать прошедшее время',
		showRemainingTime   : 'Показать оставшееся время',
		playbackSpeed       : 'Скорость воспроизведения',
		speed               : 'Скорость',
		normal              : 'Обычная',
		normalRate          : '1x (Обычная)',
		captions            : 'Субтитры',
		turnOffCaptions     : 'Выключить субтитры',
		off                 : 'Выкл.',
		settings            : 'Настройки',
		pictureInPicture    : 'Картинка в картинке',
		exitPictureInPicture: 'Выйти из режима «Картинка в картинке»',
		fullscreen          : 'На весь экран',
		exitFullscreen      : 'Выйти из полноэкранного режима',
		loop                : 'Повтор',
		download            : 'Скачать',
	},
}
