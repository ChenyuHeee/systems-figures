#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Systems Figures · 故障窗口与业务恢复

默认数据为虚构的绘图练习，未使用论文中的测量值。
运行 python3 recovery.py 可生成两组 85 mm 宽的 SVG 和 PDF。
使用同列名 CSV 时，运行 python3 recovery.py --input my.csv --output plots
参数 EVENT 和 RESTART 使用与横轴相同的秒。恢复定义为重启后三个等间隔采样点连续达标的首点。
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

NAME = "recovery"
VIEWS = ('time', 'recovery')
# 替换这里的示例数据，或使用 --input 指定 CSV。
EXAMPLE = """second,goodput_krps
0,96
1,97
2,96
3,98
4,97
5,96
6,12
7,0
8,2
9,8
10,45
11,73
12,92
13,85
14,89
15,92
16,95
17,97
18,97
19,95
20,97
21,96
22,98
23,96
24,97"""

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


EVENT, RESTART = 6.0, 10.0
THRESHOLD = 90.0
CONSECUTIVE = 3


def draw(rows, alt, width):
    fig, ax = canvas(width)
    x = column(rows, "second")
    y = column(rows, "goodput_krps")
    if len(x) < CONSECUTIVE or not np.allclose(np.diff(x), x[1]-x[0]) or x[0] >= x[1]:
        raise ValueError("请检查样本数量、顺序和时间间隔")
    if not x[0] <= EVENT < RESTART <= x[-1]:
        raise ValueError("请用实际故障与重启时刻设置 EVENT 和 RESTART")
    if alt:
        ok = (x >= RESTART) & (y >= THRESHOLD)
        streaks = np.convolve(ok.astype(int), np.ones(CONSECUTIVE), "valid")
        hits = np.flatnonzero(streaks == CONSECUTIVE)
        end = x[hits[0]] if len(hits) else x[-1]
        ax.axvspan(EVENT, RESTART, color="#F9E5D8", lw=0, label="Down")
        ax.axvspan(RESTART, end, color=LIGHT, lw=0, label="Recovering")
        ax.axhline(THRESHOLD, lw=0.9, ls="--", color=MUTED)
        if len(hits):
            ax.axvline(end, color=TEAL, ls=":", lw=1)
            ax.annotate(f"{end - EVENT:g} s", (EVENT + 0.70*(end-EVENT), 0.28),
                        xycoords=("data", "axes fraction"), ha="center", weight="bold")
            ax.annotate("", xy=(EVENT, 0.24), xytext=(end, 0.24),
                        xycoords=("data", "axes fraction"), textcoords=("data", "axes fraction"),
                        arrowprops=dict(arrowstyle="<->", color=INK, lw=1))
        else:
            ax.text(0.95, 0.09, "No recovery observed", ha="right", transform=ax.transAxes)
        legend(ax, 2, handlelength=1.3)
    else:
        for pos, text, color in [(EVENT, "Outage", ORANGE), (RESTART, "Restart", TEAL)]:
            ax.axvline(pos, color=color, ls="--", lw=1.0, label=text)
        legend(ax)
    ax.plot(x, y, color=INK, marker="o", ms=2.6)
    ax.set(xlim=(x[0], x[-1]), ylim=(0, max(THRESHOLD, max(y))*1.15),
           xlabel="Time (s)", ylabel="Goodput (kreq/s)")
    for t in (EVENT, RESTART):
        ax.axvline(t, color=MUTED, ls=":", lw=0.65)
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
