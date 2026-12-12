# xiaoxiao · AI 实践手记

面向前沿 AI 应用与部署、图像处理和模型训练的个人技术站，站点地址为 <https://xiaoxiao3421.xyz/>。深蓝科技风，包含首页、文章列表、分类与搜索、独立文章页、图像处理实验、深浅主题和 RSS。站点不依赖第三方字体、统计脚本或远程图片。

首批 3 篇是方法笔记，不是个人实测成果。文章中的技术资料链接指向 Ollama、OpenCV 和 PyTorch 官方文档。图像实验运行在访问者的浏览器里，上传图片不会发送到服务器。

## 这次怎样上传 GitHub

本地已生成 `github-upload` 文件夹，里面就是完整的上传文件。

1. 打开现有仓库：<https://github.com/xiao3421/xiao3421.github.io>。
2. 在 Code 页面选择 **Add file → Upload files**。
3. 打开本地 `E:\Java\personal-portfolio\github-upload`，将**里面的全部文件与文件夹**拖入上传区域。不要把最外层 `github-upload` 文件夹本身上传。上传列表应显示 `index.html`、`posts/...`、`content/posts/...`、`.github/workflows/deploy.yml` 等路径。
4. 确认包括 **`.github` 文件夹**，然后提交到 `main`。不要上传本项目根目录的 `node_modules`、`.backup` 或 `dist`。如果使用压缩包，必须先在本地解压；GitHub 不会自动解压 ZIP。
5. **自动发布只需配置一次：**进入仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。如果仍是 `Deploy from a branch`，根目录的成品页面可以显示，但以后只改 Markdown 不会触发 Pages 的文章构建部署。
6. 打开仓库 **Actions**，查看 **Build articles and deploy Pages**。若首次提交后配置 Pages 尚未就绪，可在该工作流页点击 **Run workflow**，选 `main` 再运行。等待 build 与 deploy 成功。
7. 验证：<https://xiaoxiao3421.xyz/>、<https://xiaoxiao3421.xyz/articles.html>、<https://xiaoxiao3421.xyz/rss.xml>。首次更新若看到旧版，可强制刷新浏览器；DNS 与 HTTPS 证书生效可能需要几分钟到几小时。

本次工作只改本地文件，没有上传或更改 GitHub 设置。自动构建配置已准备好，是否在线生效取决于上述上传和 Pages 设置。

如果原有分支部署已经启用，你也可以只上传 `dist` 里面的静态成品，立即替换页面；这种方式每次发布文章都需要先在本地重新构建并上传。推荐使用上面的完整上传 + GitHub Actions 流程。

## 发布下一篇文章

### 直接在 GitHub 写文章

自动发布设置好以后，进入仓库的 `content/posts`，选择 **Add file → Create new file**。文件名使用小写英文和短横线，例如 `my-first-agent.md`。粘贴下面格式，填写内容并提交到 `main`：

```yaml
---
title: "我的 AI 应用实践"
description: "用一两句话说明这篇文章解决的问题。"
date: "2026-12-12T16:00:00+08:00"
category: "应用与部署"
tags: ["AI", "部署"]
draft: false
---

这里写正文，使用 Markdown 格式。

## 问题与目标

介绍要解决的具体问题。

## 实现与验证

记录环境、步骤与结果。
```

工作流会生成首页最新文章、文章列表、独立文章页、文章目录、RSS 和站点地图，再发布到 Pages。**不用手动写 HTML，也不用改 XML。** GitHub Actions 发布的是 `dist` 构建产物，不会向仓库提交生成的 HTML；分支内旧的成品 HTML 不影响 Actions 发布的新版。

- 分类只支持：`应用与部署`、`计算机视觉`、`模型训练`。
- 日期必须加引号，使用带时区的完整 ISO 格式。将示例日期改为文章的实际发布时间。
- `draft: true` 会从网页与 RSS 排除文章；改成 `false` 才发布。
- 晚于构建时刻的文章不会发布；到时间后需要再次提交或手动运行工作流。当前没有定时发布任务。
- 草稿不进入部署产物，但在公开仓库中的 Markdown 仍然可被看到。
- 文件名就是永久链接的一部分。发布后尽量不要改名，以免读者和 RSS 中的旧链接失效。
- 图片可放在 `assets` 中，正文用 `![图片说明](../assets/文件名.png)` 引用。
- 新增、修改和删除文章都应操作 `content/posts/*.md`，不要直接改生成的 `posts/*.html`。

### 在本地写文章

环境：Node.js 22 或更新版本（当前已用 Node.js 24 验证）。在项目目录打开终端：

```powershell
npm ci
npm run new -- my-first-agent
```

命令会创建 `content/posts/my-first-agent.md`，默认是草稿，已有同名文件不会被覆盖。写好后将 `draft` 改为 `false`。

