import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

export const categories = ['应用与部署', '计算机视觉', '模型训练'];
export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export function parsePost(source, filename, now = new Date()) {
  const { data, content } = matter(source);
  const slug = filename.replace(/\.md$/, '');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${filename}: filename must be a lowercase URL slug.`);
  for (const key of ['title', 'description', 'date', 'category']) {
    if (typeof data[key] !== 'string' || !data[key].trim()) throw new Error(`${filename}: ${key} is required (quote dates in YAML).`);
  }
  if (!categories.includes(data.category)) throw new Error(`${filename}: unknown category.`);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(data.date) || !Number.isFinite(Date.parse(data.date))) throw new Error(`${filename}: date must be ISO 8601 with a timezone.`);
  const day = data.date.slice(0, 10);
  if (new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) !== day) throw new Error(`${filename}: invalid calendar date.`);
  if (data.draft !== undefined && typeof data.draft !== 'boolean') throw new Error(`${filename}: draft must be true or false.`);
  if (data.tags !== undefined && (!Array.isArray(data.tags) || data.tags.some(tag => typeof tag !== 'string'))) throw new Error(`${filename}: tags must be an array of strings.`);
  const timestamp = Date.parse(data.date);
  const toc = [];
  let headingIndex = 0;
  const markdown = new Marked({ gfm: true, breaks: false });
  markdown.use({ renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      const id = `section-${++headingIndex}`;
      if (depth <= 3) toc.push({ id, depth, text: sanitizeHtml(text, { allowedTags: [], allowedAttributes: {} }) });
      return `<h${depth} id="${id}">${text}</h${depth}>\n`;
    }
  } });
  const html = sanitizeHtml(markdown.parse(content), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img'],
    allowedAttributes: { ...sanitizeHtml.defaults.allowedAttributes, '*': ['id'], a: ['href', 'title'], img: ['src', 'alt', 'width', 'height', 'loading'], code: ['class'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false
  });
  const characters = (content.match(/[\u3400-\u9fff]/g) || []).length;
  const words = (content.match(/[A-Za-z0-9]+/g) || []).length;
  return { slug, title: data.title.trim(), description: data.description.trim(), date: data.date, timestamp,
    category: data.category, tags: data.tags || [], draft: data.draft === true, future: timestamp > now.getTime(),
    readingMinutes: Math.max(1, Math.ceil(characters / 380 + words / 220)), html, toc,
    cover: ['deployment', 'vision', 'training'][categories.indexOf(data.category)] };
}

export async function loadPosts(directory, now = new Date()) {
  const names = (await fs.readdir(directory)).filter(name => name.endsWith('.md')).sort();
  const posts = await Promise.all(names.map(async name => parsePost(await fs.readFile(path.join(directory, name), 'utf8'), name, now)));
  return posts.filter(post => !post.draft && !post.future).sort((a, b) => b.timestamp - a.timestamp || a.slug.localeCompare(b.slug));
}

export function makeRss(posts, config) {
  const base = config.url.replace(/\/$/, '');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${escape(config.title)}</title><link>${escape(base)}/</link><description>${escape(config.description)}</description><language>${escape(config.language)}</language>
<atom:link href="${escape(base)}/rss.xml" rel="self" type="application/rss+xml"/>
${posts.length ? `<lastBuildDate>${new Date(posts[0].timestamp).toUTCString()}</lastBuildDate>` : ''}
${posts.map(post => { const url = `${base}/posts/${post.slug}.html`; return `<item><title>${escape(post.title)}</title><link>${escape(url)}</link><guid isPermaLink="true">${escape(url)}</guid><pubDate>${new Date(post.timestamp).toUTCString()}</pubDate><description>${escape(post.description)}</description><category>${escape(post.category)}</category></item>`; }).join('\n')}
</channel></rss>\n`;
}
