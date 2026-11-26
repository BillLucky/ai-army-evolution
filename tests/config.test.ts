import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("站点公开配置", () => {
  it("空站点名称回退到正式品牌名", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_NAME", "   ");

    const { SITE_NAME } = await import("@/lib/config");

    expect(SITE_NAME).toBe("AI 军团进化论");
  });

  it("站点 URL 去除首尾空白和末尾斜杠", async () => {
    vi.stubEnv(
      "NEXT_PUBLIC_SITE_URL",
      "  https://superman.zhidun-ai.com/  ",
    );

    const { SITE_URL } = await import("@/lib/config");

    expect(SITE_URL).toBe("https://superman.zhidun-ai.com");
  });
});
