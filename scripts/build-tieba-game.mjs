/**
 * 构建贴吧版青大奇遇记完整版
 * ---------------------------------------------------------------------------
 * 1. 用 vite.tieba.config.js 把 Vue 组件打成 IIFE（Vue 运行时内置）；
 * 2. 把 JS / CSS 复制到 QDU-Tieba-Miniapps/qdu-nav/src/ 与 qdu-adventure/src/；
 * 3. 可选：继续执行贴吧仓库的 shared/build.mjs nav + adventure，产出两个单文件。
 *
 * 用法：
 *   node scripts/build-tieba-game.mjs
 *   node scripts/build-tieba-game.mjs --build
 *   QDU_TIEBA_ROOT=/path/to/QDU-Tieba-Miniapps node scripts/build-tieba-game.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const OUT = path.join(ROOT, 'tieba-dist')

function findTiebaRoot() {
  const candidates = [
    process.env.QDU_TIEBA_ROOT,
    path.resolve(ROOT, '../QDU-Tieba-Miniapps'),
    path.resolve(ROOT, '../QDU-Wiki/tieba-miniapps')
  ].filter(Boolean)
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'qdu-nav/src/js'))) return dir
  }
  throw new Error('找不到贴吧仓库。请设置 QDU_TIEBA_ROOT 指向 QDU-Tieba-Miniapps 根目录。')
}

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' })
  if (r.status !== 0) throw new Error(cmd + ' ' + args.join(' ') + ' 失败')
}

function writeUtf8(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text, 'utf8')
}

const t0 = Date.now()
run(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite', 'build', '--config', 'vite.tieba.config.js'], ROOT)

const tieba = findTiebaRoot()
const builtJs = fs.readFileSync(path.join(OUT, 'qdu-adventure.js'), 'utf8')
if (builtJs.includes('process.env')) {
  throw new Error('产物仍包含 process.env，贴吧运行时会报「process is not defined」')
}
const builtCss = fs.readFileSync(path.join(OUT, 'qdu-nav.css'), 'utf8')
const shellCss = fs.readFileSync(path.join(ROOT, 'src/tieba/shell.css'), 'utf8')

writeUtf8(path.join(tieba, 'qdu-nav/src/js/47-adventure.js'), builtJs)
writeUtf8(path.join(tieba, 'qdu-nav/src/css/qdu-adventure.css'), shellCss + '\n\n' + builtCss)

const adventureDir = path.join(tieba, 'qdu-adventure')
if (fs.existsSync(path.join(adventureDir, 'src/js'))) {
  writeUtf8(path.join(adventureDir, 'src/js/01-game.js'), builtJs)
  writeUtf8(path.join(adventureDir, 'src/css/01-game.css'), shellCss + '\n\n' + builtCss)
  console.log('✔ 独立奇遇记资源已同步 · qdu-adventure')
}

const jsKb = (Buffer.byteLength(builtJs, 'utf8') / 1024).toFixed(1)
const cssKb = (Buffer.byteLength(shellCss + builtCss, 'utf8') / 1024).toFixed(1)
console.log('✔ 贴吧完整版资源已同步 · JS ' + jsKb + ' KB · CSS ' + cssKb + ' KB')
console.log('  → ' + path.relative(ROOT, tieba))

if (process.argv.includes('--build')) {
  run(process.platform === 'win32' ? 'node.exe' : 'node', ['shared/build.mjs', 'nav'], tieba)
  console.log('✔ 导航单文件已构建')
  if (fs.existsSync(adventureDir)) {
    run(process.platform === 'win32' ? 'node.exe' : 'node', ['shared/build.mjs', 'adventure'], tieba)
    console.log('✔ 独立奇遇记单文件已构建')
  }
  console.log('✔ 构建完成 · ' + ((Date.now() - t0) / 1000).toFixed(1) + 's')
}
