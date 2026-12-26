# 图集维护手册

[返回首页](README.md) · [推荐论文或纠错](https://github.com/ChenyuHeee/systems-figures/issues/new?template=suggest.yml) · [联系删除](https://github.com/ChenyuHeee/systems-figures/issues/new?template=copyright.yml)

只想推荐论文时，提交论文链接、图号和一句推荐理由即可。维护者按下面的流程更新数据。公开前请核实来源、署名与展示权限。不要提交完整论文集、带个人批注的截图或未公开材料。

## 第一次准备

在仓库根目录使用 Python 3.10 或更高版本。网页本身不需要构建，只有处理和深度检查图片时需要 Pillow。

```sh
git pull --ff-only
python3 -m venv .venv
.venv/bin/python -m pip install -r tools/requirements.txt
mkdir -p inbox
```

`inbox/` 不会提交到 Git，适合放源图和输入 JSON。`examples/` 中的论文和链接均为虚构示范，请替换全部示范信息。若只想改已有条目的文字，直接跳到“修订已有内容”。

## 新增一篇论文

1. 把 [examples/paper.json](examples/paper.json) 复制为 `inbox/paper.json`，按原文填写。下载或截取已确认可展示的图，保留完整图例、子图编号和必要标注。用清晰的 PNG、JPG 或 WebP 存到同一目录。
2. 在每张图的 `image` 字段写相对文件名，例如 `fig-3.png`。可在 `figures` 中放多张。准备好后试运行。

```sh
.venv/bin/python tools/add_paper.py inbox/paper.json --dry-run
.venv/bin/python tools/add_paper.py inbox/paper.json
.venv/bin/python tools/check.py --decode
```

工具将预览图写入 `docs/img/<卷名>-<key>/`。缩略图不超过 580 × 390，阅读预览不超过 1520 × 2000，保持比例，不放大小图。源文件名和源图不会写入站点。新会议或年份会自动登记在 `docs/data/catalog.json`。`added` 与 `updated` 使用本机日期。

### 给已有论文补图

按 [examples/append.json](examples/append.json) 准备 `inbox/append.json`。只保留原会议、年份、论文 key 和新增的图。重复图号会报错，不会覆盖已有图。

```sh
.venv/bin/python tools/add_paper.py inbox/append.json --append --dry-run
.venv/bin/python tools/add_paper.py inbox/append.json --append
```

### 字段约定

| 字段 | 写法 |
| --- | --- |
| `venue` / `year` | 会议简称和四位整数年份。USENIX ATC 写作 `ATC`。`FAST` 和 `2026` 组成 `fast26`。 |
| `key` / `name` | 稳定的小写短名和展示名，例如 `solidattention` 与 `SolidAttention`。key 只用小写英文字母、数字和短横线。 |
| `title` / `author` / `topic` | 论文正式标题、作者与中文主题。可用首位作者加 et al.，已有主题可在网站筛选栏查询。 |
| `url` / `pdf` | 公开的论文主页和单篇 PDF，使用 HTTPS。PDF 不加页码片段。可选 `doi` 只写编号。 |
| `keywords` / `info` / `infoUrl` | 可选的检索词、版本说明及相应来源链接。 |
| `pick` / `count` | 推荐先看的图号，省略时选第一张。可选 count 只在核对全篇时填写，指原文编号图总数。 |
| `figures[].n` / `page` | 原图号、从 1 开始的**单篇 PDF 文件页序**。封面也算一页。无编号图以 0 表示，另填 `label`。可选 `printPage` 是论文印刷页码。 |
| `figures[].title` / `note` | 中文短标题与一条具体画法观察。说明元素的位置、连线含义，以及它如何帮助读者判断。 |
| `figures[].type` / `tags` | 选一个主图类。A、S、B、F、D、T 至少选一种结构画法。 |
| `figures[].forms` / `aims` | P、C、E、I 配一组图表形式与分析主题。混合图也可同时配结构画法与这两组标签。具体值见 [catalog.json](docs/data/catalog.json)。 |
| `authors` / `license` | 可选的完整作者姓名数组和原论文许可链接，均来自公开版本。 |
| `complete` | 核对完原文所有编号图后设为 `true`，同时填写 `count`。程序将核对条目数，无编号图另计。 |
| `figures[].label` | 附录用字母或跨页合并的图号可自定显示名，例如 `Fig. A1`。此时 `n` 只作永久键。跳号保留原编号，实际编号图数按条目计算。 |
| `figures[].source` / `sourcePage` | 勘误替换插图时可指向勘误 PDF 与对应页。保留原来的 `page` 与 `printPage` 供核对。 |

| 图类 | 代码 | 主要问题 |
| --- | --- | --- |
| 系统总图 | A | 主要组件怎样协同？ |
| 子系统与接口 | S | 模块内部怎样组织，在哪里接入系统？ |
| 背景与对照 | B | 旧方案如何工作，哪部分发生了变化？ |
| 路径与流程 | F | 一次请求如何完成？ |
| 布局与映射 | D | 同一个对象在不同介质如何表示？ |
| 时序与状态 | T | 何时并行、等待或切换状态？ |
| 性能与分析 | P | 图中用什么指标、基线和视觉编码支持结论？ |
| 代码与日志 | C | 如何标出关键行、接口或事件？ |
| 公式与示例 | E | 实例怎样对应变量、表格或规则？ |
| 照片与界面 | I | 实验环境、实物与操作位置怎样标注？ |

一组子图共用同一主图号时整组保留。附录和以 Figure 编号的示例也收录。每张图的中文笔记应具体到图中的颜色、位置、刻度或读数动作。区分“用什么画”和“想测什么”，例如两条延迟分布曲线可以写成以下条目。

```json
{
  "n": 7,
  "page": 9,
  "title": "读请求的尾延迟对照",
  "type": "P",
  "forms": ["CDF/CCDF"],
  "aims": ["尾延迟", "延迟与耗时", "分布与变异"],
  "note": "左图保留全部分布，右图放大第 99 百分位以上。沿同一水平线找到两条曲线的交点，再投到毫秒轴读差值。",
  "image": "fig-7.png"
}
```

按整届核对完论文后，可在 `catalog.json` 的 `sources` 中增加卷名与会议目录的对应关系。再次核对标题、重复图号、页码偏移、子图完整性、勘误和轴标签。同步更新 README 收录统计。

可用画法为分层堆叠、分区边界、并排对照、步骤编号、路径区分、拓扑与副本、局部放大、流水线、网格与条带、时序泳道、反馈与状态、图文对照。需要增加画法时先编辑 `catalog.json` 的 `tags` 列表。

## 修订已有内容

- 修改标题、链接、页码或笔记时直接编辑 `docs/data/<卷名>.json`。尽量保持 `key` 和 `n` 稳定，博客链接和浏览器收藏都依赖它们。修订时同步更新 `catalog.json` 的 `updated`。
- 置顶图按 `featured` 顺序显示。新增一组图表对读时在 `pairs` 里填写 `a`、`b` 和 `question`。图的标识写作 `fast26-solidattention/3`，两张图涉及的会议都会出现在筛选项中。用 `label` 写一个简短的学习问题，例如「样本顺序」。包含性能图的组合归入性能分析，也可用 `scope` 指定 `analysis` 或 `design`。`guides` 对应原创练习与模板。
- `docs/data/local.json` 仅用于旧版素材包的文件名和离线编号映射。新条目无需填写。网页正常浏览不加载它。
- 选图指南使用 `catalog.json` 中的 `fieldnotes`，按 `forms`、`aims`、`tags` 分组。同一组内的 `key` 与标签一一对应，`ref` 填带有该标签的图标识，`question` 和 `tip` 写问题与建议。可选的 `exercise` 填相关练习的 `slug`。练习的 `plots[].related` 可以填写对读标题列表，对应唯一的 `pairs[].label`。更换例图或对读时也要检查这些链接。
- 收到权利反馈后，核对页面链接与图号。撤下时同时移除相关条目、两种 WebP、推荐和本机映射引用。若影响练习或对读，替换相应案例、说明与链接。若整篇撤下，还需移除论文记录，检查是否留有空分卷。检查网站、仓库和历史副本的处理需求，必要时按 GitHub 的支持渠道处理。不要在公开讨论区要求对方提供私人证件。

## 更新绘图练习

架构练习使用 `guides` 和 `docs/templates/` 下的示意图。性能练习使用 `plots`，每组关联两幅论文图，另含一个独立 Matplotlib 脚本、一份虚构数据 CSV 和两套 SVG、PDF。修改后请在 `docs/templates/plots/<slug>/` 内运行脚本，检查示例、答案、字号、单位及图例，再回到项目根目录执行 `python3 tools/pack_plots.py`。压缩包会附上练习说明，并仅打包清单中的原创示例。

## 检查并发布

```sh
.venv/bin/python tools/check.py --decode
python3 -m http.server --bind 127.0.0.1 --directory docs 8000
```

打开 [本地预览](http://127.0.0.1:8000/)，按“最近收录”查看新条目，点击“查看原图页”核对图号、PDF 页序和版本，再试一次手机宽度及灰度。脚本会检查链接格式与本地文件、图号、引用、模板和图像尺寸。它不会联网判断外部论文是否可用，也无法代替读图和核对权限。

按 `Ctrl+C` 结束预览，确认只提交预期改动。

```sh
git status --short
git add docs/data docs/img
git diff --cached --stat
git diff --cached --check
git commit -m "补充论文与读图笔记"
git push origin main
```

本项目使用 [GitHub Pages 分支发布](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)，来源为 `main` 的 `/docs`。不需要额外构建步骤。推送后在仓库 Actions 中确认 Pages 部署完成，再从公开页面复查新增条目的直链。若部署到自己的 fork，请同步替换仓库地址、页面元信息和反馈链接。
