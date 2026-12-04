import { afterEach, describe, expect, it, vi } from "vitest";
import { renderArticle } from "@/lib/blog";
import { requestJson } from "@/lib/client-request";

afterEach(() => vi.unstubAllGlobals());

describe("文章目录", () => {
  it("代码块内标题不进入目录，重复章节获得不同锚点", () => {
    const result = renderArticle("## **开始**\n\n```md\n## 示例\n```\n\n## 开始");
    expect(result.headings).toEqual([
      { id: "section-1", title: "开始" },
      { id: "section-2", title: "开始" },
    ]);
    expect(result.html).toContain('<h2 id="section-2">开始</h2>');
    expect(renderArticle("## 下一篇").headings[0].id).toBe("section-1");
  });
});

describe("社群 HTTP 反馈", () => {
  it.each([429, 500])("HTTP %i 不能被当作成功", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status })));
    await expect(requestJson("/api/submissions/vote")).rejects.toThrow();
  });

  it("成功响应保留服务端结果", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ votes: 7 })));
    await expect(requestJson("/api/submissions/vote")).resolves.toEqual({ votes: 7 });
  });
});
