import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const slug = process.argv[2];
if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) { console.error('Usage: npm run new -- my-article-slug');process.exit(1); }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'content/posts', `${slug}.md`);
const template = await fs.readFile(path.join(root, 'content/post-template.md'), 'utf8');
await fs.writeFile(target, template.replace('DATE_PLACEHOLDER', new Date().toISOString()), { flag: 'wx' });
console.log(`Created draft: content/posts/${slug}.md. Set draft: false when ready.`);
