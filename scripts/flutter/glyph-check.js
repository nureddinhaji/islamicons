// Compares every glyph of the generated font with the SVG its icon is published as, both drawn by resvg.
import {readFileSync} from 'node:fs'
import path from 'node:path'

import {Resvg} from '@resvg/resvg-js'

import {frame_inner, svg_document} from '../../src/lib/frame.js'
import {to_pascal_case} from '../../src/lib/icon-file.js'
import {FONT_FAMILY, PACKAGE_NAME, read_outlines, weight_of} from './font.js'

const GRID = 24
const PIXELS_PER_UNIT = 20
const SIZE = GRID * PIXELS_PER_UNIT
const FARTHEST = 10
const HALF = 128
const UNITS_PER_EM = 2400

// The font's three masters and the strokes between them.
export const STROKES = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5]
// In comparison pixels: 1 is a twentieth of a pixel at size 24, about what fitting curves and rounding points cost.
export const EDGE_LIMIT = 1

// How much ink each pixel holds, 0 to 255, read from the alpha channel.
function draw(svg) {
    const options = {fitTo: {mode: 'width', value: SIZE}, font: {loadSystemFonts: false}}
    const {pixels} = new Resvg(svg, options).render()
    const ink = new Uint8Array(SIZE * SIZE)
    for (let i = 0; i < ink.length; i++) ink[i] = pixels[i * 4 + 3]
    return ink
}

const reach = Array.from({length: 2 * FARTHEST + 1}, (_, i) => i - FARTHEST)
const nearest_first = reach
    .flatMap(dy => reach.map(dx => ({dx, dy, distance: Math.hypot(dx, dy)})))
    .filter(({distance}) => distance <= FARTHEST)
    .sort((a, b) => a.distance - b.distance)

const is_inked = value => value >= HALF

// How far the published icon has a pixel like the drawn one.
function distance_to(drawn, ink, index) {
    const x = index % SIZE
    const y = (index - x) / SIZE
    for (const {dx, dy, distance} of nearest_first) {
        const is_outside = x + dx < 0 || y + dy < 0 || x + dx >= SIZE || y + dy >= SIZE
        if (is_inked(is_outside ? 0 : ink[index + dy * SIZE + dx]) === is_inked(drawn)) return distance
    }
    return FARTHEST
}

// How far the worst pixel lies from its right place; only half a pixel's ink or more counts, so grey hairline gaps pass.
export function edge_distance(published, drawn) {
    let farthest = 0
    for (let i = 0; i < drawn.length; i++)
        if (Math.abs(drawn[i] - published[i]) >= HALF) farthest = Math.max(farthest, distance_to(drawn[i], published, i))
    return farthest
}

// The numbers the published Dart file gives out, so a constant that points at another icon's glyph is caught too.
function read_constants(package_dir) {
    const source = readFileSync(path.join(package_dir, 'lib', `${PACKAGE_NAME}.dart`), 'utf8')
    const constants = source.matchAll(/static const IconData (\w+) = IconData\(\s*0x([0-9a-f]+),/g)
    return new Map([...constants].map(([, name, hex]) => [name.toLowerCase(), Number.parseInt(hex, 16)]))
}

const glyph_svg = d =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${UNITS_PER_EM} ${UNITS_PER_EM}"><path transform="matrix(1 0 0 -1 0 ${UNITS_PER_EM})" d="${d}"/></svg>`

// `icons`: [{name, art}]. Returns {name, stroke, distance, problem} for each glyph, `problem` empty when it is right.
export function check_glyphs(package_dir, icons, strokes = STROKES) {
    const constants = read_constants(package_dir)
    const outlines = read_outlines(path.join(package_dir, 'fonts', `${FONT_FAMILY}.ttf`), strokes.map(weight_of))
    return icons.flatMap(({name, art}) =>
        strokes.map(stroke => {
            const codepoint = constants.get(to_pascal_case(name).toLowerCase())
            const glyph = outlines[weight_of(stroke)][codepoint]
            if (!glyph?.d) return {name, stroke, distance: Infinity, problem: 'has no glyph'}
            if (glyph.width !== UNITS_PER_EM) return {name, stroke, distance: Infinity, problem: 'has a wrong width'}
            const published = svg_document(frame_inner(art, stroke), name, {stroke_width: stroke})
            const distance = edge_distance(draw(published), draw(glyph_svg(glyph.d)))
            const problem = distance > EDGE_LIMIT ? `is ${distance.toFixed(1)} px off its icon` : ''
            return {name, stroke, distance, problem}
        }),
    )
}
