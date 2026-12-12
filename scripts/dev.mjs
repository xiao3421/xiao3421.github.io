import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function build() { const result = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'inherit' });return result.status === 0; }
if (!build()) process.exit(1);
await import('./serve.mjs');
let timer;
for (const entry of ['content', 'templates', 'assets', 'style.css', 'site.js', 'site.config.json']) {
  watch(path.join(root, entry), { recursive: true }, () => { clearTimeout(timer);timer = setTimeout(() => { if (build()) console.log('Rebuilt. Refresh your browser.'); }, 200); });
}
