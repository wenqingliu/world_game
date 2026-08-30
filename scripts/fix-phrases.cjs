// Phase 3 fix: replace common broken Chinese phrases with their correct forms
// Based on the known game titles and common status strings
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

// Phrase replacements: more specific ones first
const PHRASES = [
  // Game titles
  ['空气曲棍你?', '空气曲棍球'],
  ['空气曲棍你?球', '空气曲棍球'],
  ['保龄你?', '保龄球'],
  ['双陆你?', '双陆棋'],
  ['卡罗你?', '卡罗姆'],
  ['六子你?', '六子棋'],
  ['飞镖', '飞镖'],
  ['桌你?', '桌球'],
  ['桌球你?', '桌球'],
  ['多米你?', '多米诺'],
  ['点点连你?', '点点连格'],
  ['播你?', '播棋'],
  ['红心大你?', '红心大战'],
  ['大你?', '大富豪'],
  ['围你?', '围棋'],
  ['中国象你?', '中国象棋'],
  ['将你?', '将棋'],
  ['空气曲棍你?·', '空气曲棍球 ·'],
  // 21 点
  ['21 你?', '21 点'],
  ['21 点你?', '21 点'],
  // Status strings - more specific first
  ['你赢你?', '你赢了'],
  ['你赢?', '你赢了'],
  ['AI 赢你?', 'AI 赢了'],
  ['AI 赢了?', 'AI 赢了'],
  ['庄家赢你?', '庄家赢了'],
  ['你输你?', '你输了'],
  ['你输?', '你输了'],
  ['AI 思考中你?', 'AI 思考中…'],
  ['AI 思考中?', 'AI 思考中…'],
  ['你 思考中?', '你 思考中…'],
  ['庄家回合?', '庄家回合…'],
  ['发牌中?', '发牌中…'],
  ['对手回合?', '对手回合…'],
  ['对手投掷中?', '对手投掷中…'],
  ['点击屏幕?', '点击屏幕'],
  ['点击你?', '点击屏幕'],
  ['点击 屏幕?', '点击屏幕'],
  ['点击屏幕重新开?', '点击屏幕重新开始'],
  ['点击屏幕发牌开?', '点击屏幕发牌开始'],
  ['你的回合 · 要牌或停?', '你的回合 · 要牌或停牌'],
  ['你率先到达对?', '你率先到达对角'],
  ['AI 率先到达对?', 'AI 率先到达对角'],
  ['你优先到达对?', '你优先到达对角'],
  ['AI 优先到达对?', 'AI 优先到达对角'],
  ['庄家点数更接?21', '庄家点数更接近 21'],
  ['你的点数更接?21', '你的点数更接近 21'],
  ['Blackjack?自?21?', 'Blackjack！自然 21 点'],
  ['Blackjack！自?21 ?', 'Blackjack！自然 21 点'],
  ['Blackjack！自?21', 'Blackjack！自然 21'],
  ['正中靶心?0 ?', '正中靶心！50 分'],
  ['正中靶心?0', '正中靶心！50'],
  ['外靶?25 ?', '外靶…25 分'],
  ['外靶?25', '外靶…25'],
  ['脱靶 · 0 ?', '脱靶 · 0 分'],
  ['双?', '双倍'],
  ['三?', '三倍'],
  ['你 vs AI · 战?', '你 vs AI · 战况'],
  ['你 vs AI · 第?', '你 vs AI · 第'],
  ['你 vs AI · 你? 3 ?', '你 vs AI · 第 3 手'],
  ['第 1 局 · 共 0 ?', '第 1 局 · 共 0 瓶'],
  ['共 0 ?', '共 0 瓶'],
  ['第? 1 ? · 0 ?', '第 1 局 · 0 瓶'],
  ['5 ? 总分', '5 局总分'],
  ['+?', '+' + '+'],
  // 靠栏
  ['你 1', '你 1'],
  ['你 0', '你 0'],
  // 落子 / 骰子
  ['骰?', '骰子'],
  ['棋子', '棋子'],
  // 鱼
  ['点击你?放线', '点击鼠标放线'],
  ['点击你? 收线', '点击鼠标收线'],
  // Darts
  ['你 vs AI · 第 1 ?', '你 vs AI · 第 1 局'],
  ['你 0 : ? 0', '你 0 : 对手 0'],
  // 各种占位
  ['第? 3 ?', '第 3 手'],
  ['第 1 局', '第 1 局'],
  // 准备开始
  ['准?开?', '准备开始'],
  // 射击
  ['得? 0', '得分 0'],
  ['时间: 30s', '时间: 30s'],
  ['30 秒', '30 秒'],
  // "你 0 · AI 0" should stay
]

const files = walk(ROOT)
let totalFixed = 0
let filesChanged = 0
for (const f of files) {
  const orig = fs.readFileSync(f, 'utf-8')
  let out = orig
  let fileChanges = 0

  for (const [from, to] of PHRASES) {
    if (out.includes(from)) {
      const count = out.split(from).length - 1
      out = out.split(from).join(to)
      fileChanges += count
    }
  }

  if (out !== orig) {
    fs.writeFileSync(f, out, 'utf-8')
    totalFixed += fileChanges
    filesChanged++
    console.log(`${f}: ${fileChanges} phrase fixes`)
  }
}
console.log(`\nTotal: ${totalFixed} phrase fixes in ${filesChanged} files`)
