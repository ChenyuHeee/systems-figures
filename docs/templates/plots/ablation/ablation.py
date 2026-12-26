#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 顺序消融的基线

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 ablation.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 ablation.py --input my.csv --output plots
按实际启用机制的次序列出每一步测得的吞吐。不要把独立消融的结果作为顺序差分。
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

NAME = "ablation"
VIEWS = ('levels', 'waterfall')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """step,throughput_krps
Base,80
+Cache,112
+Batch,128
+Sync,122
+Queue,140"""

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
    x = np.arange(len(rows))
    labels = [r["step"] for r in rows]
    y = column(rows, "throughput_krps")
    if (y < 0).any():
        raise ValueError("吞吐量不能为负")
    if alt:
        # 第一个值为初始水平。其余变化量始终相对上一步。
        for i in x:
            prev = y[i-1] if i else 0
            change = y[i] - prev
            color = INK if not i else (TEAL if change >= 0 else ORANGE)
            if i:
                ax.plot([i - 1 + 0.31, i - 0.31], [prev, prev],
                        color=MUTED, lw=0.8, ls="--")
            ax.bar(i, abs(change), bottom=min(prev, y[i]), width=0.62,
                   color=color, hatch="//" if change < 0 else "",
                   edgecolor="white", linewidth=0.35)
            label = f"{change:+g}" if i else f"{y[i]:g}"
            ax.annotate(label, (i, max(prev, y[i])), (0, 4),
                        textcoords="offset points", ha="center", color=color)
        ax.annotate(f"Total {y[-1]:g}", (x[-1], y[-1]), (0, -23),
                    ha="center", fontsize=7, textcoords="offset points")
        ax.set_ylabel("Throughput (kreq/s)")
    else:
        ax.bar(x, y, width=0.62, color=[INK] + [TEAL] * (len(x)-1))
        for i, v in enumerate(y):
            ax.annotate(f"{v:g}", (i, v), (0, 4), textcoords="offset points", ha="center")
        ax.set_ylabel("Throughput (kreq/s)")
    ax.set_xticks(x, labels)
    ax.set_xlabel("Cumulative configuration")
    ax.set_ylim(0, max(1, y.max()) * 1.17)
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
