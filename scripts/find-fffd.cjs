// Find all U+FFFD occurrences with surrounding context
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

const files = walk(ROOT)
for (const f of files) {
  const text = fs.readFileSync(f, 'utf-8')
  if (text.includes('\uFFFD')) {
    console.log(`\n=== ${f} ===`)
    const lines = text.split('\n')
    lines.forEach((line, i) => {
      if (line.includes('\uFFFD')) {
        // Show 80 chars before, 80 after
        const idx = line.indexOf('\uFFFD')
        const start = Math.max(0, idx - 40)
        const end = Math.min(line.length, idx + 40)
        console.log(`  L${i + 1}: ${line.slice(start, end)}`)
      }
    })
  }
}
