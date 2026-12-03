import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildStyles } from './scripts/build-styles.mjs'

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url))
const STYLES_DIRS = [
	path.join(ROOT_DIR, 'src', 'styles'),
	path.join(ROOT_DIR, 'src', 'components'),
]

function _isLibraryScss(filePath) {
	if (!filePath.endsWith('.scss')) {
		return false
	}

	const resolved = path.resolve(filePath)
	return STYLES_DIRS.some((dir) => resolved.startsWith(`${dir}${path.sep}`))
}

/** Vite plugin that rebuilds `*.css.ts` modules when library SCSS files change in dev. */
function biruStylesPlugin() {
	return {
		name: 'biru-styles',
		configureServer(server) {
			server.watcher.add(STYLES_DIRS)

			const rebuild = (filePath) => {
				if (_isLibraryScss(filePath)) {
					buildStyles()
				}
			}

			server.watcher.on('add', rebuild)
			server.watcher.on('change', rebuild)
			server.watcher.on('unlink', rebuild)
		},
	}
}

export default {
	plugins: [biruStylesPlugin()],
}
