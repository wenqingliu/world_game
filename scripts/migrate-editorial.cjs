// Migration script: converts old drawTopBar/endGame to editorial helpers
// Usage: node scripts/migrate-editorial.cjs
const { readFileSync, writeFileSync, readdirSync, statSync } = require('fs')
const { join, relative } = require('path')

const ROOT = join(__dirname, '..')
const GAMES_DIR = join(ROOT, 'src', 'games')

// Game titles in Chinese from GAMES array
const TITLES = {
  renju: '五子棋', othello: '黑白棋', 'chinese-checkers': '跳棋',
  blackjack: '21 点', uno: 'UNO', darts: '飞镖', pool: '桌球',
  domino: '多米诺', mancala: '播棋', 'connect-six': '六子棋',
  'dots-and-boxes': '点点连格', solitaire: '克朗代克', hearts: '红心大战',
  president: '大富豪', chess: '国际象棋', go: '围棋', xiangqi: '中国象棋',
  shogi: '将棋', bowling: '保龄球', 'air-hockey': '空气曲棍球',
  carrom: '卡罗姆', 'toy-tennis': '玩具网球', 'mini-soccer': '桌面足球',
  fishing: '钓鱼', shooting: '射击', 'toy-boxing': '玩具拳击',
  mosaic: '记忆翻牌', backgammon: '双陆棋', hanafuda: '花札',
  poker: '德州扑克', 'mini-bowling': '迷你保龄', 'animal-chess': '动物棋',
  junqi: '军棋',
}

// SOLO_ONLY games (no PvP needed)
const SOLO_ONLY = new Set([
  'solitaire', 'darts', 'fishing', 'shooting', 'mini-bowling', 'bowling', 'blackjack',
])

function findScenes(dir) {
  const out = []
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    const s = statSync(p)
    if (s.isDirectory()) {
      if (e === 'shared') continue
      out.push(...findScenes(p))
    } else if (e.endsWith('Scene.ts') && !e.includes('BaseScene')) {
      out.push(p)
    }
  }
  return out
}

function getGameIdFromPath(p) {
  const m = p.match(/games[\/\\]([a-z-]+)[\/\\]/i)
  return m ? m[1] : null
}

function migrateFile(path) {
  const id = getGameIdFromPath(path)
  if (!id) return null
  const title = TITLES[id] || id
  let src = readFileSync(path, 'utf8')
  let changed = false

  // 1. Add editorial import (if not already there)
  if (!src.includes(`from '../shared/editorial'`)) {
    // Find the last import line
    const importLines = []
    const re = /^import .+ from .+;?$/gm
    let m
    while ((m = re.exec(src))) {
      importLines.push({ str: m[0], idx: m.index, end: m.index + m[0].length })
    }
    if (importLines.length > 0) {
      const last = importLines[importLines.length - 1]
      const editorialImport = `import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'`
      src = src.slice(0, last.end) + '\n' + editorialImport + src.slice(last.end)
      changed = true
    }
  }

  // 2. Replace statusText field declaration with chrome field
  // Pattern: `private statusText!: Phaser.GameObjects.Text` (or `private statusText!:`)
  const statusFieldRe = /private\s+statusText!:[^;\n]+/g
  if (statusFieldRe.test(src)) {
    src = src.replace(/private\s+statusText!:[^;\n]+/g, 'private chrome: EditorialChrome | null = null')
    changed = true
  }

  // 3. Replace `this.statusText.setText(` with `this.chrome?.setStatus(` or `this.chrome!.setStatus(`
  // Be careful: we need to handle both optional and non-null cases
  // Use `this.chrome!.setStatus(` to keep TypeScript happy when we know chrome is set
  const statusSetRe = /this\.statusText\.setText\(/g
  if (statusSetRe.test(src)) {
    src = src.replace(/this\.statusText\.setText\(/g, 'this.chrome!.setStatus(')
    changed = true
  }

  return { path, src, changed, id, title }
}

const files = findScenes(GAMES_DIR)
console.log(`Found ${files.length} scene files`)

let touched = 0
for (const f of files) {
  const r = migrateFile(f)
  if (r && r.changed) {
    writeFileSync(f, r.src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}`)
    touched++
  }
}
console.log(`\nTouched ${touched}/${files.length}`)
