const s = "src\\games\\air-hockey\\AirHockeyScene.ts(31,11): error TS6133: 'chrome' is declared but its value is never read."
console.log('line:', s)
const m = s.match(/^([^(]+)\((\d+),(\d+)\):\s+error\s+(TS\d+):\s+(.+)$/)
console.log('match:', m)
