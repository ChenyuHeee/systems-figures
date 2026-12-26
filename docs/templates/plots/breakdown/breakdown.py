#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 绝对时间与相对构成

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 breakdown.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 breakdown.py --input my.csv --output plots
每行三个互不重叠的阶段，单位统一为毫秒。并行重叠的阶段不能直接相加。
依赖 Python 3.10+、NumPy 和 Matplotlib 3.8+。
"""

import argparse
import csv
import io
from pathlib import Path

import matplotlib as mpl

mpl.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import PercentFormatter

NAME = "breakdown"
VIEWS = ('absolute', 'share')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """version,queue_ms,io_ms,compute_ms
Base,12,18,10
Cache,8,8,8
Batch,4,5,7
Both,3,3,6"""

INK = "#183341"
TEAL = "#006E66"
ORANGE = "#BD4B16"
LIGHT = "#C0DDD5"
MUTED = "#617780"
GRID = "#DDE5E5"
STYLE = {
    "font.family": "sans-serif",
    "font.sans-serif": ["DejaVu Sans", "Arial", "Helvetica"],
    "font.size": 8.0,
    "text.color": INK,
    "axes.labelcolor": INK,
    "axes.edgecolor": MUTED,
    "axes.linewidth": 0.6,
    "axes.spines.right": False,
    "axes.spines.top": False,
    "axes.axisbelow": True,
    "legend.fontsize": 7.2,
    "legend.frameon": False,
    "legend.handletextpad": 0.4,
    "legend.columnspacing": 1.3,
    "xtick.color": INK,
    "ytick.color": INK,
    "xtick.labelsize": 7.3,
    "ytick.labelsize": 7.3,
    "xtick.major.width": 0.6,
    "ytick.major.width": 0.6,
    "xtick.major.size": 2.5,
    "ytick.major.size": 2.5,
    "grid.color": GRID,
    "grid.linewidth": 0.45,
    "lines.linewidth": 1.4,
    "lines.markersize": 4.1,
    "hatch.linewidth": 0.6,
    "pdf.fonttype": 42,
    "svg.fonttype": "none",
    "svg.hashsalt": "systems-figures",
    "text.parse_math": False,
}


def column(rows, key):
    values = np.array([float(r[key]) for r in rows])
    if not np.isfinite(values).all():
        raise ValueError(f"{key} 列中有非有限值")
    return values


def canvas(width, height=56, grid="y"):
    fig, ax = plt.subplots(figsize=(width / 25.4, height / 25.4), layout="constrained")
    fig.get_layout_engine().set(w_pad=0.055, h_pad=0.055)
    if grid:
        ax.grid(axis=grid)
    return fig, ax


def legend(ax, count=2, **kwargs):
    ax.legend(loc="lower center", bbox_to_anchor=(0.5, 1.005), ncols=count,
              borderaxespad=0, **kwargs)


def draw(rows, alt, width):
    fig, ax = canvas(width)
    labels = [r["version"] for r in rows]
    x = np.arange(len(rows))
    phases = [
        ("queue_ms", "Queue", TEAL, ""),
        ("io_ms", "I/O", LIGHT, "////"),
        ("compute_ms", "Compute", ORANGE, ".."),
    ]
    values = np.array([column(rows, key) for key, *_ in phases])
    total = values.sum(axis=0)
    if np.any(values < 0) or np.any(total <= 0):
        raise ValueError("各段时间应非负，且每组总时间应大于零")
    heights = values / total if alt else values
    bottom = np.zeros(len(labels))
    for (_, name, color, hatch), y in zip(phases, heights):
        ax.bar(x, y, width=0.63, bottom=bottom, color=color, label=name,
               edgecolor="white", lw=0.55, hatch=hatch)
        bottom += y
    for i, h in enumerate(bottom):
        text = f"{total[i]:g} ms" if alt else f"{total[i]:g}"
        ax.annotate(text, (x[i], h), (0, 3), textcoords="offset points",
                    ha="center", va="bottom", fontsize=7)
    if alt:
        ax.yaxis.set_major_formatter(PercentFormatter(1))
        ax.set_yticks(np.linspace(0, 1, 5))
    ax.set_ylim(0, max(bottom) * 1.17)
    ax.set_ylabel("Share of time" if alt else "End-to-end time (ms)")
    ax.set_xticks(x, labels)
    legend(ax, 3, handlelength=1.1)
    return fig


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, help="带表头的 CSV，默认使用内嵌数据")
    parser.add_argument("--output", type=Path, default=Path("."), help="导出目录")
    parser.add_argument("--width-mm", type=float, default=85, help="图宽，默认 85 mm")
    args = parser.parse_args()
    if not np.isfinite(args.width_mm) or args.width_mm <= 0:
        parser.error("图宽必须为正数")
    raw = args.input.read_text(encoding="utf-8-sig") if args.input else EXAMPLE
    rows = list(csv.DictReader(io.StringIO(raw.strip())))
    if not rows:
        parser.error("CSV 需要表头及至少一行完整的观测")
    args.output.mkdir(parents=True, exist_ok=True)
    with mpl.rc_context(STYLE):
        for index, view in enumerate(VIEWS):
            fig = draw(rows, index == 1, args.width_mm)
            for fmt in ("svg", "pdf"):
                path = args.output / f"{NAME}-{view}.{fmt}"
                meta = {"Date": None} if fmt == "svg" else {"CreationDate": None}
                fig.savefig(path, format=fmt, metadata=meta)
                if fmt == "svg":
                    lines = path.read_text(encoding="utf-8").splitlines()
                    cleaned = "\n".join(line.rstrip() for line in lines) + "\n"
                    path.write_text(cleaned, encoding="utf-8")
                print(path)
            plt.close(fig)


if __name__ == "__main__":
    main()
