# 系统论文图鉴 · Systems Figures

[**在线图集**](https://chenyuheee.github.io/systems-figures/) · [论文目录](https://chenyuheee.github.io/systems-figures/#/papers) · [选图指南](https://chenyuheee.github.io/systems-figures/#/guide) · [性能图练习](https://chenyuheee.github.io/systems-figures/#/plots) · [架构图模板](https://chenyuheee.github.io/systems-figures/#/lessons) · [图表对读](https://chenyuheee.github.io/systems-figures/#/pairs) · [推荐论文](https://github.com/ChenyuHeee/systems-figures/issues/new?template=suggest.yml)

> 本站论文图片仅供学习，版权归原作者所有。如有侵权，请[联系删除](https://github.com/ChenyuHeee/systems-figures/issues/new?template=copyright.yml)。

[![原创练习中的并排对照、尾延迟分布和消融瀑布图](docs/assets/cover.png)](https://chenyuheee.github.io/systems-figures/)

写系统论文时，怎样让读者看清改动发生在哪里、实验在比较什么？这份图集把设计图、性能分析、工作负载和示例放在一起。每张图有中文标题、画法笔记、作者、会议和原文页，适合写博客、准备组会或给自己的论文找表达方式。

## 从一个画图问题开始

选图指南按[图表形式](https://chenyuheee.github.io/systems-figures/#/guide)、[分析问题](https://chenyuheee.github.io/systems-figures/#/guide/aims)和[结构画法](https://chenyuheee.github.io/systems-figures/#/guide/tags)组织。先挑一个想回答的问题，读一张例图，再打开同类图比较做法。单图页的“选图指南”会列出相关问题和练习，也能将当前图与指南例图并排对读。

| 想解决的问题 | 可以先看的例子 | 动手检查 |
| --- | --- | --- |
| 新系统绕过了哪一层？ | [三代云本地存储的卸载边界](https://chenyuheee.github.io/systems-figures/#/figure/fast26-localstorage/2) | 固定顶部入口和底部设备，只移动职责有变化的模块。 |
| 控制消息和大块数据怎么区分？ | [GFS × AITurbo](https://chenyuheee.github.io/systems-figures/#/compare/sosp03-gfs/1,fast26-aiturbo/8) | 切到灰度、单栏，沿一次请求找到数据的起点和终点。 |
| 多级缓存该按组件还是按数据组织？ | [vLLM × SolidAttention](https://chenyuheee.github.io/systems-figures/#/compare/sosp23-vllm/4,fast26-solidattention/3) | 分别以调度器和一个 KV 块为中心画草图。 |
| 并行的收益出现在哪段时间？ | [时序泳道练习](https://chenyuheee.github.io/systems-figures/#/lessons/time) | 画两行共享时间轴，用方框标出重叠区。 |
| 怎么看出尾延迟差距？ | [CDF 高分位放大](https://chenyuheee.github.io/systems-figures/#/figure/fast26-hats/9) · [更多分布图](https://chenyuheee.github.io/systems-figures/#/?form=CDF) | 固定一个百分位，查横轴上的延迟差，核对是否为对数轴。 |
| 一根柱子怎样讲清多个阶段的代价？ | [延迟分解与传输分布](https://chenyuheee.github.io/systems-figures/#/figure/osdi24-distserve/10) | 分清总耗时与相对占比，把挤成窄条的关键项单独展开。 |
| 如何把预测误差画清楚？ | [PipeDream 的预测与实测](https://chenyuheee.github.io/systems-figures/#/figure/sosp19-pipedream/15) | 用相同量程加等值线，让偏差的方向与距离可见。 |
| 多个时段的工作负载怎样展示？ | [全天轨迹与局部放大](https://chenyuheee.github.io/systems-figures/#/figure/atc25-kvcache/11) | 保持行序与色阶一致，明确放大区间。 |
| 逐项去掉机制和逐项加入，怎样报告消融？ | [DVLA 与 Spice](https://chenyuheee.github.io/systems-figures/#/compare/osdi26-dvla/11,osdi26-spice/11) | 先找起始基线，再检查每一步的差值和顺序。 |
| 如何把调度机制关联到性能和功耗？ | [Kareus 的时间线与散点](https://chenyuheee.github.io/systems-figures/#/pairs?topic=机制与实测) | 用相同字母标记候选，在两幅图里追踪同一个方案。 |
| 怎么区分样本波动和估计误差？ | [CCEval 的两组小提琴图](https://chenyuheee.github.io/systems-figures/#/pairs?topic=样本与估计) | 检查短线表示标准差还是置信区间，回到原文核实重复次数。 |
| 多条曲线的终点怎样标才清楚？ | [ZipLLM 的八条线](https://chenyuheee.github.io/systems-figures/#/figure/nsdi26-zipllm/8) | 用同色数值直接标出末端，灰度下再核对线型。 |

[按分析问题选择两张图对读](https://chenyuheee.github.io/systems-figures/#/pairs?scope=analysis) · [按结构画法比较](https://chenyuheee.github.io/systems-figures/#/pairs?scope=design)

## 用自己的数据画一遍

**[十组性能图练习](https://chenyuheee.github.io/systems-figures/#/plots) · [下载 Python、CSV、SVG、PDF 合集](https://chenyuheee.github.io/systems-figures/templates/plots/Performance-Figures.zip)**

每组先用同一份虚构数据切换两种画法，回答一道读图题，再回到两张论文原图上找参照线、分母或实验条件。解压后可直接替换 CSV，使用 Matplotlib 导出 85 mm 单栏矢量图。每个脚本都能独立运行。

| 读图目标 | 练习 |
| --- | --- |
| 判断服务是否达标 | [尾延迟](https://chenyuheee.github.io/systems-figures/#/plots/tail) · [延迟预算](https://chenyuheee.github.io/systems-figures/#/plots/slo) · [故障恢复](https://chenyuheee.github.io/systems-figures/#/plots/recovery) |
| 解释开销和增益 | [阶段开销](https://chenyuheee.github.io/systems-figures/#/plots/breakdown) · [顺序消融](https://chenyuheee.github.io/systems-figures/#/plots/ablation) · [扩展效率](https://chenyuheee.github.io/systems-figures/#/plots/scale) |
| 衡量不确定性 | [重复实验](https://chenyuheee.github.io/systems-figures/#/plots/repeats) · [预测误差](https://chenyuheee.github.io/systems-figures/#/plots/residual) |
| 选择运行配置 | [参数热图](https://chenyuheee.github.io/systems-figures/#/plots/heatmap) · [性能权衡](https://chenyuheee.github.io/systems-figures/#/plots/tradeoff) |

**[下载十页可编辑 draw.io 模板](https://chenyuheee.github.io/systems-figures/templates/System-Figures.drawio)**。每节练习还提供 [SVG、TikZ 源文件和矢量 PDF](docs/templates/)。练习图用虚构的缓存系统演示画法，示意数值不代表测量结果。

## 收录范围

**13 卷 · 404 篇论文 · 6023 张图**，其中架构图 1044 张、性能与分析图 3744 张、辅助图 899 张、示例与实物 336 张。后续不定期更新，按[最近收录](https://chenyuheee.github.io/systems-figures/#/papers?sort=recent)查找新论文。

### 2026 年整届论文

| 会议 | 论文 | 全部图 | 架构 | 性能与分析 | 辅助 | 示例与实物 | 出处 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| [FAST ’26](https://chenyuheee.github.io/systems-figures/#/?venue=FAST&year=2026) | 44 | 687 | 117 | 441 | 119 | 10 | [会议目录](https://www.usenix.org/conference/fast26/technical-sessions) |
| [OSDI ’26](https://chenyuheee.github.io/systems-figures/#/?venue=OSDI&year=2026) | 136 | 1892 | 367 | 1155 | 252 | 118 | [会议目录](https://www.usenix.org/conference/osdi26/technical-sessions) |
| [SOSP ’26](https://chenyuheee.github.io/systems-figures/#/?venue=SOSP&year=2026) | 62 | 792 | 139 | 451 | 124 | 78 | [会议目录](https://dl.acm.org/doi/proceedings/10.1145/3830418) |
| [NSDI ’26](https://chenyuheee.github.io/systems-figures/#/?venue=NSDI&year=2026) | 150 | 2480 | 402 | 1587 | 366 | 125 | [会议目录](https://www.usenix.org/conference/nsdi26/technical-sessions) |
| 合计 | 392 | 5851 | 1025 | 3634 | 861 | 331 | |

按论文中的 **Figure 编号** 统计。同一图号的多幅子图保留在一起。附录图、标作 Figure 的伪代码、照片和表格式示例都收录。单独以 Table、Algorithm、Listing 编号的条目不计入。以上统计包含 2 张无编号图，卡片标明正文位置。
支持按原附录图号检索，例如 [Lemonshark 图 A-7](https://chenyuheee.github.io/systems-figures/#/figure/nsdi26-lemonshark/19)、[Bifrost 图 C3](https://chenyuheee.github.io/systems-figures/#/figure/nsdi26-bifrost/26)。
SOSP ’26 中一篇论文的出版版从第 12 图跳到第 16 图，图鉴保留原编号，按实际出现的图计数。

### 其他届次的选读论文

- SOSP · 40 张　[GFS](https://chenyuheee.github.io/systems-figures/#/paper/sosp03-gfs)、[PipeDream](https://chenyuheee.github.io/systems-figures/#/paper/sosp19-pipedream)、[vLLM](https://chenyuheee.github.io/systems-figures/#/paper/sosp23-vllm)
- OSDI · 44 张　[Ray](https://chenyuheee.github.io/systems-figures/#/paper/osdi18-ray)、[DistServe](https://chenyuheee.github.io/systems-figures/#/paper/osdi24-distserve)、[Llumnix](https://chenyuheee.github.io/systems-figures/#/paper/osdi24-llumnix)
- NSDI · 36 张　[NetChain](https://chenyuheee.github.io/systems-figures/#/paper/nsdi18-netchain)、[SwitchML](https://chenyuheee.github.io/systems-figures/#/paper/nsdi21-switchml)、[MegaScale](https://chenyuheee.github.io/systems-figures/#/paper/nsdi24-megascale)
- USENIX ATC · 52 张　[HyCache](https://chenyuheee.github.io/systems-figures/#/paper/atc25-hycache)、[KVCache Cache](https://chenyuheee.github.io/systems-figures/#/paper/atc25-kvcache)、[ShieldReduce](https://chenyuheee.github.io/systems-figures/#/paper/atc25-shieldreduce)

这 12 篇论文也按所链接版本补齐编号图。每张图按主要用途选一类，可以同时标注多种结构画法、图表形式和分析主题。中文标题与解读由本站整理，版本、勘误和范围详见[收录说明](https://chenyuheee.github.io/systems-figures/#/about)。

## 浏览与引用

- 在图集或论文目录中选择“导出 CSV”，可以按当前排序保存所有筛选结果，跨页也会保留。图片索引包含图号、画法笔记、分类、原文页和引用。论文目录包含分类数量和推荐图。两种导出都不含个人笔记。
- 按 `/` 搜索，例如 `MlsDisk 图5`、`KV Cache`。还可以按[性能分析](https://chenyuheee.github.io/systems-figures/#/?scope=analysis)、图表形式和分析主题筛选。例如选“CDF/CCDF”和“尾延迟”，再选某个会议。条件和页码会保留在地址栏。
- 点图片读图，按 `←`、`→` 切换，`+`、`-` 缩放，`0` 适应窗口，`Esc` 返回。卡片右上角可以选 2 至 5 张图一起看。
- “单栏”按 CSS 约 85 mm 限制图宽，“灰度”检查颜色之外的区分线索。排版时请以最终论文 PDF 为准。
- 单图、论文、筛选结果、对读组合和练习都可以直接分享链接。原图页链接会尝试跳到单篇 PDF 对应页。勘误替换图优先指向勘误页，原页一并标明。浏览器不支持自动跳页时，请按标注的 PDF 页定位。
- 收藏与个人笔记只保存在当前浏览器，可从收藏页导出 Markdown。**请在清理浏览器数据前导出**。网页只提供压缩预览，已有首批 246 张图配套离线图集的读者可从页脚临时载入 HTML、ZIP 或原文件名 PNG，仅在当前标签页内读取。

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
