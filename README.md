# 系统论文架构图鉴 · Systems Figures

[**在线图集**](https://chenyuheee.github.io/systems-figures/) · [论文目录](https://chenyuheee.github.io/systems-figures/#/papers) · [画法与模板](https://chenyuheee.github.io/systems-figures/#/lessons) · [跨会对读](https://chenyuheee.github.io/systems-figures/#/pairs) · [推荐论文](https://github.com/ChenyuHeee/systems-figures/issues/new?template=suggest.yml)

> 本站论文图片仅供学习，版权归原作者所有。如有侵权，请[联系删除](https://github.com/ChenyuHeee/systems-figures/issues/new?template=copyright.yml)。

[![三种原创练习示意图，分别展示并排对照、分层与旁路、时序泳道](docs/assets/cover.png)](https://chenyuheee.github.io/systems-figures/)

写系统论文时，怎样让读者一眼看到改动发生在哪里？这份图集从真实论文里选例子，逐图记录布局、连线和标注的作用。每个条目都给出论文题目、作者、会议、原图位置和中文画法笔记。

## 从一个画图问题开始

| 想解决的问题 | 可以先看的例子 | 动手检查 |
| --- | --- | --- |
| 新系统绕过了哪一层？ | [三代云本地存储的卸载边界](https://chenyuheee.github.io/systems-figures/#/figure/fast26-localstorage/2) | 固定顶部入口和底部设备，只移动职责有变化的模块。 |
| 控制消息和大块数据怎么区分？ | [GFS × AITurbo](https://chenyuheee.github.io/systems-figures/#/compare/sosp03-gfs/1,fast26-aiturbo/8) | 切到灰度、单栏，沿一次请求找到数据的起点和终点。 |
| 多级缓存该按组件还是按数据组织？ | [vLLM × SolidAttention](https://chenyuheee.github.io/systems-figures/#/compare/sosp23-vllm/4,fast26-solidattention/3) | 分别以调度器和一个 KV 块为中心画草图。 |
| 并行的收益出现在哪段时间？ | [时序泳道练习](https://chenyuheee.github.io/systems-figures/#/lessons/time) | 画两行共享时间轴，用方框标出重叠区。 |

**[下载十页可编辑 draw.io 模板](https://chenyuheee.github.io/systems-figures/templates/System-Figures.drawio)**。每节练习还提供 [SVG、TikZ 源文件和矢量 PDF](docs/templates/)。练习图用虚构的缓存系统演示画法，示意数值不代表测量结果。

## 收录范围

首批整理了 **5 个会议、56 篇论文、246 张图**，包含 127 张架构图与 119 张辅助图。后续不定期补充，按[最近收录](https://chenyuheee.github.io/systems-figures/#/papers?sort=recent)查看更新。

| 会议 | 首批收录 | 范围 |
| --- | ---: | --- |
| [FAST ’26](https://chenyuheee.github.io/systems-figures/#/?venue=FAST) | 44 篇 · 234 张 | 核对整卷 686 个编号图，另补 HARE §2.3 的无编号示意。收录 117 张架构图、117 张辅助图。 |
| [SOSP](https://chenyuheee.github.io/systems-figures/#/pairs/SOSP) | 3 篇 · 3 张 | GFS、PipeDream、vLLM |
| [OSDI](https://chenyuheee.github.io/systems-figures/#/pairs/OSDI) | 3 篇 · 3 张 | Ray、DistServe、Llumnix |
| [NSDI](https://chenyuheee.github.io/systems-figures/#/pairs/NSDI) | 3 篇 · 3 张 | NetChain、SwitchML、MegaScale |
| [USENIX ATC](https://chenyuheee.github.io/systems-figures/#/pairs/ATC) | 3 篇 · 3 张 | HyCache、KVCache Cache、ShieldReduce |

一个图号下的多幅子图合计为一个条目。架构图包括系统总图、子系统与接口、背景与对照。辅助图包括路径与流程、布局与映射、时序与状态。另有 12 种可多选的画法标签。中文标题与解读由本站整理。[收录与版本说明](https://chenyuheee.github.io/systems-figures/#/about)列出了勘误和作者版本的处理方式。

## 浏览与引用

- 按 `/` 搜索，例如 `MlsDisk 图5`、`KV Cache`。会议、年份、主题、图类和画法筛选会保留在地址栏。
- 点图片读图，按 `←`、`→` 切换，`+`、`-` 缩放，`0` 适应窗口，`Esc` 返回。卡片右上角可以选 2 至 5 张图一起看。
- “单栏”按 CSS 约 85 mm 限制图宽，“灰度”检查颜色之外的区分线索。排版时请以最终论文 PDF 为准。
- 单图、论文、筛选结果、对读组合和练习都可以直接分享链接。原图页链接会尝试跳到单篇 PDF 对应页。浏览器不支持自动跳页时，请按标注的 PDF 页定位。
- 收藏与个人笔记只保存在当前浏览器，可从收藏页导出 Markdown。**请在清理浏览器数据前导出**。网页只提供压缩预览，已有配套离线图集的读者可从页脚临时载入 HTML、ZIP 或原文件名 PNG，仅在当前标签页内读取。

## 维护与发布

纯静态网页，运行时不需要 Node.js、数据库或第三方图床。GitHub Pages 使用 `main` 分支的 `/docs` 目录。本地在仓库根目录运行以下命令，打开 [本地预览](http://127.0.0.1:8000/)。

```sh
python3 tools/check.py
python3 -m http.server --bind 127.0.0.1 --directory docs 8000
```

新增论文时准备一份 [JSON](examples/paper.json) 和图片，再运行 `tools/add_paper.py`。工具生成两档 WebP、注册分卷和检查图号，推送到 `main` 后由 GitHub Pages 发布。补图、试运行与修改笔记的具体步骤见 [维护手册](CONTRIBUTING.md)。

## 版权与联系

本站论文图片仅供学习，版权归原作者所有。如有侵权，请[联系删除](https://github.com/ChenyuHeee/systems-figures/issues/new?template=copyright.yml)。请提供条目链接或论文名及图号。GitHub Issue 为公开页面，无需提交私人联系方式或证件。

本声明不授予第三方图片的转载许可。引用请回到原论文，另行转载、修改或用于出版前请核对相应权利与许可条件。可参阅 [USENIX 出版说明](https://www.usenix.org/production-faq)。
