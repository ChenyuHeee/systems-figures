#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 预测与实测的偏差

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 residual.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 residual.py --input my.csv --output plots
每行是相同配置下的实测值和预测值。残差在本例定义为预测减实测。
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

NAME = "residual"
VIEWS = ('identity', 'residual')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """observed_ms,predicted_ms
1.4,2.2
2.3,2.9
3.1,3.7
3.8,5.1
5.0,5.5
6.1,6.4
7.9,8.2
9.1,9.6
10.2,10.0
11.1,11.3
11.8,11.7
13.4,12.9
13.9,13.4
15.0,14.2
16.6,15.1
17.4,16.2
17.8,16.8
19.2,17.0
20.3,18.1
21.0,19.0"""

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
    fig, ax = canvas(width, height=63, grid="both")
    obs = column(rows, "observed_ms")
    pred = column(rows, "predicted_ms")
    if min(obs.min(), pred.min()) < 0:
        raise ValueError("延迟不能为负")
    err = pred - obs
    limit = max(1, obs.max(), pred.max()) * 1.08
    if alt:
        scale = max(1e-6, abs(err).max()) * 1.25
        ax.set_ylim(-scale, scale)
        ax.axhline(0, ls="--", color=INK, lw=0.95)
        ax.set_ylabel("Predicted − observed (ms)")
        ax.set_box_aspect(0.73)
    else:
        ax.plot([0, limit], [0, limit], ls="--", color=MUTED, lw=1.1)
        ax.set_ylim(0, limit)
        ax.set_ylabel("Predicted (ms)")
        ax.set_aspect("equal", adjustable="box")
    ax.set_xlabel("Observed (ms)")
    ax.set_xlim(0, limit)
    for mask, color, marker, label in [
        (err >= 0, ORANGE, "^", "At or above"),
        (err < 0, TEAL, "o", "Below"),
    ]:
        ax.scatter(obs[mask], (err if alt else pred)[mask], s=18, marker=marker,
                   facecolors=color, edgecolors="white", linewidths=0.45, label=label,
                   zorder=4)
    legend(ax, handlelength=1.1)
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
