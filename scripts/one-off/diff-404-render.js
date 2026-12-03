// One-off: shows how each app's 404 copy on disk differs from the kit's
// rendering, line by line. It reuses the kit's own APPS table and render404(),
// so the comparison is exactly the one sync-suite-test-kit.js makes.
// Usage: node scripts/one-off/diff-404-render.js [app ...]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const KIT = path.join(__dirname, '..', 'suite', 'sync-suite-test-kit.js');
const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const source = fs.readFileSync(KIT, 'utf8').replace(/\nmain\(\);[\s\S]*$/, '\n');
const sandbox = vm.createContext({ require, console, process, __dirname: path.dirname(KIT), __filename: KIT });
vm.runInContext(source + '\nglobalThis.__kit = { APPS, render404 };', sandbox);
const { APPS, render404 } = sandbox.__kit;

const wanted = process.argv.slice(2);
for (const spec of APPS) {
  if (wanted.length && !wanted.includes(spec.app)) continue;
  const file = path.join(SUITE_ROOT, spec.app, '404.html');
  if (!fs.existsSync(file)) { console.log(`${spec.app}: sin 404.html`); continue; }
  const onDisk = fs.readFileSync(file, 'utf8');
  const rendered = render404(spec);
  if (onDisk === rendered) { console.log(`${spec.app}: identico`); continue; }
  const a = onDisk.replace(/\r\n/g, '\n').split('\n');
  const b = rendered.replace(/\r\n/g, '\n').split('\n');
  console.log(`${spec.app}: DIFIERE (disco ${onDisk.length} bytes / render ${rendered.length} bytes)`);
  let shown = 0;
  for (let i = 0; i < Math.max(a.length, b.length) && shown < 10; i++) {
    if (a[i] !== b[i]) {
      console.log(`  linea ${i + 1}:`);
      console.log(`    disco:  ${JSON.stringify(a[i])}`);
      console.log(`    render: ${JSON.stringify(b[i])}`);
      shown++;
    }
  }
}
