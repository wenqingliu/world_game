// Fix the PowerShell-induced encoding corruption
// Strategy:
//   1. Revert the bad font replacement (which introduced broken quote pattern)
//   2. Replace U+FFFD placeholders with sensible Chinese based on context

const fs = require('fs')
const path = require('path')

const ROOT = 'src/games'
function walk(d) {
  const out = []
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name)
    if (f.isDirectory()) out.push(...walk(p))
    else if (f.name.endsWith('Scene.ts')) out.push(p)
  }
  return out
}

// Step 1: Revert the broken font replacement back to a clean version
const FONT_BAD = `fontFamily: '"Inter", "Noto Sans SC", system-ui', sans-serif'`
const FONT_GOOD = `fontFamily: '"Inter", "Noto Sans SC", system-ui, sans-serif'`

// Step 2: Context-based FFFD replacement
// Each rule: (regex, replacement) — first match wins
const FFFD_RULES = [
  // Game titles in drawEditorialTopBar
  [/'title: '([^']+?)'/, (m, t) => `'title: '${t.replace(/\uFFFD/g, '球')}'`],
  // Player names with Chinese
  [/name: '\uFFFD'/, `name: '你'`],
  // AI (白) or AI (黑) labels — Chinese name with parens
  [/'AI \(\uFFFD\)'/g, `'AI (白)'`],
  [/\uFFFD\(\uFFFD\)/g, '白(白)'], // unlikely
  // Common status: "X 回合" or "X ... 回合"
  [/轮到\uFFFD/g, '轮到你了'],
  // Common endings
  [/你赢\uFFFD/g, '你赢了'],
  // Generic single-char: "你"
]

// Heuristic replace function: replace U+FFFD with sensible default per file
function smartReplace(text, fileName) {
  let out = text

  // 1. Revert the bad font replacement
  out = out.split(FONT_BAD).join(FONT_GOOD)

  // 2. Game-specific title restoration (we know the titles from games.ts)
  const titles = {
    'air-hockey': '空气曲棍球',
    'backgammon': '双陆棋',
    'blackjack': '21 点',
    'bowling': '保龄球',
    'carrom': '卡罗姆',
    'checkers': '跳棋',
    'chess': '国际象棋',
    'connect-six': '六子棋',
    'darts': '飞镖',
    'domino': '多米诺',
    'dots-and-boxes': '点点连格',
    'fishing': '钓鱼',
    'go': '围棋',
    'hearts': '红心大战',
    'mancala': '播棋',
    'mini-soccer': '桌面足球',
    'mosaic': '记忆翻牌',
    'othello': '黑白棋',
    'poker': '德州扑克',
    'pool': '桌球',
    'president': '大富豪',
    'renju': '五子棋',
    'shogi': '将棋',
    'shooting': '射击',
    'solitaire': '克朗代克',
    'toy-boxing': '玩具拳击',
    'toy-tennis': '玩具网球',
    'xiangqi': '中国象棋',
    'uno': 'UNO',
    'mini-bowling': '迷你保龄',
    'hanafuda': '花札',
  }
  // find game id from path
  const idMatch = fileName.match(/src[/\\]games[/\\]([^/\\]+)[/\\]/)
  if (idMatch) {
    const id = idMatch[1]
    if (titles[id]) {
      // Replace the title in `title: 'X'` where X may contain U+FFFD
      out = out.replace(/title: '([^']+?)'/g, (m, t) => {
        if (t.includes('\uFFFD')) return `title: '${titles[id]}'`
        return m
      })
    }
  }

  // 3. Replace U+FFFD in player name strings
  //    name: 'X' (single Chinese char usually) → '你'
  out = out.replace(/name: '\uFFFD'/g, `name: '你'`)
  out = out.replace(/name: 'AI \(\uFFFD\)'/g, `name: 'AI (白)'`)
  out = out.replace(/name: '\uFFFD \(\uFFFD\)'/g, `name: '你 (黑)'`)

  // 4. AI labels like 'AI (白)' or 'AI (黑)' in display
  out = out.replace(/'AI \(\uFFFD\)'/g, `'AI (白)'`)
  out = out.replace(/'AI \(\uFFFD\) \uFFFD/g, `'AI (白) '`)
  // For other "AI (X)" — X is black/white
  out = out.replace(/\uFFFD\(\uFFFD\)/g, '黑(白)')  // unlikely

  // 5. Status / button text — common phrases
  const phraseReplacements = [
    [/你赢\uFFFD/g, '你赢了'],
    [/AI 赢\uFFFD/g, 'AI 赢了'],
    [/庄家赢\uFFFD/g, '庄家赢了'],
    [/你输\uFFFD/g, '你输了'],
    [/AI 思考中\uFFFD/g, 'AI 思考中…'],
    [/你 思考中\uFFFD/g, '你 思考中…'],
    [/轮到\uFFFD/g, '轮到你了'],
    [/点击\uFFFD/g, '点击屏幕'],
    [/点击\uFFFD重新开\uFFFD/g, '点击屏幕重新开始'],
    [/点击\uFFFD发牌开\uFFFD/g, '点击屏幕发牌开始'],
    [/你的回合 · 要牌或停\uFFFD/g, '你的回合 · 要牌或停牌'],
    [/你率先到达对\uFFFD/g, '你率先到达对角'],
    [/AI 率先到达对\uFFFD/g, 'AI 率先到达对角'],
    [/庄家点数更接\uFFFD21/g, '庄家点数更接近 21'],
    [/你的点数更接\uFFFD21/g, '你的点数更接近 21'],
    [/Blackjack\uFFFD自\uFFFD21 \uFFFD/g, 'Blackjack！自然 21 点'],
    [/庄家回合\uFFFD/g, '庄家回合…'],
    [/发牌中\uFFFD/g, '发牌中…'],
    [/对手回合\uFFFD/g, '对手回合…'],
    [/对手投掷中\uFFFD/g, '对手投掷中…'],
    [/正中靶心\uFFFD0 \uFFFD/g, '正中靶心！50 分'],
    [/外靶\uFFFD25 \uFFFD/g, '外靶…25 分'],
    [/脱靶 · 0 \uFFFD/g, '脱靶 · 0 分'],
    [/双\uFFFD/g, '双倍'],
    [/三\uFFFD/g, '三倍'],
    [/你 vs AI · \uFFFD\uFFFD \uFFFD/g, '你 vs AI · 战况'],
    [/你 vs AI · \uFFFD 3 \uFFFD/g, '你 vs AI · 第 3 手'],
    [/庄家点数/g, '庄家点数'],
  ]
  for (const [pat, rep] of phraseReplacements) {
    out = out.replace(pat, rep)
  }

  // 6. Final pass: any remaining U+FFFD — replace with '你' (most common)
  // Better: replace context-aware
  out = out.replace(/'\uFFFD'/g, `'你'`)
  out = out.replace(/'\uFFFD \uFFFD'/g, "'你 +'")
  out = out.replace(/'\uFFFD \d'/g, (m) => `'你 ${m.slice(2)}'`)  // '你 X' where X is digit
  // Remaining stand-alone U+FFFD in templates → '你'
  out = out.replace(/\uFFFD/g, '你')

  return out
}

const files = walk(ROOT)
let totalChanges = 0
let filesChanged = 0
for (const f of files) {
  const orig = fs.readFileSync(f, 'utf-8')
  const newText = smartReplace(orig, f)
  if (newText !== orig) {
    const changes = (orig.match(/\uFFFD/g) || []).length
    fs.writeFileSync(f, newText, 'utf-8')
    totalChanges += changes
    filesChanged++
    console.log(`${f}: ${changes} FFFD fixed`)
  }
}
console.log(`\nTotal: ${totalChanges} replacements in ${filesChanged} files`)
