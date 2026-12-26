#!/usr/bin/env python3
"""Rebuild the offline collection of original Matplotlib exercises."""

from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json

DOCS = Path(__file__).resolve().parent.parent / "docs"
URL = "https://chenyuheee.github.io/systems-figures/"


def instructions(items):
    first = items[0]["slug"]
    intro = f"""# 系统论文图鉴 · 性能图练习

{len(items)} 组练习，每组用同一份虚构数据画两种图。这里的数字只用于练习，不对应任何论文的实验结果。论文图片请在[在线图鉴]({URL}#/plots)中对照阅读，原图版权归原作者所有。

## 如何运行

使用 Python 3.10 或更新版本。在解压目录中运行以下命令。以 `{first}` 为例，第一条命令只需在当前 Python 环境执行一次。

```sh
python3 -m pip install "matplotlib>=3.8" numpy
python3 {first}/{first}.py --input {first}/{first}.csv --output plots
```

每个目录都有一个独立脚本、一份 CSV 和两份分别导出为 SVG 与 PDF 的矢量图。省略 `--input` 使用内置数据。保留 CSV 列名和单位可以替换数据，其他实验设置请同时检查脚本里的阈值、标签和图例。默认宽 85 mm，用 `--width-mm` 指定其他栏宽。提交前请在最终 PDF 上检查轴标签与图例。
"""
    for g in items:
        slug = g["slug"]
        views = " 和 ".join(
            f'[{v["name"]}]({slug}/{slug}-{v["key"]}.svg)' for v in g["views"]
        )
        intro += f"""
## {g["id"]:02d}　{g["label"]}

[{g["title"]}]({URL}#/plots/{slug})　{views}

{g["lead"]}

- {g["views"][0]["name"]}　{g["views"][0]["note"]}
- {g["views"][1]["name"]}　{g["views"][1]["note"]}

试读　{g["ask"]}

<details><summary>查看答案</summary>

{g["answer"]}

</details>

动笔　{g["do"]}

自检　{g["watch"]}

回到论文　[例图一]({URL}#/figure/{g["a"]}) 和 [例图二]({URL}#/figure/{g["b"]})
"""
    return intro


def collection(items, base):
    files = {"README.md": instructions(items).encode("utf-8")}
    for g in items:
        slug = g["slug"]
        names = [slug + ".py", slug + ".csv"]
        for v in g["views"]:
            names.extend(slug + "-" + v["key"] + ext for ext in (".svg", ".pdf"))
        for name in names:
            files[slug + "/" + name] = (base / slug / name).read_bytes()
    return files


def bundle(items, base):
    files = collection(items, base)
    path = base / "Performance-Figures.zip"
    with ZipFile(path, "w") as zf:
        for name, contents in files.items():
            member = ZipInfo(name)
            member.compress_type = ZIP_DEFLATED
            member.external_attr = 0o100644 << 16
            zf.writestr(member, contents)
    print(f"{path.name} · {len(items)} 组练习，{len(files)} 个文件")


if __name__ == "__main__":
    catalog = json.loads((DOCS / "data/catalog.json").read_text(encoding="utf-8"))
    bundle(catalog["plots"], DOCS / "templates" / "plots")
