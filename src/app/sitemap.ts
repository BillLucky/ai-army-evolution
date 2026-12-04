import type { MetadataRoute } from "next";
import { getAllPostMeta } from "@/lib/blog";

import { SITE_URL as baseUrl } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    // 未维护真实修订日期的栏目省略 lastModified，避免每次部署制造更新时间。
    { url: `${baseUrl}/` },
    { url: `${baseUrl}/tools` },
    { url: `${baseUrl}/blog` },
    { url: `${baseUrl}/learn` },
    { url: `${baseUrl}/community` },
  ];

  const blogRoutes: MetadataRoute.Sitemap = getAllPostMeta().map((p) => ({
    url: `${baseUrl}/blog/${p.slug}`,
    lastModified: new Date(p.updated ?? p.date),
  }));

  return [...staticRoutes, ...blogRoutes];
}
