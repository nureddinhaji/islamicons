// The JavaScript side of font.py: what it is given, and how it is run.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

import {DEFAULT_STROKE_WIDTH, frame_scale, parse_path, scale_path} from '../../src/lib/frame.js'

const script = fileURLToPath(new URL('font.py', import.meta.url))

export const FONT_FAMILY = 'Islamicons'
export const PACKAGE_NAME = 'islamicons'
export const SITE_URL = 'https://islamicons.org'
const DEFAULT_WEIGHT = 400
const WEIGHT_PER_STROKE = 400
const MASTER_STROKES = [1, DEFAULT_STROKE_WIDTH, 2.5]

// Flutter's Icon asks for 400 when nobody names a weight, so 400 has to be the published stroke.
export const weight_of = stroke => DEFAULT_WEIGHT + (stroke - DEFAULT_STROKE_WIDTH) * WEIGHT_PER_STROKE

// Read off a framed point at the origin, so the frame's formula stays in frame.js alone.
function frame_at(stroke) {
    const scale = frame_scale(stroke)
    const [{args}] = parse_path(scale_path('M0 0', scale))
    return {scale, offset: args[0]}
}

function run_font(command, file, input) {
    const args = ['run', '--quiet', '--locked', '--script', script, command, file]
    const {error, status, stdout, stderr} = spawnSync('uv', args, {
        input: JSON.stringify(input),
        encoding: 'utf8',
        maxBuffer: 2 ** 28,
    })
    if (error?.code === 'ENOENT') throw new Error('uv is not installed: https://docs.astral.sh/uv/')
    if (error || status !== 0) throw new Error(`font.py ${command} failed\n${error ?? stderr}`)
    return stdout
}

// `icons`: [{name, codepoint, art}], `art` being the drawing on the 24 grid.
export function build_font(file, icons) {
    run_font('build', file, {
        units_per_em: 2400,
        default_weight: DEFAULT_WEIGHT,
        masters: MASTER_STROKES.map(stroke => ({stroke, weight: weight_of(stroke), ...frame_at(stroke)})),
        icons,
        names: {
            copyright: 'Copyright (c) 2026 Nureddin Haji',
            familyName: FONT_FAMILY,
            styleName: 'Regular',
            uniqueFontIdentifier: `${FONT_FAMILY} by Nureddin Haji`,
            fullName: FONT_FAMILY,
            version: 'Version 1.000',
            psName: `${FONT_FAMILY}-Regular`,
            manufacturer: 'Nureddin Haji',
            designer: 'Nureddin Haji',
            description: 'Open-source Islamic icons: one drawing standard, 24×24, stroke icons.',
            vendorURL: SITE_URL,
            designerURL: SITE_URL,
            licenseDescription: 'MIT License. Copyright (c) 2026 Nureddin Haji.',
            licenseInfoURL: 'https://github.com/nureddinhaji/islamicons/blob/main/LICENSE',
        },
    })
}

// {weight: {codepoint: {width, d}}}: the outlines as they stand in the file, in font units with y up.
export const read_outlines = (file, weights) => JSON.parse(run_font('outlines', file, weights))