```powershell
npm run dev
```

打开 <http://127.0.0.1:4173>。保存 Markdown、模板、CSS 或 JavaScript 后会重新构建，刷新浏览器查看；终端按 `Ctrl+C` 停止。

```powershell
npm run package
```

这会先重新构建并执行检查，再刷新 `github-upload` 文件夹。上传其中的内容覆盖 GitHub 即可。如果你也在 GitHub 网页改过源文件，重新全量上传前先把那些修改同步回本地，避免被本地旧稿覆盖。

## 自定义域名

站点已在 `xiaoxiao3421.xyz` 上发布。域名只在两处出现：`site.config.json` 的 `url`，以及构建自动生成的 `CNAME`。改域名时只改配置，再重新构建，别手动改生成的 HTML、`rss.xml` 或 `sitemap.xml`。

- DNS：根域名 `xiaoxiao3421.xyz` 配置指向 GitHub Pages 的 A 记录（`185.199.108.153`、`185.199.109.153`、`185.199.110.153`、`185.199.111.153`），`www` 用 CNAME 指向 `xiao3421.github.io`。
- Pages 设置：仓库 **Settings → Pages → Custom domain** 填 `xiaoxiao3421.xyz`，保存后勾选 **Enforce HTTPS**；证书签发完成前该选项可能不可选。
- `CNAME` 文件由 `scripts/build.mjs` 依据 `url` 生成，随 `dist` 一起发布。用 GitHub Actions 发布时保留这个文件，可以避免自定义域名被恢复成默认的 `*.github.io` 地址。
- 旧的 `xiao3421.github.io` 地址仍能访问同一份内容；对外分享、RSS 和主站聚合请统一使用新域名，避免同一篇文章出现两个地址。

## 接入 Welkin Flare 主站

站点公开后，RSS 地址为：

```text
https://xiaoxiao3421.xyz/rss.xml
```

RSS 2.0 包含每篇文章的标题、永久链接、发布时间、摘要与分类，适用于主站成员文章聚合。这次没有修改 Welkin Flare 的成员配置；需要把上方 RSS 地址交给维护者，加入你的成员订阅源。之后个人站发布文章，主站下次同步就可以读取。

RSS 提供摘要与原文链接，不重复输出全文。每个页面都带 RSS 自动发现标签。站内“订阅更新”页面也可以复制地址。

## 哪些文件负责什么

| 文件或目录 | 用途 |
| --- | --- |
| `content/posts/*.md` | 文章源文件，发布内容在这里修改 |
| `content/post-template.md` | 新文章模板 |
| `templates/home.html` | 首页内容与结构 |
| `templates/article.html` | 文章页结构 |
| `templates/layout.html` | 所有页面的导航、页脚和元信息 |
| `site.config.json` | 标题、作者、网址、仓库与讨论区地址 |
| `style.css`、`site.js` | 样式与浏览器交互 |
| `assets/*.svg` | 原创文章封面；无外部资源依赖 |
| `scripts/build.mjs` | Markdown → 静态站点 + RSS |
| `tests/publishing.test.mjs` | 日期、草稿、RSS、输出链接与部署文件检查 |
| `.github/workflows/deploy.yml` | 提交到 main 后自动构建并部署 |
| `index.html`、`articles.html`、`posts/*.html`、`rss.xml` | 自动生成的成品，可直接预览和静态托管 |
| `dist/` | 仅包含对外发布的静态文件 |
| `github-upload/` | 同时包含源码、成品和工作流的上传目录 |
| `.backup/before-ai-redesign-2026-12-12/` | 改版前文件备份 |

`index.html` 现在是构建生成的文件。要改首页，请修改 `templates/home.html`，然后运行 `npm run build`。直接编辑生成文件，下次构建会覆盖。

## 检查与其他设置

- `npm run check`：重新构建并运行自动化测试。
- `npm run preview`：预览最近一次构建的 `dist`，不会自动重新构建。
- `npm run build`：更新根目录成品和 `dist`。
- `npm run package`：检查通过后更新上传目录。
- 修改站点域名时，更新 `site.config.json` 的 `url`（当前按域名根目录部署），再重新构建；`CNAME`、canonical、Open Graph、RSS 与站点地图会一起更新。
- “参与讨论”指向当前仓库的 Discussions；仓库需要已开启 Discussions。此站未嵌入 giscus，也没有需要公开的邮箱。
- 浅色主题、分类搜索、动效控制、图片上传在浏览器内运行。设置了减少动态效果的设备默认暂停首页动画。
- 自动化测试检查内容处理和发布产物，不代表文章中的模型部署、训练或 Python 示例已经在你的硬件上执行。

发布流程参考：[GitHub Pages 自定义工作流文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。
