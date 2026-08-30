// Comprehensive fix script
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
  const messages = []

  // Fix 1: Add chrome field if missing but drawEditorialTopBar is called
  if (src.includes('drawEditorialTopBar(this') && !src.match(/private\s+chrome:\s*EditorialChrome/)) {
    // Add chrome field after the statusText field (or after a private field)
    const fieldRe = /(\n\s*\/\/ ─{3,}[^\n]*\n)?(\s*private\s+\w+!:[^;\n]+;\n)/
    if (fieldRe.test(src)) {
      // Insert chrome after first matching private field
      src = src.replace(fieldRe, (m, header, field) => {
        if (src.includes('private chrome: EditorialChrome | null = null')) return m
        return m + '  private chrome: EditorialChrome | null = null\n'
      })
      changed = true
      messages.push('added chrome field')
    }
  }

  // Fix 2: Add showEditorialEndOverlay to import if missing
  if (src.includes('showEditorialEndOverlay(this') && !src.includes('showEditorialEndOverlay,')) {
    // Find the import and add it
    const importRe = /import\s*\{([^}]+)\}\s*from\s*['"]\.\.\/shared\/editorial['"]/
    if (importRe.test(src)) {
      src = src.replace(importRe, (m, imports) => {
        const list = imports.split(',').map(s => s.trim()).filter(Boolean)
        if (!list.includes('showEditorialEndOverlay')) list.push('showEditorialEndOverlay')
        return `import {\n  ${list.join(',\n  ')}\n} from '../shared/editorial'`
      })
      changed = true
      messages.push('added showEditorialEndOverlay to import')
    }
  }

  // Fix 3: If `this.statusText` still referenced, add the field back
  if (src.includes('this.statusText') && !src.match(/private\s+statusText/)) {
    // Need to add the field. But we should use chrome instead
    // For now, just suppress by removing references or using chrome fallback
    // Check if chrome exists
    if (src.includes('this.chrome')) {
      // Replace this.statusText with this.chrome
      src = src.replace(/this\.statusText/g, 'this.chrome')
      changed = true
      messages.push('replaced this.statusText with this.chrome')
    }
  }

  // Fix 4: Remove unused imports/vars - but be conservative
  // Some "unused" vars are just method declarations we replaced. Don't auto-fix these.

  if (changed) {
    writeFileSync(f, src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}: ${messages.join(', ')}`)
  }
  return changed
}

const files = findScenes(GAMES_DIR)
let fixed = 0
for (const f of files) {
  if (fixFile(f)) fixed++
}
console.log(`Fixed ${fixed} files`)
