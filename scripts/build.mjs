import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPosts, makeRss, escape, categories } from './content.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await fs.readFile(path.join(root, 'site.config.json'), 'utf8'));
const posts = await loadPosts(path.join(root, 'content/posts'));
const base = config.url.replace(/\/$/, '');
const templates = Object.fromEntries(await Promise.all(['layout', 'home', 'article'].map(async name => [name, await fs.readFile(path.join(root, 'templates', `${name}.html`), 'utf8')])));
const inject = (template, data) => template.replace(/\{\{(\w+)\}\}/g, (_, key) => { if (!(key in data)) throw new Error(`Missing template value: ${key}`);return data[key]; });
const dateLabel = post => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(post.date)).replaceAll('/', '.');
const tagList = post => post.tags.map(tag => `<span>${escape(tag)}</span>`).join('');
function card(post) {
  return `<article class="post-card" data-category="${escape(post.category)}" data-search="${escape([post.title, post.description, ...post.tags].join(' ').toLowerCase())}">
  <a class="post-image" href="./posts/${post.slug}.html" aria-label="阅读：${escape(post.title)}"><img src="./assets/${post.cover}.svg" alt="" width="720" height="420" loading="lazy"><span class="image-category">${escape(post.category)}</span></a>
  <div class="post-meta"><time datetime="${escape(post.date)}">${dateLabel(post)}</time><span>${post.readingMinutes} 分钟阅读</span></div>
  <h3><a href="./posts/${post.slug}.html">${escape(post.title)}</a></h3><p>${escape(post.description)}</p><div class="post-tags">${tagList(post)}</div></article>`;
}
function filters() { return `<div class="article-filters" role="group" aria-label="文章分类"><button class="filter active" data-filter="all" aria-pressed="true">全部 <span>${posts.length}</span></button>${categories.map(category => `<button class="filter" data-filter="${escape(category)}" aria-pressed="false">${escape(category)}</button>`).join('')}</div>`; }
function page(body, title, description, filename, prefix = './', active = '', extraHead = '') {
  return inject(templates.layout, { body, title: escape(title), description: escape(description), canonical: `${base}/${filename === 'index.html' ? '' : filename}`, rss: `${base}/rss.xml`, prefix, activeHome: active === 'home' ? 'active' : '', activeArticles: active === 'articles' ? 'active' : '', repository: config.repository, discussions: config.discussions, hub: config.hub, year: new Date().getFullYear(), extraHead });
}
const homeBody = inject(templates.home, { cards: posts.slice(0, 3).map(card).join(''), count: posts.length, latestDate: posts.length ? dateLabel(posts[0]) : '等待第一篇文章', filters: filters(), repository: config.repository, discussions: config.discussions, hub: config.hub, rss: `${base}/rss.xml` });
const outputs = new Map();
outputs.set('index.html', page(homeBody, config.title, config.description, 'index.html', './', 'home'));
const archiveBody = `<main id="main" class="archive-page wrap"><div class="archive-intro"><a class="back-link" href="./index.html">返回首页</a><p class="eyebrow">Notes from the frontier</p><h1>在实践中，理解 AI。</h1><p>应用与部署、图像处理、模型训练。记录可复现的方法，也记录值得继续追问的问题。</p></div><section class="article-collection" aria-label="所有文章"><div class="article-tools">${filters()}<label class="search-box"><svg aria-hidden="true"><use href="#i-search"/></svg><input type="search" placeholder="搜索文章、关键词…" aria-label="搜索文章" autocomplete="off"></label></div><p class="search-count" role="status">共 ${posts.length} 篇文章</p><div class="post-grid">${posts.map(card).join('')}</div><div class="empty-search" hidden><h2>没有找到相关笔记</h2><p>换个关键词，或清除筛选再试一次。</p><button class="button secondary clear-search">清除筛选</button></div></section><div class="archive-rss"><svg><use href="#i-rss"/></svg><p>不必反复刷新，订阅更新就好。</p><a href="./subscribe.html">获取 RSS 订阅地址</a></div></main>`;
outputs.set('articles.html', page(archiveBody, `文章 · ${config.title}`, config.description, 'articles.html', './', 'articles'));
for (const post of posts) {
  const others = posts.filter(item => item.slug !== post.slug).slice(0, 2);
  const article = inject(templates.article, { title: escape(post.title), description: escape(post.description), category: escape(post.category), date: escape(post.date), dateLabel: dateLabel(post), readTime: post.readingMinutes, author: escape(config.author), cover: post.cover, content: post.html,
    toc: post.toc.map(item => `<a href="#${item.id}" class="toc-depth-${item.depth}">${escape(item.text)}</a>`).join(''), tags: tagList(post), discussions: config.discussions,
    related: others.map(item => `<a class="related-link" href="./${item.slug}.html"><span>${escape(item.category)}</span><strong>${escape(item.title)}</strong></a>`).join('') });
  const structured = JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.description, datePublished: post.date, author: { '@type': 'Person', name: config.author }, mainEntityOfPage: `${base}/posts/${post.slug}.html` }).replace(/</g, '\\u003c');
  outputs.set(`posts/${post.slug}.html`, page(article, `${post.title} · ${config.title}`, post.description, `posts/${post.slug}.html`, '../', 'articles', `<script type="application/ld+json">${structured}</script>`));
}
const subscribe = `<main id="main" class="subscribe-page wrap"><a class="back-link" href="./index.html">返回首页</a><div class="subscribe-icon"><svg><use href="#i-rss"/></svg></div><p class="eyebrow">Keep your curiosity connected</p><h1>下一篇笔记，<br>在你的阅读器里见。</h1><p class="lead">订阅前沿 AI 应用与部署、图像处理和模型训练的方法笔记。<br>无需注册本站，也不需要留下邮箱。</p><div class="rss-address"><code>${base}/rss.xml</code><button class="copy-feed" data-copy="${base}/rss.xml">复制地址</button></div><p class="copy-status" role="status"></p><a class="text-link" href="./rss.xml">打开 RSS 源文件</a><div class="subscribe-help"><div><h2>个人阅读</h2><p>在你使用的 RSS 阅读器中选择“添加订阅”，粘贴上方地址即可。</p></div><div><h2>Welkin Flare 成员聚合</h2><p>将上方地址加入主站的成员订阅源。个人站发布后，主站下次同步时便能读取文章。</p><a class="text-link" href="${config.hub}feed">查看成员动态</a></div></div></main>`;
outputs.set('subscribe.html', page(subscribe, `RSS 订阅 · ${config.title}`, '订阅 xiaoxiao 的 AI 实践手记。', 'subscribe.html'));
outputs.set('404.html', page(`<main id="main" class="not-found wrap"><p class="eyebrow">404 / Signal not found</p><h1>这条路径，暂时没有结果。</h1><p>页面可能已经移动，去文章列表继续探索吧。</p><a class="button primary" href="${base}/articles.html">浏览文章</a></main>`, '页面不存在 · AI 实践手记', '页面不存在。', '404.html', `${base}/`));
outputs.set('rss.xml', makeRss(posts, config));
outputs.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'articles.html', 'subscribe.html', ...posts.map(post => `posts/${post.slug}.html`)].map(url => `<url><loc>${escape(`${base}/${url}`)}</loc></url>`).join('')}</urlset>`);
outputs.set('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
outputs.set('.nojekyll', '');
// Pages custom domain: CNAME pins the domain for Actions deployments.
outputs.set('CNAME', `${new URL(base).host}\n`);
// Only remove generated article pages recorded by the previous build.
let previous = [];
try { previous = JSON.parse(await fs.readFile(path.join(root, '.generated.json'), 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
for (const filename of previous) {
  if (!outputs.has(filename) && /^posts\/[a-z0-9-]+\.html$/.test(filename)) await fs.rm(path.join(root, filename), { force: true });
}
for (const [filename, content] of outputs) { await fs.mkdir(path.dirname(path.join(root, filename)), { recursive: true });await fs.writeFile(path.join(root, filename), content); }
await fs.writeFile(path.join(root, '.generated.json'), JSON.stringify([...outputs.keys()], null, 2));
// Deployment is an allowlist: unpublished Markdown and backups never enter dist.
const dist = path.join(root, 'dist');
if (path.dirname(dist) !== root) throw new Error('Unsafe output directory');
await fs.rm(dist, { recursive: true, force: true });await fs.mkdir(dist, { recursive: true });
for (const [filename, content] of outputs) { await fs.mkdir(path.dirname(path.join(dist, filename)), { recursive: true });await fs.writeFile(path.join(dist, filename), content); }
for (const filename of ['style.css', 'site.js', 'favicon.svg']) await fs.copyFile(path.join(root, filename), path.join(dist, filename));
await fs.cp(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });
console.log(`Built ${posts.length} published articles, homepage, archive, RSS and sitemap. Output: dist/`);
