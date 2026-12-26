#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 扩展曲线与每核效率

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 scale.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 scale.py --input my.csv --output plots
使用固定问题规模的运行时间。第一条记录应为单工作线程，其他行的线程数递增。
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

NAME = "scale"
VIEWS = ('speedup', 'efficiency')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """workers,time_ms
1,960
2,500
4,260
8,150
12,120
16,100
20,96
24,94"""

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
    x = column(rows, "workers")
    t = column(rows, "time_ms")
    if x[0] != 1 or np.any(x % 1) or np.any(np.diff(x) <= 0) or np.any(t <= 0):
        raise ValueError("请按递增的线程数提供正数耗时，并以单线程为起点")
    speedup = t[0] / t
    y = speedup / x if alt else speedup
    ax.plot(x, np.ones_like(x) if alt else x,
            color=MUTED, ls="--", lw=1.15, label="Linear ideal")
    ax.plot(x, y, marker="o", color=TEAL, mfc="white", label="Observed")
    if alt:
        ax.yaxis.set_major_formatter(PercentFormatter(1))
        ax.set_ylabel("Parallel efficiency")
    else:
        ax.set_ylabel("Speedup (×)")
    ax.set_ylim(bottom=0)
    ax.set_xlabel("Workers")
    if len(x) <= 9:
        # 省略离起点太近的次刻度，保留实际线性间距。
        keep = [x[0]] + [v for v in x[1:] if v - x[0] >= x[-1] / 12]
        ax.set_xticks(keep, [f"{v:g}" for v in keep])
    label = f"{y[-1]:.1%}" if alt else f"{y[-1]:.1f}×"
    ax.annotate(label, (x[-1], y[-1]), (-3, -14), ha="right",
                textcoords="offset points", color=TEAL, weight="bold")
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
