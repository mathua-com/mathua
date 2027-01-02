import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(root, 'src/main.js')
const output = resolve(root, 'main.js')

mkdirSync(dirname(output), { recursive: true })
copyFileSync(source, output)
