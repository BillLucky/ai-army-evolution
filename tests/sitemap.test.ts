import { describe, expect, it } from "vitest";

import sitemap from "@/app/sitemap";
import { getPost } from "@/lib/blog";

describe("公开索引合同", () => {
  it("表单不进入 sitemap，栏目不使用构建时间作为修订时间", () => {
    const entries = sitemap();

    expect(entries.some((entry) => entry.url.endsWith("/submit"))).toBe(false);
    expect(entries.find((entry) => entry.url.endsWith("/tools"))?.lastModified)
      .toBeUndefined();
    expect(new Set(entries.map((entry) => entry.url)).size).toBe(entries.length);
  });

  it("文章使用实质修订日期，同时保留原发布日期", () => {
    const slug = "chatgpt-vs-claude-vs-gemini";
    const post = getPost(slug);
    const entry = sitemap().find((item) => item.url.endsWith(`/blog/${slug}`));

    expect(post?.date).toBe("2026-05-30");
    expect(post?.updated).toBe("2026-12-04");
    expect(entry?.lastModified).toEqual(new Date("2026-12-04"));
  });
});
