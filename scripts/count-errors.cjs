// Count tsc errors per file
const { spawnSync } = require('child_process');
const path = require('path');
const tscCmd = path.join(process.cwd(), 'node_modules', '.bin', 'tsc.cmd');
const result = spawnSync('cmd.exe', ['/c', tscCmd, '--noEmit'], { cwd: process.cwd() });
const stdout = result.stdout ? result.stdout.toString('utf8') : '';
const stderr = result.stderr ? result.stderr.toString('utf8') : '';
const out = stdout + stderr;
const lines = out.split(/\r?\n/).filter(Boolean);
const perFile = {};
let total = 0;
for (const line of lines) {
  const m = line.match(/^(.+?)\(\d+,\d+\):\s+error\s+TS\d+:/);
  if (m) {
    perFile[m[1]] = (perFile[m[1]] || 0) + 1;
    total++;
  }
}
console.log('TOTAL', total);
const sorted = Object.entries(perFile).sort((a, b) => b[1] - a[1]);
for (const [f, c] of sorted) {
  console.log(c.toString().padStart(5), f);
}
