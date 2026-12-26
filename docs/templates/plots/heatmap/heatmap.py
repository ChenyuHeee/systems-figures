#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 二维参数扫描

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 heatmap.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 heatmap.py --input my.csv --output plots
每个批量和并发组合最多一行。吞吐越大越好，P99 不超过 SLO_MS 才算达标。缺测组合显示横线。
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

NAME = "heatmap"
VIEWS = ('speed', 'feasible')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """batch,concurrency,throughput_krps,p99_ms
1,1,22,0.5
2,1,34,0.6
4,1,47,0.8
8,1,54,1.3
16,1,57,2.0
1,2,37,0.7
2,2,49,0.8
4,2,65,1.2
8,2,76,1.8
16,2,79,3.1
1,4,46,0.9
2,4,63,1.2
4,4,82,1.6
8,4,93,2.3
16,4,99,3.2
1,8,51,1.3
2,8,67,1.9
4,8,85,2.1
8,8,97,3.4
16,8,101,4.8"""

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


SLO_MS = 2.0


def draw(rows, alt, width):
    from matplotlib.colors import LinearSegmentedColormap, Normalize
    from matplotlib.patches import Rectangle

    fig, ax = canvas(width, height=63, grid=None)
    x, y = column(rows, "batch"), column(rows, "concurrency")
    cols, ii = np.unique(x, return_inverse=True)
    groups, jj = np.unique(y, return_inverse=True)
    if len(set(zip(ii, jj))) != len(ii):
        raise ValueError("同一配置出现多次，请先明确汇总口径")
    rates = np.full((len(groups), len(cols)), np.nan)
    delays = np.full_like(rates, np.nan)
    rates[jj, ii] = column(rows, "throughput_krps")
    delays[jj, ii] = column(rows, "p99_ms")
    if np.nanmin(rates) < 0 or np.nanmin(delays) < 0:
        raise ValueError("吞吐和时延不能为负")
    colors = LinearSegmentedColormap.from_list("sea", ["#ECF7F4", "#70B5AA", "#004940"])
    norm = Normalize(0, max(1, np.nanmax(rates)))
    ax.set(xlim=(-0.5, len(cols) - 0.5), ylim=(len(groups) - 0.5, -0.5),
           xlabel="Batch size", ylabel="Concurrency")
    ax.set_xticks(np.arange(len(cols)), [f"{v:g}" for v in cols])
    ax.set_yticks(np.arange(len(groups)), [f"{v:g}" for v in groups])
    ax.tick_params(length=0)
    ax.spines[:].set_visible(False)
    eligible = (delays <= SLO_MS) if alt else np.isfinite(rates)
    best = np.max(rates[eligible]) if eligible.any() else None
    for j, i in np.ndindex(rates.shape):
        v = rates[j, i]
        absent = np.isnan(v)
        blocked = not absent and not eligible[j, i]
        mark = v == best and not blocked
        color = "#F0F1EF" if absent or blocked else colors(norm(v))
        ax.add_patch(Rectangle((i-0.5, j-0.5), 1, 1, facecolor=color,
                               edgecolor="white", linewidth=1.0))
        if mark:
            ax.add_patch(Rectangle((i-0.44, j-0.435), 0.88, 0.87,
                                   fill=False, edgecolor="#FFC259", linewidth=1.6))
        label = "–" if absent else ("×" if blocked else f"{v:g}")
        ax.text(i, j, label, ha="center", va="center", weight="bold" if mark else "normal",
                color=INK if blocked or absent or norm(v) < 0.64 else "white")
    note = f"×  P99 > {SLO_MS:g} ms" if alt else "All measured settings"
    ax.set_title("Throughput (kreq/s)    ·    " + note, fontsize=7.3, pad=5)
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
