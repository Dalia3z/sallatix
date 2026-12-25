// Fails when a component reads a dictionary key that fr.ts does not define.
// Run before every push: `npm run check:i18n` (also: node scripts/i18n-check.mjs).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lines = fs.readFileSync(ROOT + '/src/lib/i18n/fr.ts', 'utf8').split('\n');
const defined = new Set();
let started = false, depth = 0;
const stack = [];
for (const line of lines) {
  if (!started) {
    if (/^export const fr = \{/.test(line)) { started = true; depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length; }
    continue;
  }
  while (stack.length && depth < stack[stack.length - 1].openDepth + 1) stack.pop();
  const sec = line.match(/^\s*([A-Za-z0-9_]+):\s*\{\s*$/);
  const leaf = line.match(/^\s*([A-Za-z0-9_]+):(\s*[^{\s].*)?$/);
  if (sec) stack.push({ name: sec[1], openDepth: depth });
  else if (leaf) defined.add([...stack.map(s => s.name), leaf[1]].join('.'));
  depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
  while (stack.length && depth < stack[stack.length - 1].openDepth + 1) stack.pop();
  if (depth <= 0) break;
}
const files = [];
(function collect(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) collect(p);
    else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
  }
})(ROOT + '/src');
const used = new Map();
let dynamic = 0;
const dynamicFiles = new Set();
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  for (const m of text.matchAll(/(?<![A-Za-z0-9_$.])t\.([A-Za-z][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)/g)) {
    const key = m[1] + '.' + m[2];
    if (!used.has(key)) used.set(key, new Set());
    used.get(key).add(path.relative(ROOT, f));
  }
  for (const m of text.matchAll(/(?<![A-Za-z0-9_$.])t\[/g)) { dynamic++; dynamicFiles.add(path.relative(ROOT, f)); }
}
const missing = [...used.keys()].filter(k => !defined.has(k)).sort();
const unused = [...defined].filter(k => !used.has(k)).sort();
console.log('dictionary keys:', defined.size, '| used section.key paths:', used.size, '| files scanned:', files.length);
console.log('MISSING (' + missing.length + '):');
for (const m of missing) console.log('   t.' + m + '   <- ' + [...used.get(m)].join(', '));
console.log('unused (' + unused.length + '):', unused.join(', '));
console.log('dynamic t[...] accesses:', dynamic, [...dynamicFiles].join(', '));
process.exit(missing.length ? 1 : 0);
