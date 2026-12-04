// Code-shape metrics for every hand-written source file. Each batch report quotes
// this output; `--json` writes a machine-readable copy for comparing batches.
import fs from 'node:fs';
import path from 'node:path';

export const LIMITS = {fileLines: 400, lineLength: 140};
export const ROOTS = ['src', 'design-system', 'scripts', 'tests'];
const CODE = /\.(mjs|js|jsx|css)$/;
// Generated from tokens.json / src/styles; checked through their sources instead.
const GENERATED = new Set(['design-system/tokens.css', 'src/style.css']);

const base = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

export function measure() {
  return ROOTS.flatMap(root => walk(path.join(base, root)))
    .map(file => path.relative(base, file))
    .filter(file => CODE.test(file) && !GENERATED.has(file))
    .map(file => {
      const lines = fs.readFileSync(path.join(base, file), 'utf8').split('\n');
      const longest = Math.max(...lines.map(l => l.length));
      return {file, lines: lines.length, longest};
    })
    .sort((a, b) => b.lines - a.lines);
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const rows = measure();
  const total = rows.reduce((s, r) => s + r.lines, 0);
  const over = rows.filter(r => r.lines > LIMITS.fileLines || r.longest > LIMITS.lineLength);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({limits: LIMITS, files: rows.length, totalLines: total, rows}, null, 2));
  } else {
    console.log(
      `files ${rows.length} · total lines ${total} · limits ${LIMITS.fileLines} lines / ${LIMITS.lineLength} chars`,
    );
    console.log('largest files:');
    for (const r of rows.slice(0, 10))
      console.log(`  ${String(r.lines).padStart(4)}  max ${String(r.longest).padStart(3)}  ${r.file}`);
    console.log(over.length ? `OVER LIMIT: ${over.map(r => r.file).join(', ')}` : 'all files within limits');
  }
}
