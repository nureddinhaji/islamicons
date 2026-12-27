// The icon list a coding agent reads to find an icon's exact name: icons.md in each package, and in the site's llms.txt.
import {ICON_INDEX_FILE, PACKAGES, SITE_URL, SVG_PACKAGE} from '../src/lib/constants.svelte.js'
import {DEFAULT_STROKE_WIDTH} from '../src/lib/frame.js'
import {to_pascal_case} from '../src/lib/icon-file.js'
import {deep_import_example, install_command, PROPS_EXAMPLES} from '../src/lib/snippets.svelte.js'

const NAME_EXAMPLE = 'prayer-beads'
const LINE_FORMAT = '`- name: Arabic title | English title`'
const LANGUAGES = {svelte: 'svelte', react: 'jsx', vue: 'vue'}

function index_lines(catalog, heading) {
    const by_category = Map.groupBy(catalog, icon => icon.category.id)
    return [...by_category.values()]
        .map(icons => {
            const {title, title_en} = icons[0].category
            const lines = icons.map(icon => `- ${icon.name}: ${icon.title} | ${icon.title_en}`)
            return `${heading} ${title_en} (${title})\n\n${lines.join('\n')}`
        })
        .join('\n\n')
}

export const icon_index = catalog => `# Islamicons icon index

${catalog.length} icons, one per line: ${LINE_FORMAT}. Use the name exactly as written here.

- File in \`${SVG_PACKAGE}\`: \`icons/<name>.svg\`.
- Component in ${PACKAGES.map(pkg => `\`${pkg.name}\``).join(', ')}: the name in PascalCase, so \`${NAME_EXAMPLE}\` is \`${to_pascal_case(NAME_EXAMPLE)}\`.
- Props, examples and rules: ${SITE_URL}/llms.txt

${index_lines(catalog, '##')}
`

const fence = (language, code) => `\`\`\`${language}\n${code}\n\`\`\``

const framework_section = pkg => `### ${pkg.label}

${fence('sh', install_command('pnpm', pkg.name))}

${fence(LANGUAGES[pkg.id], PROPS_EXAMPLES[pkg.id])}

An icon can also be imported from its own file, which keeps the dev server fast:

${fence(LANGUAGES[pkg.id], deep_import_example(pkg.id))}`

export const llms_txt = catalog => `# Islamicons

> Free, open-source Islamic icons (MIT): ${catalog.length} stroke icons for the mosque, prayer, the Quran, hajj, Ramadan and more, drawn on a 24×24 grid in one consistent line, as SVG files and as Svelte, React and Vue components.

- Every icon name is in the icon index at the end of this file, with its Arabic and English titles. Names are used exactly as listed; a name that is not listed does not exist.
- The same index ships inside each package as \`${ICON_INDEX_FILE}\`, for example \`node_modules/${SVG_PACKAGE}/${ICON_INDEX_FILE}\`, and matches the installed version.
- Names are stable: none is removed or renamed except in a new major version.

## Names

- Icon name: lowercase words joined by hyphens, such as \`${NAME_EXAMPLE}\`.
- Component name: the same name in PascalCase, such as \`${to_pascal_case(NAME_EXAMPLE)}\`.
- SVG file: ${SITE_URL}/svg/${NAME_EXAMPLE}.svg, or \`${SVG_PACKAGE}/icons/${NAME_EXAMPLE}.svg\` in the package.
- Icon page: ${SITE_URL}/en/icons/${NAME_EXAMPLE}

## Packages

The commands below use pnpm; npm, yarn and bun work too.

${PACKAGES.map(framework_section).join('\n\n')}

### SVG files

${fence('sh', install_command('pnpm', SVG_PACKAGE))}

- \`${SVG_PACKAGE}/icons/<name>.svg\`: one file per icon, at size 24 and stroke ${DEFAULT_STROKE_WIDTH}.
- \`${SVG_PACKAGE}/icons.json\`: each icon's titles, category and search tags.

Place the file's markup in the page itself so it takes the colour of the text around it. In an \`<img>\` it draws in black.

## Props

The same in the three component packages:

- \`size\` (default \`24\`): width and height, a number of pixels or any CSS length.
- \`color\` (default \`currentColor\`): the strokes and the solid parts.
- \`strokeWidth\` (default \`${DEFAULT_STROKE_WIDTH}\`): stroke width in pixels at size 24.
- \`absoluteStrokeWidth\` (default \`false\`): keeps the stroke the same number of pixels at any size. Needs a numeric \`size\`.
- \`class\` in Svelte and Vue, \`className\` in React: added to the \`svg\` element.
- Everything else, such as \`aria-label\`, reaches the \`svg\` element as is.

Vue templates also accept \`stroke-width\` and \`absolute-stroke-width\`; numbers are bound with a colon, \`:size="32"\`.

## Rules

- Stroke: ${DEFAULT_STROKE_WIDTH} suits 20 px and up. At 16 px use \`strokeWidth\` 1.4, so the details stay apart.
- The stroke is changed with \`strokeWidth\`, not with \`stroke-width\` in CSS: the drawing is fitted to its box for its stroke, and a heavier line set from CSS eats into the margin.
- Colour: icons take the colour of the surrounding text. Set \`color\` on the icon or its container, and leave \`fill\` alone: filling the \`svg\` turns the drawing into a blob.
- Classes: every icon carries \`islamicon\` and \`islamicon-<name>\`, so one CSS rule can style them all.
- Accessibility, components: hidden from screen readers by default. When the icon carries the meaning alone, give it an \`aria-label\` and it becomes \`role="img"\`.
- Accessibility, SVG files: add \`aria-hidden="true"\` beside text that says the meaning, otherwise \`role="img"\` and an \`aria-label\`.
- A button or link without text takes the \`aria-label\` itself, and its icon stays hidden.
- Direction: icons do not mirror in right-to-left pages. Those with a direction come as two names, ending in \`-left\` and \`-right\`.

## Links

- [Guide](${SITE_URL}/en/guide): the full documentation, also [in Arabic](${SITE_URL}/guide)
- [Icons](${SITE_URL}/en): search and customise the icons

## Icon index

${catalog.length} icons, one per line: ${LINE_FORMAT}.

${index_lines(catalog, '###')}
`
