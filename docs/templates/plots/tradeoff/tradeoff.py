#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 时间与能耗的帕累托边界

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 tradeoff.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 tradeoff.py --input my.csv --output plots
两轴均为越小越好。若已有点两项都不差且至少有一项更好，则该点被支配。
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

NAME = "tradeoff"
VIEWS = ('points', 'frontier')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """configuration,time_ms,energy_mj
A,4.4,32
B,5.4,27
C,6.8,22
D,8.6,18
E,10.6,15
F,6.3,33
G,7.9,25
H,9.7,24"""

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


BUDGET_MS = 8.0


def draw(rows, alt, width):
    fig, ax = canvas(width, height=57, grid="both")
    x = column(rows, "time_ms")
    y = column(rows, "energy_mj")
    if min(x.min(), y.min()) < 0:
        raise ValueError("时间和能量均应为非负值")
    ax.margins(x=0.15, y=0.16)
    if alt:
        # 对每个测量点检查是否有另一配置在两项上都不差，且至少一项更好。
        keep = np.array([not np.any((x <= a) & (y <= b) & ((x < a) | (y < b)))
                         for a, b in zip(x, y)])
        ax.scatter(x[~keep], y[~keep], marker="x", s=21, color=MUTED, label="Dominated")
        ax.scatter(x[keep], y[keep], marker="o", s=25, color=TEAL, label="Pareto")
        ax.axvline(BUDGET_MS, color=ORANGE, ls="--", lw=1)
        ax.text(BUDGET_MS, 0.91, f" ≤ {BUDGET_MS:g} ms ", ha="center", fontsize=7,
                color=ORANGE, transform=ax.get_xaxis_transform(),
                bbox=dict(fc="white", ec="none", pad=0.6))
        eligible = np.flatnonzero(keep & (x <= BUDGET_MS))
        if len(eligible):
            k = eligible[np.argmin(y[eligible])]
            ax.scatter(x[k], y[k], s=72, facecolors="none", edgecolors=ORANGE, lw=1.0)
        legend(ax)
    else:
        ax.scatter(x, y, s=25, color=TEAL, label="Measured configuration")
        legend(ax, 1)
    for r, a, b in zip(rows, x, y):
        ax.annotate(r["configuration"], (a, b), (5, 4), textcoords="offset points",
                    fontsize=7.2, color=INK)
    ax.set(xlabel="Completion time (ms)", ylabel="Energy per request (mJ)")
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
