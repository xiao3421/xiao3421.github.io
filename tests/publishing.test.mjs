import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { parsePost, loadPosts, makeRss } from '../scripts/content.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const now = new Date('2026-12-12T12:00:00+08:00');
const source = (overrides = {}, body = '## 第一个步骤\n\n正文。') => {
  const data = { title: 'AI & 图像 <实践>', description: '一篇包含 & 和 < 的说明。', date: '2026-12-11T09:00:00+08:00', category: '应用与部署', tags: ['AI'], draft: false, ...overrides };
  return `---\n${Object.entries(data).map(([key,value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n${body}`;
};
test('frontmatter rejects invalid publication metadata', () => {
  for (const data of [{ title:'' }, { date:'2026-12-01' }, { date:'2026-02-30T00:00:00+08:00' }, { category:'不存在' }, { draft:'false' }, { tags:'AI' }]) assert.throws(() => parsePost(source(data), 'a-note.md', now));
  assert.throws(() => parsePost(source(), '../unsafe.md', now));
  assert.equal(parsePost(source(), 'valid-note.md', now).draft, false);
});
test('Markdown creates unique anchors and strips executable HTML', () => {
  const post = parsePost(source({}, '## 相同标题\n\n## 相同标题\n\n<script>alert(1)</script>\n\n<a href="javascript:alert(1)" onclick="alert(2)">链接</a>\n\n<img src="x.png" onerror="alert(3)">\n\n```js\nconst a = 1 < 2;\n```'), 'safe.md', now);
  assert.deepEqual(post.toc.map(item => item.id), ['section-1','section-2']);
  assert.doesNotMatch(post.html, /<script|javascript:|onclick=|onerror=/);
  assert.match(post.html, /language-js/);
  assert.match(post.html, /1 &lt; 2/);
});
test('only published articles enter a feed; draft, future and sorting are enforced', async () => {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-notes-'));
  try {
    for (const [slug, data] of Object.entries({ older:{date:'2026-12-10T09:00:00+08:00'}, newer:{}, draft:{draft:true}, future:{date:'2027-01-01T09:00:00+08:00'} })) await fs.writeFile(path.join(folder,`${slug}.md`), source(data));
    const posts = await loadPosts(folder, now);
    assert.deepEqual(posts.map(post => post.slug), ['newer','older']);
    const config = {url:'https://example.org/',title:'AI & Notes',description:'中文 <说明>',language:'zh-CN'};
    const xml = makeRss(posts, config);
    assert.equal(XMLValidator.validate(xml), true);
    const parsed = new XMLParser({ignoreAttributes:false}).parse(xml).rss.channel;
    assert.equal(parsed.title, config.title);assert.equal(parsed.description, config.description);
    assert.equal(parsed.item.length, 2);assert.equal(parsed.item[0].title, posts[0].title);
    assert.equal(parsed.item[0].link, 'https://example.org/posts/newer.html');
    assert.equal(parsed.item[0].guid['@_isPermaLink'], 'true');
    assert.equal(parsed.item[0].pubDate, 'Fri, 11 Dec 2026 01:00:00 GMT');
    assert.equal(parsed['atom:link']['@_href'], 'https://example.org/rss.xml');
    assert.equal(XMLValidator.validate(makeRss([],config)),true);
  } finally { await fs.rm(folder,{recursive:true,force:true}); }
});
test('built feed matches every public article and resolves to generated pages', async () => {
  const posts = await loadPosts(path.join(root,'content/posts'));
  const config = JSON.parse(await fs.readFile(path.join(root,'site.config.json'),'utf8'));
  const xml = await fs.readFile(path.join(root,'dist/rss.xml'),'utf8');
  assert.equal(XMLValidator.validate(xml),true);
  const channel = new XMLParser().parse(xml).rss.channel;
  const items = channel.item ? (Array.isArray(channel.item) ? channel.item : [channel.item]) : [];
  assert.equal(items.length,posts.length);assert.equal(new Set(items.map(item=>item.link)).size,items.length);
  for (const [index,post] of posts.entries()) {
    assert.equal(items[index].title,post.title);assert.equal(items[index].category,post.category);
    assert.equal(items[index].link,`${config.url}/posts/${post.slug}.html`);
    const html=await fs.readFile(path.join(root,'dist/posts',`${post.slug}.html`),'utf8');
    assert.ok(html.includes(post.title));assert.match(html,/application\/rss\+xml/);
  }
});
test('deployment contains complete static links and excludes authoring sources', async () => {
  const dist = path.join(root,'dist');
  const entries = await fs.readdir(dist,{recursive:true});
  assert.ok(!entries.some(name=>/node_modules|\.backup|\.md$|content|templates|tests/.test(name)));
  for (const filename of entries.filter(name=>name.endsWith('.html'))) {
    const html = await fs.readFile(path.join(dist,filename),'utf8');
    assert.doesNotMatch(html,/\{\{\w+\}\}/);
    for (const match of html.matchAll(/(?:href|src)="([^"<>]+)"/g)) {
      const reference=match[1];
      if (/^(https?:|mailto:|#|data:)/.test(reference)) continue;
      const [pathname] = reference.split(/[?#]/);
      const target=path.resolve(path.dirname(path.join(dist,filename)),decodeURIComponent(pathname));
      assert.ok(target.startsWith(dist+path.sep),`${filename}: outside deployment ${reference}`);
      assert.ok((await fs.stat(target)).isFile(),`${filename}: missing ${reference}`);
    }
  }
  for(const filename of ['index.html','rss.xml','articles.html']) assert.equal(await fs.readFile(path.join(root,filename),'utf8'),await fs.readFile(path.join(dist,filename),'utf8'));
});
test('deployment pins the configured custom domain and canonical URLs', async () => {
  const config = JSON.parse(await fs.readFile(path.join(root,'site.config.json'),'utf8'));
  const host = new URL(config.url).host;
  assert.equal(host, 'xiaoxiao3421.xyz');
  assert.equal((await fs.readFile(path.join(root,'dist/CNAME'),'utf8')).trim(), host);
  for (const filename of ['index.html','articles.html','subscribe.html','404.html','rss.xml','sitemap.xml','robots.txt']) {
    const text = await fs.readFile(path.join(root,'dist',filename),'utf8');
    assert.ok(text.includes(host), `${filename} does not reference ${host}`);
    assert.doesNotMatch(text, /https:\/\/xiao3421\.github\.io/, `${filename} still references the old GitHub Pages domain`);
  }
});
