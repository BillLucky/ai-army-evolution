# SEO 内容维护与 2026-12-04 修订

**发现 URL 不等于处罚。** GSC 的 Discovered – currently not indexed 表示尚未抓取，
不能把该状态作为正文已被判低质的证据。先检查真实状态码、canonical、robots、
noindex、内链与人工处罚报告，再决定修改。

**日期必须对应实际内容变化。** 文章 frontmatter 的 `date` 为原发布日期，`updated`
为实质修订日期，均使用带引号的 YYYY-MM-DD。栏目没有可靠修订日期时省略 lastmod，
不使用构建时间替代。不要批量刷新历史文章日期。

**文章说明适用边界。** 产品价格、安装方式、模型版本应链接官方依据；主观结论必须
提供任务、样本和评价方法。AI 写作署名不应在 JSON-LD 中伪装成真人评测者。
历史文章提示不是事实复核的替代品，应继续逐篇维护。

**本版修订。** 选型文章移除无依据排名和第一人称体验，改为任务评估方法；Claude Code
文核对安装与订阅/API 计费区别。投稿表单保持可访问，使用 noindex/follow 并移出 sitemap。
正文保留原 URL，不做无关迁移。

**发布后验收。** 检查 sitemap 为 26 个唯一 URL，投稿页 robots 与 googlebot 都为
noindex/follow，文章页仍 index/follow；抽查修订日期、原发布日期与 JSON-LD 一致。
对实质修订页面各请求一次索引即可，不以重复提交替代内容改进。

**本版验证。** 99 项测试、TypeScript 与生产构建通过；ESLint 无错误，2 条既有警告。
本地生产服务的 26 个 sitemap 页面全部通过 200、自引用 canonical、index 指令、
单一 H1 与有效 JSON-LD 检查；投稿页两种 noindex 指令符合预期。尚未发布生产。
