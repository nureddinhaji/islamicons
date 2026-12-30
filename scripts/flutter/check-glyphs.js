// Fails when a glyph of the Flutter package is not its icon; run through `pnpm check:flutter`. Usage: node scripts/flutter/check-glyphs.js [dir]
import path from 'node:path'
import {fileURLToPath} from 'node:url'

import {read_catalog} from '../icon-catalog.js'
import {check_glyphs, EDGE_LIMIT, STROKES} from './glyph-check.js'

const package_dir = path.resolve(process.argv[2] || fileURLToPath(new URL('../../packages/flutter', import.meta.url)))
const results = check_glyphs(package_dir, read_catalog())
for (const stroke of STROKES) {
    const of_stroke = results.filter(result => result.stroke === stroke)
    const wrong = of_stroke.filter(({problem}) => problem)
    const farthest = Math.max(...of_stroke.map(({distance}) => distance))
    console.log(
        `stroke ${stroke}: ${of_stroke.length} glyphs, ${wrong.length} wrong, farthest edge ${farthest.toFixed(1)} px (limit ${EDGE_LIMIT})`,
    )
    for (const {name, problem} of wrong) console.error(`  ${name} ${problem}`)
}
if (results.some(({problem}) => problem)) process.exit(1)
