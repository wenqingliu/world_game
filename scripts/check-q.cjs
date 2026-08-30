const fs = require('fs')
const f = 'src/games/air-hockey/AirHockeyScene.ts'
const text = fs.readFileSync(f, 'utf-8')
// Find all `?` chars that look like they're inside a string
// Look for patterns like '\uXXXX?' or '?\uXXXX' indicating corrupted Chinese
const lines = text.split('\n')
let count = 0
lines.forEach((line, i) => {
  // Look for Chinese immediately followed by ? or preceded by ?
  const m = line.match(/[\u4e00-\u9fff]\?|\?[\u4e00-\u9fff]/)
  if (m) {
    console.log(`L${i + 1}: ${line.trim().slice(0, 100)}`)
    count++
  }
})
console.log('Total lines with Chinese+?:', count)
