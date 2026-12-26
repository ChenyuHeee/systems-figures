#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 有延迟约束的吞吐量

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 slo.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 slo.py --input my.csv --output plots
每行是一档实测吞吐量，两条延迟曲线共用相同测量点。SLO_MS 是需要达到的阈值。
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

NAME = "slo"
VIEWS = ('curve', 'budget')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """throughput_krps,base_p99_ms,new_p99_ms
10,0.55,0.51
20,0.64,0.56
30,0.76,0.64
40,1.05,0.73
50,1.58,0.87
60,2.70,1.18
70,4.95,1.66
80,8.35,2.90
90,13.70,5.60"""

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
    fig, ax = canvas(width)
    x = column(rows, "throughput_krps")
    if (x < 0).any() or (np.diff(x) <= 0).any():
        raise ValueError("吞吐量应非负，并按实际测量值从小到大排列")
    ax.set_xlabel("Achieved throughput (kreq/s)")
    ax.set_ylabel("P99 latency (ms)")
    ax.set_yscale("log")
    lines = [("base_p99_ms", "Base", ORANGE, "o", "--"),
             ("new_p99_ms", "New", TEAL, "s", "-")]
    for key, name, color, mark, pattern in lines:
        y = column(rows, key)
        if np.any(y <= 0):
            raise ValueError("对数轴只支持正延迟")
        ax.plot(x, y, color=color, marker=mark, mfc="white",
                ls=pattern, label=name)
    if alt:
        ax.axhline(SLO_MS, color=INK, ls=":", lw=1.1)
        ax.text(0.025, SLO_MS * 1.12, f"SLO ≤ {SLO_MS:g} ms",
                transform=ax.get_yaxis_transform(), fontsize=7)
        # 选取满足约束的最大实测点，不向两个点之间插值。
        for key, _, color, mark, _ in lines:
            y = column(rows, key)
            good = np.flatnonzero(y <= SLO_MS)
            if len(good):
                k = good[-1]
                ax.axvline(x[k], color=color, ls=":", lw=0.9)
                ax.scatter(x[k], y[k], marker=mark, color=color, zorder=5, s=21)
                ax.annotate(f"{x[k]:g}", (x[k], 0.93), (0, 0),
                            xycoords=("data", "axes fraction"),
                            textcoords="offset points", ha="center", weight="bold",
                            color=color, bbox=dict(fc="white", ec="none", pad=0.5))
    if x[-1] == 90 and x[0] == 10 and len(x) == 9:
        lo, hi = ax.get_ylim()
        ax.set_xticks(x)
        ax.set_ylim(min(lo, 0.35), max(hi, 18))
        ax.set_yticks([0.5, 1, 2, 5, 10], ["0.5", "1", "2", "5", "10"])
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
