const fs = require('fs');
const file = process.argv[2];
const lineNum = parseInt(process.argv[3], 10);
const lines = fs.readFileSync(file, 'utf8').split('\n');
const line = lines[lineNum - 1];
for (let i = 0; i < line.length; i++) {
  const c = line.charCodeAt(i);
  console.log(i.toString().padStart(3), c.toString(16).padStart(4, '0'), JSON.stringify(line[i]));
}
