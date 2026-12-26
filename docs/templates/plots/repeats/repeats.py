#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 重复测量与不确定性

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 repeats.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 repeats.py --input my.csv --output plots
每行是一轮独立运行。右图的误差线为跨运行的样本标准差，分母用 n − 1。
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

NAME = "repeats"
VIEWS = ('samples', 'summary')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """config,runtime_ms
A,13.5
A,14.6
A,13.9
A,14.3
A,14.7
A,13.2
A,14.5
A,13.3
B,10.2
B,15.8
B,11.0
B,11.8
B,16.6
B,10.0
B,12.8
B,13.4
C,11.1
C,11.6
C,11.0
C,11.5
C,12.1
C,11.4
C,11.8
C,11.5
D,9.2
D,9.9
D,10.7
D,10.1
D,10.2
D,10.9
D,11.0
D,20.0"""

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
    names = list(dict.fromkeys(r["config"] for r in rows))
    groups = [column([r for r in rows if r["config"] == s], "runtime_ms") for s in names]
    if min(map(len, groups)) < 2:
        raise ValueError("计算样本标准差时每组至少需要两次独立运行")
    means = np.array([a.mean() for a in groups])
    std = np.array([a.std(ddof=1) for a in groups])
    if alt:
        ax.errorbar(range(len(groups)), means, yerr=std, fmt="o", color=TEAL,
                    capsize=4.5, elinewidth=1.3, markersize=5, label="Mean ± 1 sample SD")
    else:
        for i, (arr, avg) in enumerate(zip(groups, means)):
            # 可复现的横向偏移只为分开重叠点，没有统计含义。
            dx = np.linspace(-0.18, 0.18, len(arr))
            ax.scatter(i + dx, arr, color=TEAL, alpha=0.8, s=18,
                       label=None if i else "One run")
            ax.plot([i-0.27, i+0.27], [avg, avg], color=ORANGE, lw=1.8,
                    label=None if i else "Mean")
    ax.set_xticks(range(len(names)), [f"{s}\n(n={len(a)})" for s, a in zip(names, groups)])
    ax.set_ylabel("Runtime (ms)")
    ax.set_xlim(-0.5, len(names) - 0.5)
    lo = min(np.min(means-std), min(min(a) for a in groups))
    hi = max(np.max(means+std), max(max(a) for a in groups))
    pad = max(0.4, 0.10 * (hi-lo))
    ax.set_ylim(lo-pad, hi+pad)
    legend(ax, 1 if alt else 2)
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
