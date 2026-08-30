// Add EditorialChrome and showEditorialEndOverlay to imports
const { readFileSync, writeFileSync, readdirSync, statSync } = require('fs')
const { join, relative } = require('path')

const ROOT = join(__dirname, '..')
const GAMES_DIR = join(ROOT, 'src', 'games')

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

function fixFile(f) {
  let src = readFileSync(f, 'utf8')
  let changed = false
  const msgs = []

  // Check EditorialChrome usage
  if (src.includes('EditorialChrome') && !src.match(/import\s*\{[^}]*EditorialChrome[^}]*\}\s*from\s*['"]\.\.\/shared\/editorial['"]/)) {
    // Find the import and add it
    const importRe = /import\s*\{([^}]+)\}\s*from\s*['"]\.\.\/shared\/editorial['"]/
    if (importRe.test(src)) {
      src = src.replace(importRe, (m, imports) => {
        const list = imports.split(',').map(s => s.trim()).filter(Boolean)
        if (!list.includes('EditorialChrome')) list.push('EditorialChrome')
        return `import {\n  ${list.join(',\n  ')}\n} from '../shared/editorial'`
      })
      changed = true
      msgs.push('added EditorialChrome import')
    } else {
      // No editorial import yet
      const lastImport = src.match(/^(import .+ from .+;?\n)/gm)
      if (lastImport) {
        const last = lastImport[lastImport.length - 1]
        const idx = src.indexOf(last) + last.length
        src = src.slice(0, idx) + `import { drawEditorialTopBar, showEditorialEndOverlay, type EditorialChrome } from '../shared/editorial'\n` + src.slice(idx)
        changed = true
        msgs.push('added new editorial import')
      }
    }
  }

  // Check showEditorialEndOverlay usage
  if (src.includes('showEditorialEndOverlay(this') && !src.match(/import\s*\{[^}]*showEditorialEndOverlay[^}]*\}\s*from\s*['"]\.\.\/shared\/editorial['"]/)) {
    const importRe = /import\s*\{([^}]+)\}\s*from\s*['"]\.\.\/shared\/editorial['"]/
    if (importRe.test(src)) {
      src = src.replace(importRe, (m, imports) => {
        const list = imports.split(',').map(s => s.trim()).filter(Boolean)
        if (!list.includes('showEditorialEndOverlay')) list.push('showEditorialEndOverlay')
        return `import {\n  ${list.join(',\n  ')}\n} from '../shared/editorial'`
      })
      changed = true
      msgs.push('added showEditorialEndOverlay to import')
    }
  }

  if (changed) {
    writeFileSync(f, src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}: ${msgs.join(', ')}`)
  }
  return changed
}

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  if (fixFile(f)) fixed++
}
console.log(`Fixed ${fixed} files`)
