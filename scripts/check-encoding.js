// Diagnostic: read file as raw bytes and report the encoding
const fs = require('fs')
const path = require('path')

const files = [
  'src/games/air-hockey/AirHockeyScene.ts',
  'src/games/mosaic/MosaicScene.ts',
  'src/games/othello/OthelloScene.ts',
  'src/games/poker/PokerScene.ts',
  'src/games/solitaire/SolitaireScene.ts',
  'src/games/toy-boxing/ToyBoxingScene.ts',
  'src/games/toy-tennis/ToyTennisScene.ts',
  'src/games/uno/UnoScene.ts',
  'src/games/xiangqi/XiangqiScene.ts',
  'src/games/mini-soccer/MiniSoccerScene.ts',
]

for (const f of files) {
  const buf = fs.readFileSync(f)
  // Check for BOM
  const hasBOM = buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF
  // Count replacement chars (U+FFFD = 0xEF 0xBF 0xBD in UTF-8)
  const replacementCount = (buf.toString('utf-8').match(/\uFFFD/g) || []).length
  console.log(`${f}: BOM=${hasBOM}, replacement-chars=${replacementCount}, size=${buf.length}`)
}
