// Migrate drawTopBar / endGame / showGameOverOverlay / showResultOverlay method bodies
// to use editorial helpers
const { readFileSync, writeFileSync, readdirSync, statSync } = require('fs')
const { join, relative } = require('path')

const ROOT = join(__dirname, '..')
const GAMES_DIR = join(ROOT, 'src', 'games')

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

const SUBTITLES = {
  'air-hockey': '鼠标移动控制下方 paddle',
  'animal-chess': '8 种动物按等级吃子，鼠可克象',
  carrom: '弹指击子入袋，先 9 分者胜',
  checkers: '跳跃移动，最快到对角',
  chess: '经典 8×8 棋盘，64 格',
  'connect-six': '15×15 棋盘，连成 6 子胜',
  'dots-and-boxes': '画线围地，多者胜',
  domino: '拼接同点，先出完者胜',
  'mini-soccer': '3v3 物理足球对战',
  hearts: '避免吃红心和 Q♠',
  mancala: '拾子播种，多者胜',
  othello: '落子翻转，多者胜',
  pool: '8 球制，击球入袋',
  president: '按大小出牌，先出完者胜',
  renju: '先连成五子者胜',
  shogi: '9×9 棋盘，吃王获胜',
  'toy-boxing': '1v1 点击对战，K.O. 决胜',
  'toy-tennis': '2 拍 1 球，过网得分',
  xiangqi: '9×10 棋盘，吃帅获胜',
  go: '9×9 棋盘，围地多者胜',
  backgammon: '15 棋子 + 骰子，率先 bear off 者胜',
  hanafuda: '12 月花牌，配对捕获，役分比拼',
  poker: '2 张手牌 + 5 张公共牌，押注比牌',
  uno: '率先出完手牌者胜',
  'animal-chess': '8 种动物按等级吃子，鼠可克象',
  junqi: '司令 → 工兵 等级吃子，夺旗胜',
  bowling: '10 瓶制，物理击瓶',
  'mini-bowling': '6 瓶 5 局，拖动瞄准击瓶',
  fishing: '限时 30s 钓鱼，触屏放收线',
  shooting: '30s 限时射击，准确率挑战',
  darts: '投掷飞镖，命中高分环',
  solitaire: '经典单人纸牌',
  mosaic: '轮番翻牌，配对得分',
  'animal-chess': '8 种动物按等级吃子，鼠可克象',
  'mini-bowling': '6 瓶 5 局，拖动瞄准击瓶',
}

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

function findMethodBody(src, signature) {
  // Find the start of a method: `private NAME(` or `protected NAME(` or `public NAME(`
  // Find matching opening brace, then find matching closing brace
  const sigRe = new RegExp(`(private|protected|public)\\s+${signature}\\s*\\([^)]*\\)\\s*[:{]`, 'g')
  const match = sigRe.exec(src)
  if (!match) return null
  let bodyStart
  if (match[0].endsWith('{')) {
    bodyStart = match.index + match[0].length
  } else {
    // TypeScript: has return type then brace - find next {
    const afterMatch = src.indexOf('{', match.index + match[0].length - 1)
    if (afterMatch === -1) return null
    bodyStart = afterMatch + 1
  }
  // Track brace depth
  let depth = 1
  let i = bodyStart
  while (i < src.length && depth > 0) {
    const c = src[i]
    if (c === '{') depth++
    else if (c === '}') depth--
    if (depth === 0) {
      return { start: match.index, bodyStart, end: i + 1, sigEnd: match.index + match[0].length }
    }
    i++
  }
  return null
}

function replaceMethodBody(src, signature, newBody) {
  const m = findMethodBody(src, signature)
  if (!m) return { src, replaced: false }
  return {
    src: src.slice(0, m.sigEnd) + ' {\n' + newBody + '\n  }' + src.slice(m.end),
    replaced: true,
  }
}

function buildTopBar(id, mode) {
  const title = TITLES[id] || id
  const subtitle = SUBTITLES[id] || ''
  const tag = SOLO_ONLY.has(id) ? '' : (mode === 'PvAI' ? 'PvAI' : 'PvP')
  return `    this.chrome = drawEditorialTopBar(this, {
      title: '${title}',
      subtitle: '${subtitle}',
      tag: '${tag}',
    })`
}

function buildEndOverlay(id, winnerText) {
  // Default end overlay call - caller can customize
  return `    showEditorialEndOverlay(this, {
      title: '${winnerText}',
      body: '',
      caption: '${TITLES[id] || id}',
      cta: '点击再来一局',
    })`
}

function migrateFile(path) {
  const id = getGameIdFromPath(path)
  if (!id) return { changed: false, reason: 'no id' }
  let src = readFileSync(path, 'utf8')
  let changed = false

  // Skip files that already use editorial extensively (backgammon, hanafuda, mosaic, mini-bowling, poker, renju)
  // We focus on the remaining files

  // Replace drawTopBar method body if it has statusText
  if (src.includes('this.statusText = this.add.text')) {
    // It's the old-style drawTopBar; replace body
    const result = replaceMethodBody(src, 'drawTopBar', buildTopBar(id))
    if (result.replaced) {
      src = result.src
      changed = true
    }
  } else if (src.includes('this.chrome = drawEditorialTopBar')) {
    // Already has it - skip
  } else if (src.match(/private\s+drawTopBar\s*\(/)) {
    // Has a drawTopBar but maybe not the same pattern
    const result = replaceMethodBody(src, 'drawTopBar', buildTopBar(id))
    if (result.replaced) {
      src = result.src
      changed = true
    }
  }

  // Replace endGame or similar method
  const endMethods = ['endGame', 'showGameOverOverlay', 'showResultOverlay', 'showWin']
  for (const m of endMethods) {
    if (src.match(new RegExp(`private\\s+${m}\\s*\\(`))) {
      // Find a typical body
      const r = findMethodBody(src, m)
      if (r) {
        const body = src.slice(r.bodyStart, r.end - 1)
        // If it has overlay rectangle + panel + title patterns, replace
        if (body.includes('setDepth(200)') || body.includes('setDepth(201)') || body.includes('再来一局')) {
          // Determine winner text from body if possible
          let winnerText = '本局结束'
          const wm = body.match(/'[^']*获胜'|"[^"]*获胜"|'[^']*赢了'|"[^"]*赢了"|'🎉 [^']*'|"🎉 [^"]*"/)
          if (wm) {
            winnerText = wm[0].replace(/^['"]|['"]$/g, '').replace(/^🎉 /, '')
          }
          const newBody = buildEndOverlay(id, winnerText)
          const result = replaceMethodBody(src, m, newBody)
          if (result.replaced) {
            src = result.src
            changed = true
          }
        }
      }
    }
  }

  return { changed, src, id }
}

const files = findScenes(GAMES_DIR)
let touched = 0
for (const f of files) {
  const r = migrateFile(f)
  if (r.changed) {
    writeFileSync(f, r.src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}`)
    touched++
  } else {
    console.log(`- ${relative(ROOT, f)} (${r.reason || 'skipped'})`)
  }
}
console.log(`\nTouched ${touched}/${files.length}`)
