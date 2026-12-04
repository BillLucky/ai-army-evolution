// 博客数据层：读取 src/content/blog/*.md，解析 frontmatter + 编译正文为 HTML。
// 在服务端（Server Component / 构建期）运行，文章页静态预渲染，运行时零额外开销。
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { Marked, Renderer } from "marked";

import type { BlogPost, BlogPostMeta } from "@/lib/types";

const BLOG_DIR = path.join(process.cwd(), "src/content/blog");

/** 从实际渲染的标题生成目录，避免把 fenced code 中的 Markdown 当成章节。 */
export function renderArticle(markdown: string) {
  const headings: BlogPost["headings"] = [];
  const renderer = new Renderer();
  renderer.heading = function ({ tokens, depth }) {
    const titleHtml = this.parser.parseInline(tokens);
    if (depth !== 2) {
      return `<h${depth}>${titleHtml}</h${depth}>\n`;
    }

    const id = `section-${headings.length + 1}`;
    const title = titleHtml
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    headings.push({ id, title });
    return `<h2 id="${id}">${titleHtml}</h2>\n`;
  };

  const parser = new Marked({ renderer, gfm: true, breaks: false });
  return { html: parser.parse(markdown) as string, headings };
}

function estimateReadingMinutes(markdown: string): number {
  // 中文按字符数估算，约 400 字/分钟
  const chars = markdown.replace(/\s/g, "").length;
  return Math.max(1, Math.round(chars / 400));
}

function listFiles(): string[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"));
}

function parseFile(file: string): BlogPost {
  const slug = file.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
  const { data, content } = matter(raw);
  const { html, headings } = renderArticle(content);
  return {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ""),
    author: String(data.author ?? "老一"),
    date: String(data.date ?? "2026-05-30"),
    updated: data.updated ? String(data.updated) : undefined,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    emoji: String(data.emoji ?? "📝"),
    gradient: String(data.gradient ?? "from-violet-500 to-indigo-500"),
    relatedTools: Array.isArray(data.relatedTools)
      ? data.relatedTools.map(String)
      : [],
    cover: String(data.cover ?? "文章"),
    readingMinutes: estimateReadingMinutes(content),
    headings,
    html,
  };
}

/** 全部文章（含正文）——按实质修订或发布日期倒序。 */
export function getAllPosts(): BlogPost[] {
  return listFiles()
    .map(parseFile)
    .sort((a, b) => {
      const dateOrder = (b.updated ?? b.date).localeCompare(a.updated ?? a.date);
      return dateOrder || a.slug.localeCompare(b.slug);
    });
}

/** 列表用的轻量元信息（不含正文 HTML）。 */
export function getAllPostMeta(): BlogPostMeta[] {
  return getAllPosts().map((post) => {
    const { html, headings, ...meta } = post;
    void html;
    void headings;
    return meta;
  });
}

export function getPost(slug: string): BlogPost | undefined {
  const file = `${slug}.md`;
  if (!fs.existsSync(path.join(BLOG_DIR, file))) return undefined;
  return parseFile(file);
}

export function getAllSlugs(): string[] {
  return listFiles().map((f) => f.replace(/\.md$/, ""));
}

/** 取同标签的相关文章（排除自己），最多 n 篇。 */
export function getRelatedPosts(slug: string, n = 3): BlogPostMeta[] {
  const all = getAllPostMeta();
  const self = all.find((p) => p.slug === slug);
  if (!self) return all.filter((p) => p.slug !== slug).slice(0, n);
  const scored = all
    .filter((p) => p.slug !== slug)
    .map((p) => ({
      p,
      score: p.tags.filter((t) => self.tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, n).map((s) => s.p);
}
