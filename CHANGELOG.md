# 更新日志 · Changelog

本项目的所有重要变更都会记录在本文件中。

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

<!-- 下一个版本的改动记录在此累积。 -->

### Fixed · 修复

- 修复宿主机投稿数据与容器 UID/GID 不匹配导致的保存 500；发布前备份、校验并限定修复权限。
- 部署增加互斥锁、运行 commit 标签、数据写入检查与失败自动回退，保留旧容器。
- 发布前执行应用及权限回归测试；Git 推送失败时停止部署。

- 增加文章章节目录，修订日期在列表可见，修订文章优先展示；长链接避免撑破移动页面。
- 社群加载失败显示重试入口，点赞只在服务端确认后更新，429/500 不再伪装成功。
- 社群外链增加 UGC 标记；修订编程工具与免费工具两篇历史文章及写作规范。

- 文章区分发布日期与实质修订日期，历史材料提示时效边界；AI 署名使用站点组织归属。
- 移除 sitemap 的构建时间戳与投稿表单，表单保持可用但不参与搜索索引。
- 重写助手选型文章，删除缺少测试依据的排名与体验声明，补正 Claude Code 安装及计费说明。

- 空的站点名称环境变量不再生成缺失品牌名的标题与社交分享元数据。
- 新增 `llms.txt`，补齐生成式检索使用的站点定位与主要公开入口。

## [1.0.0] - 2026-05-30

🎉 首次正式发布 · Initial public release。

### Added · 新增

- **工具导航**：61+ 精选 AI 工具，十大分类，支持按分类 / 地区 / 价格筛选与关键词搜索。
- **博客系统**：21 篇深度好文，基于 Markdown（gray-matter + marked），文章页构建期静态预渲染。
- **学习中心**：新手 → 进阶 → 高级三阶段学习路线图，配 42+ 精选课程 / 文档 / 视频资源。
- **社群投稿**：无需登录的工具投稿与点赞，数据持久化到文件数据库。
- **飞书知识库直达**：社群沉淀的 7 大栏目一键跳转。
- **SEO / GEO**：动态 `robots` / `sitemap` / `manifest`，每页 metadata 与 JSON-LD 结构化数据，统一 canonical / OG。
- **安全加固**：全站安全响应头与 CSP，投稿 / 点赞按 IP 限流与输入校验净化。
- **Docker 部署**：`output: standalone` 构建，配套 Dockerfile、nginx 配置与一键发布脚本。
- **可复用 Skills**：`superman-write-blog`、`superman-add-content`、`superman-publish` 三个 Claude Code skill，沉淀高频内容与运维流程。

[Unreleased]: https://github.com/BillLucky/ai-army-evolution/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/BillLucky/ai-army-evolution/releases/tag/v1.0.0
