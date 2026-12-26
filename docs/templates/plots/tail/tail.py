#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 尾部延迟与分布

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 tail.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 tail.py --input my.csv --output plots
latency_ms 为精确观测值，后两列为该延迟出现的次数。聚合相同取值时可直接相加。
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

NAME = "tail"
VIEWS = ('cdf', 'ccdf')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """latency_ms,base_count,new_count
0.3,30,30
0.5,120,120
0.8,250,259
1,240,241
1.5,190,190
2,85,79
3,41,43
4,12,16
6,10,12
8,8,5
12,4,3
16,6,1
24,4,1"""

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
    # 此处使用不插值的经验分位数，取累积比例首次达到 99% 的观测值。
    fig, ax = canvas(width)
    x = column(rows, "latency_ms")
    if np.any(x <= 0) or np.any(np.diff(x) <= 0):
        raise ValueError("延迟值应为正数，合并相同延迟后按升序排列")
    ax.set_xscale("log")
    ax.set_xlim(x[0] * 0.85, x[-1] * 1.25)
    ax.set_xlabel("Request latency (ms)")
    ax.set_ylabel("P(latency > x)" if alt else "P(latency ≤ x)")
    ax.axhline(0.01 if alt else 0.99, ls=":", color=MUTED, lw=0.95)
    ax.set_ylim(0, 1.05)
    if alt:
        ax.set_yscale("log")
        ax.set_ylim(0.0007, 1.35)
        ax.set_yticks([0.001, 0.01, 0.1, 1])
    ax.yaxis.set_major_formatter(PercentFormatter(1, 1 if alt else 0))
    ticks = list(np.geomspace(x[0], x[-1], 5))
    for key, label, color, style in [
        ("base_count", "Base", ORANGE, "--"),
        ("new_count", "New", TEAL, "-"),
    ]:
        counts = column(rows, key)
        if counts.sum() <= 0 or np.any(counts < 0) or np.any(counts % 1):
            raise ValueError("次数应为非负整数，每组至少需要一次观测")
        cdf = np.cumsum(counts) / counts.sum()
        p99 = x[np.searchsorted(cdf, 0.99)]
        # 对数轴上零概率不可见。仅在绘图区域的下界截断最后一段。
        vals = 1.0 - cdf if alt else cdf
        ax.step(x, vals, where="post", color=color, linestyle=style,
                label=f"{label}  P99 {p99:g} ms")
        reference = 0.01 if alt else 0.99
        ax.vlines(p99, ax.get_ylim()[0], reference, color=color, lw=0.85, ls=":")
        ax.scatter(p99, reference, s=16, color=color, zorder=5, clip_on=False)
    if np.allclose([x[0], x[-1]], [0.3, 24]):
        ticks = [0.3, 1, 3, 6, 12, 24]
    ticks = sorted(set(ticks))
    ax.set_xticks(ticks, [f"{v:.2g}" for v in ticks])
    ax.minorticks_off()
    legend(ax)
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
