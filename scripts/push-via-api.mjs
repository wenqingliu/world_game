// Push the local working tree to GitHub via the Git Data API + Contents API.
// Empty repos don't accept POST /git/blobs, so we first bootstrap a single file
// via the Contents API (which creates an initial commit), then use the git
// data API for the bulk upload.
import { readFileSync, statSync, readdirSync } from 'node:fs'
import { join, relative, sep, posix } from 'node:path'

const [, , TOKEN, OWNER, REPO] = process.argv
if (!TOKEN || !OWNER || !REPO) {
  console.error('Usage: node push-via-api.mjs <token> <owner> <repo>')
  process.exit(1)
}

const ROOT = process.cwd()
const API = `https://api.github.com/repos/${OWNER}/${REPO}`

const SKIP = new Set(['node_modules', 'dist', 'dist-ssr', 'smoke-out', '.git', 'world-game.bundle'])
const SKIP_FILES = new Set(['.env', '.env.local', '.env.*.local'])

// Read .gitignore and use it to filter
const ignoreLines = readFileSync(join(ROOT, '.gitignore'), 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('!') && !l.startsWith('#'))
const ignoreRe = []
for (const pat of ignoreLines) {
  if (pat.includes('*')) {
    const re = new RegExp(
      '^' +
        pat.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') +
        '$',
    )
    ignoreRe.push(re)
  }
}
function isIgnored(rel) {
  if (SKIP_FILES.has(rel)) return true
  if (SKIP.has(rel.split('/')[0])) return true
  const unix = rel.split(sep).join('/')
  for (const re of ignoreRe) if (re.test(unix) || re.test(posix.basename(unix))) return true
  return false
}

function walk(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, ent.name)
    if (ent.isDirectory()) {
      if (SKIP.has(ent.name)) continue
      walk(full, out)
    } else if (ent.isFile()) {
      const rel = relative(ROOT, full)
      if (!isIgnored(rel)) out.push(rel)
    }
  }
  return out
}

const files = walk(ROOT)
console.log(`[api-push] ${files.length} files to upload`)

async function gh(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'world-game-push-script',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  if (!res.ok) {
    console.error(`[api-push] ${method} ${path} -> ${res.status}\n${text}`)
    throw new Error(`${method} ${path} failed: ${res.status}`)
  }
  return text ? JSON.parse(text) : null
}

// 1. Find current main (might 409 on empty repo).
let parentSha = null
let parentTree = null
try {
  const ref = await gh('GET', '/git/ref/heads/main')
  parentSha = ref.object.sha
  const commit = await gh('GET', `/git/commits/${parentSha}`)
  parentTree = commit.tree.sha
  console.log(`[api-push] main is at ${parentSha.slice(0, 7)}`)
} catch {
  console.log('[api-push] main does not exist yet; bootstrapping with Contents API')
  // Bootstrap: create a .gitignore via the Contents API.
  // This creates an initial commit so the repo is no longer empty.
  const gitignore = readFileSync(join(ROOT, '.gitignore'), 'utf8')
  const init = await gh('PUT', '/contents/.gitignore', {
    message: 'Initial commit (bootstrap)',
    content: Buffer.from(gitignore, 'utf8').toString('base64'),
  })
  parentSha = init.commit.sha
  parentTree = init.commit.tree.sha
  console.log(`[api-push] bootstrapped main at ${parentSha.slice(0, 7)}`)
}

// 2. Create blobs for every file.
const blobEntries = []
let i = 0
for (const rel of files) {
  const full = join(ROOT, rel)
  const text = readFileSync(full, 'utf8')
  const blob = await gh('POST', '/git/blobs', {
    content: text,
    encoding: 'utf-8',
  })
  blobEntries.push({
    path: rel.split(sep).join('/'),
    mode: '100644',
    type: 'blob',
    sha: blob.sha,
  })
  if (++i % 25 === 0) console.log(`[api-push] blobs ${i}/${files.length}`)
}
console.log(`[api-push] blobs: ${blobEntries.length}`)

// 3. Create tree on top of the parent.
const tree = await gh('POST', '/git/trees', {
  base_tree: parentTree || undefined,
  tree: blobEntries,
})
console.log(`[api-push] tree: ${tree.sha}`)

// 4. Create commit.
const commit = await gh('POST', '/git/commits', {
  message:
    'Initial commit: 33-game Switch 51 World clone (Vite + React + Phaser)\n\n' +
    '- 33 playable games via Phaser 3 scenes\n' +
    '- Vite 5 + React 18 + TypeScript strict + Tailwind 3 + Zustand\n' +
    '- Editorial / Tabletop 51 World visual\n' +
    '- Editorial chrome + shared piece animations\n' +
    '- PvP / PvAI toggle on 26 of 33 games\n' +
    '- 20 SVG illustrations for game cards\n' +
    '- Real browser smoke test: 33/33 games load, render, and accept input',
  tree: tree.sha,
  parents: parentSha ? [parentSha] : [],
})
console.log(`[api-push] commit: ${commit.sha}`)

// 5. Update main ref.
await gh('PATCH', '/git/refs/heads/main', { sha: commit.sha, force: true })
console.log('[api-push] updated main')

console.log(`\nDone. https://github.com/${OWNER}/${REPO}`)
