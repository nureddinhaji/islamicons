export const get_nav_links = () => [
    {path: '/', label: 'الأيقونات', icon: 'layout-grid'},
    {path: '/guide', label: 'دليل الاستخدام', icon: 'book-open'},
]

export const SITE_URL = 'https://islamicons.org'

export const REPO_URL = 'https://github.com/nureddinhaji/islamicons'

export const SVG_PACKAGE = '@islamicons/svg'

// The icon list for coding agents, at the root of every package.
export const ICON_INDEX_FILE = 'icons.md'

// The component packages, all on npm.
export const PACKAGES = [
    {id: 'svelte', label: 'Svelte', name: '@islamicons/svelte', file: 'App.svelte'},
    {id: 'react', label: 'React', name: '@islamicons/react', file: 'Toolbar.jsx'},
    {id: 'vue', label: 'Vue', name: '@islamicons/vue', file: 'App.vue'},
]

// Apart from PACKAGES: it is on pub.dev, and its icons are constants, not components.
export const FLUTTER_PACKAGE = {id: 'flutter', label: 'Flutter', name: 'islamicons', file: 'toolbar.dart'}

export const PUB_URL = `https://pub.dev/packages/${FLUTTER_PACKAGE.name}`
