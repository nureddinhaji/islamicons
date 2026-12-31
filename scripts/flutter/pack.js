// Packs packages/flutter into release/ as the archive pub.dev takes; needs `dart`; run through `pnpm pack:flutter`.
import {spawnSync} from 'node:child_process'
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const package_dir = path.join(root, 'packages', 'flutter')
const NOT_COPIED = ['build', '.dart_tool', 'pubspec.lock']
const REQUIRED = [
    'CHANGELOG.md',
    'LICENSE',
    'README.md',
    'example/lib/catalog.dart',
    'example/lib/main.dart',
    'example/pubspec.yaml',
    'fonts/Islamicons.ttf',
    'lib/islamicons.dart',
    'pubspec.yaml',
]

function run(command, args, options) {
    const {error, status, stdout} = spawnSync(command, args, {encoding: 'utf8', ...options})
    if (error) throw error
    if (status !== 0) process.exit(status ?? 1)
    return stdout
}

const version = /^version: (.+)$/m.exec(readFileSync(path.join(package_dir, 'pubspec.yaml'), 'utf8'))[1]
const archive = path.join(root, 'release', `islamicons-${version}.tar.gz`)
mkdirSync(path.dirname(archive), {recursive: true})
rmSync(archive, {force: true})

// Outside the repository: pub silently drops the generated files, because the root .gitignore names them.
const copy = mkdtempSync(path.join(os.tmpdir(), 'islamicons-pub-'))
process.on('exit', () => rmSync(copy, {recursive: true, force: true}))
cpSync(package_dir, copy, {recursive: true, filter: file => !NOT_COPIED.includes(path.basename(file))})

const in_copy = {cwd: copy, stdio: 'inherit'}
run('dart', ['pub', 'publish', '--dry-run'], in_copy)
run('dart', ['pub', 'publish', '--skip-validation', `--to-archive=${archive}`], in_copy)

const packed = run('tar', ['-tzf', archive]).split('\n')
const missing = REQUIRED.filter(file => !packed.includes(file))
if (missing.length) {
    rmSync(archive)
    console.error(`pack: missing from the package: ${missing.join(', ')}`)
    process.exit(1)
}
console.log(`pack: ${path.relative(root, archive)}`)
