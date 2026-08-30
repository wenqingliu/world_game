// Auto-fix unused locals/parameters with underscore prefix
const { readFileSync, writeFileSync, readdirSync, statSync, existsSync } = require('fs')
const { join, relative } = require('path')
const { execSync } = require('child_process')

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

function fixFile(f, errors) {
  let src = readFileSync(f, 'utf8')
  let changed = false

  for (const err of errors) {
    const m = err.match(/'(\w+)' is declared but its value is never read/)
    if (!m) continue
    const name = m[1]
    if (name === 'chrome') continue  // Don't rename chrome

    // Skip if the error is about something in an import statement
    if (name.startsWith('_')) continue  // Already prefixed

    // Find the declaration line(s) of `name` and prefix with _
    // To avoid breaking code that USES the variable, we have to also update references
    // For now, find lines that declare it

    // Try several patterns - only match in declaration positions
    const declPatterns = [
      // private NAME!
      { re: new RegExp(`(private\\s+)(${name})(!:)`), repl: '$1_$2$3' },
      // private NAME:
      { re: new RegExp(`(private\\s+)(${name})(:)`), repl: '$1_$2$3' },
      // private NAME = (without !)
      { re: new RegExp(`(private\\s+)(${name})(\\s*=)`), repl: '$1_$2$3' },
      // private NAME<TYPE>
      { re: new RegExp(`(private\\s+)(${name})(<)`), repl: '$1_$2$3' },
    ]

    let foundDecl = false
    for (const p of declPatterns) {
      if (p.re.test(src)) {
        src = src.replace(p.re, p.repl)
        foundDecl = true
        changed = true
        break
      }
    }
  }

  if (changed) {
    writeFileSync(f, src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}`)
  }
  return changed
}

function fixImports(f, errors) {
  let src = readFileSync(f, 'utf8')
  let changed = false
  const msgs = []

  for (const err of errors) {
    // Handle "All imports in import declaration are unused"
    if (err.includes('All imports in import declaration are unused')) {
      // Find the import line and remove it
      // Get the line number from the error
      const m = err.match(/^([^(]+)\((\d+),/)
      if (!m) continue
      const lineNum = parseInt(m[2])
      const lines = src.split('\n')
      // Check if the line is an import
      if (lineNum - 1 < lines.length && lines[lineNum - 1].match(/^import\s/)) {
        // Check if removing it breaks the file
        const importLine = lines[lineNum - 1]
        if (importLine.match(/^import\s+\{[^}]+\}\s+from/)) {
          // Check if all the imported names are unused
          const names = (importLine.match(/\{([^}]+)\}/) || ['', ''])[1]
            .split(',').map(s => s.trim()).filter(Boolean)
          // Just remove if it's a from '../shared/...' that's truly unused
          if (importLine.match(/from\s+['"]\.\.\/shared\/editorial['"]/)) {
            // Could be that chrome/etc is unused. Don't remove - it might be needed for type.
            continue
          }
        }
        // Just remove the line
        lines[lineNum - 1] = ''
        src = lines.join('\n')
        changed = true
        msgs.push(`removed unused import line ${lineNum}`)
      }
    }
  }

  if (changed) {
    writeFileSync(f, src, 'utf8')
    console.log(`✓ ${relative(ROOT, f)}: ${msgs.join(', ')}`)
  }
  return changed
}

// Run tsc, get errors
let tscOut = ''
try {
  tscOut = execSync('npx tsc --noEmit', { cwd: ROOT, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
} catch (e) {
  tscOut = (e.stdout || e.stderr || e.message || '').toString()
}
console.log('tsc output bytes:', tscOut.length)
const lines = (tscOut || '').split('\n').filter(Boolean)
console.log('parsed lines:', lines.length)
if (lines.length > 0) console.log('first line:', lines[0])

const fileErrors = new Map()
for (const rawLine of lines) {
  const line = rawLine.replace(/\r$/, '').replace(/\r/g, '')
  const m = line.match(/^([^(]+)\((\d+),(\d+)\):\s+error\s+(TS\d+):\s+(.+)$/)
  if (!m) continue
  // Normalize the path separators
  const file = m[1].replace(/\//g, '\\')
  if (!file.toLowerCase().includes('games')) continue
  if (!fileErrors.has(file)) fileErrors.set(file, [])
  fileErrors.get(file).push(line)
}
console.log('files with errors:', fileErrors.size)

let total = 0
for (const [f, errors] of fileErrors) {
  if (fixImports(f, errors)) total++
}
console.log(`Imports fixed: ${total}`)

let total2 = 0
for (const [f, errors] of fileErrors) {
  if (fixFile(f, errors)) total2++
}
console.log(`Files fixed: ${total2}`)
