#!/usr/bin/env python3
"""Offline checks for the catalog, links, cross-references and local resources."""

from __future__ import annotations

import argparse
import ast
import csv
import json
import re
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

from zipfile import ZipFile

from pack_plots import collection
from images import READING, THUMB

DOCS = Path(__file__).resolve().parent.parent / "docs"
ROLES = set("ASBFDTPCEI")
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ValueError(f"{path.name} 第 {exc.lineno} 行 JSON 无效，{exc.msg}") from exc


def as_json(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2) + "\n"


def text(obj, name, where):
    value = obj.get(name)
    require(isinstance(value, str) and value.strip(), f"{where} 缺少文本字段 {name}")
    require(value == value.strip(), f"{where} 的 {name} 首尾有多余空白")
    return value


def number(value, label, minimum=1):
    require(type(value) is int and minimum <= value <= 999_999, f"{label} 需要整数且不小于 {minimum}")
    return value


def unique(values, label):
    require(isinstance(values, list) and all(isinstance(s, str) and s.strip() for s in values),
            f"{label} 应为字符串列表")
    require(len(values) == len(set(values)), f"{label} 存在重复项")
    return values


def https(url, label):
    parts = urlsplit(url)
    require(parts.scheme == "https" and parts.hostname and not parts.username and not parts.password
            and not re.search(r'[\s"<>\\]', url), f"{label} 需要公开 HTTPS 链接")


def volume_id(venue, year):
    require(isinstance(venue, str) and re.fullmatch(r"[A-Za-z][A-Za-z0-9-]*", venue),
            "venue 使用会议简称，例如 FAST、SOSP 或 EuroSys")
    require(type(year) is int and 1900 <= year < 2100, "year 使用四位年份")
    return venue.lower() + str(year)[-2:]


def check_paper(paper, volume, catalog):
    """Validate a single record before converting or writing any images."""
    require(isinstance(paper, dict), f"{volume} 论文条目应为对象")
    key = text(paper, "key", volume)
    require(SLUG.fullmatch(key), f"{key} 请用小写字母、数字和短横线作为 key")
    pid = f"{volume}-{key}"
    allowed = set("key name title author topic keywords url pdf pick figures count doi info infoUrl added authors license complete".split())
    extra = set(paper) - allowed
    require(not extra, f"{pid} 未识别字段 {', '.join(sorted(extra))}")
    for field in ("name", "title", "author", "topic"):
        text(paper, field, pid)
    for field in ("info", "keywords", "added"):
        if field in paper:
            text(paper, field, pid)
    if "added" in paper:
        date.fromisoformat(paper["added"])
    if "authors" in paper:
        names = paper["authors"]
        require(isinstance(names, list) and names and all(
            isinstance(name, str) and name.strip() for name in names
        ), f"{pid} 需要作者姓名列表")
    for field in ("url", "pdf", "infoUrl", "license"):
        if field in ("url", "pdf") or field in paper:
            https(text(paper, field, pid), f"{pid}.{field}")
    require("#" not in paper["pdf"], f"{pid} 的 pdf 请去掉 #page，由网站按每图的 page 跳转")
    if "doi" in paper:
        require(re.fullmatch(r"10\.\d{4,9}/[^\s]+", text(paper, "doi", pid)), f"{pid} 的 doi 只填编号")
    if "count" in paper:
        number(paper["count"], f"{pid}.count")
    pick = number(paper.get("pick"), f"{pid}.pick", 0)
    figs = paper.get("figures")
    require(isinstance(figs, list) and figs, f"{pid} 需要非空的 figures 列表")
    seen, labels = set(), set()
    for f in figs:
        require(isinstance(f, dict), f"{pid} 的图条目应为对象")
        n = number(f.get("n"), f"{pid}.n", 0)
        fid = f"{pid}/{n}"
        extra = set(f) - set("n page title type tags note printPage label forms aims source sourcePage".split())
        require(not extra, f"{fid} 未识别字段 {', '.join(sorted(extra))}")
        require(n not in seen, f"图号重复 {fid}")
        # n is a permanent key. Printed labels can skip numbers or use a separate appendix sequence.
        shown = f.get("label", f"Fig. {n}")
        require(isinstance(shown, str) and shown not in labels, f"{fid} 图号显示名重复或错误")
        labels.add(shown)
        if "source" in f or "sourcePage" in f:
            https(text(f, "source", fid), f"{fid}.source")
            require("#" not in f["source"], f"{fid}.source 不包含页码")
            number(f.get("sourcePage"), f"{fid}.sourcePage")
        seen.add(n)
        number(f.get("page"), f"{fid}.page")
        if "printPage" in f:
            number(f["printPage"], f"{fid}.printPage")
        if n == 0 or "label" in f:
            text(f, "label", fid)
        for field in ("title", "note"):
            text(f, field, fid)
        require(text(f, "type", fid) in catalog["roles"], f"{fid} 未知图类")
        for field in ("tags", "forms", "aims"):
            labels_for_field = unique(f.get(field, []), f"{fid}.{field}")
            bad = set(labels_for_field) - set(catalog[field])
            require(not bad, f"{fid} 的 {field} 有未定义标签 {', '.join(sorted(bad))}")
        if f["type"] in "ASBFDT":
            require(f.get("tags"), f"{fid} 缺少画法标签")
        if f["type"] in "PCEI" or f.get("forms") or f.get("aims"):
            require(f.get("forms") and f.get("aims"), f"{fid} 请同时指定图表形式和分析主题")
    counted = len(seen - {0})
    if "count" in paper:
        require(counted <= paper["count"], f"{pid} 编号图数超过 count")
    require(type(paper.get("complete", False)) is bool, f"{pid}.complete 必须是布尔值")
    if paper.get("complete"):
        require(paper.get("count") == counted, f"{pid} 完整收录的编号图数与 count 不符")
    require(pick in seen, f"{pid} 的推荐图 pick={pick} 未收录")
    return pid


def image_check(path, max_size, decode):
    require(path.is_file(), f"缺少图片 {path}")
    with path.open("rb") as fp:
        header = fp.read(12)
    require(header[:4] == b"RIFF" and header[8:] == b"WEBP"
            and int.from_bytes(header[4:8], "little") + 8 == path.stat().st_size,
            f"WebP 不完整 {path}")
    if decode:
        from PIL import Image

        with Image.open(path) as im:
            im.load()
            require(im.format == "WEBP" and im.width <= max_size[0] and im.height <= max_size[1],
                    f"预览尺寸有误 {path}")
            require(not im.getexif(), f"应去除图片 EXIF {path}")


def check_plots(docs, catalog):
    plots = catalog["plots"]
    unique([g["slug"] for g in plots], "plots.slug")
    base = docs / "templates" / "plots"
    expected = set()
    for i, g in enumerate(plots, 1):
        slug = g["slug"]
        require(g["id"] == i and SLUG.fullmatch(slug), f"性能图练习编号或 slug 有误 {i}")
        for key in "label title lead left right ask answer do watch aim".split():
            text(g, key, slug)
        require(g["aim"] in catalog["aims"], f"分析主题无效 {slug}")
        folder = base / slug
        require(len(g["views"]) == 2, f"{slug} 需包含两种画法")
        unique([v["key"] for v in g["views"]], slug + ".views")
        for v in g["views"]:
            key = text(v, "key", slug)
            require(SLUG.fullmatch(key), f"画法键无效 {slug}")
            text(v, "name", slug)
            text(v, "note", slug)
            stem = folder / (slug + "-" + key)
            svg, pdf = (stem.with_suffix(ext) for ext in (".svg", ".pdf"))
            expected.update([svg, pdf])
            root = ET.parse(svg).getroot()
            require(root.tag.endswith("}svg") and "viewBox" in root.attrib, f"SVG 无效 {svg}")
            require(pdf.read_bytes().startswith(b"%PDF-"), f"PDF 无效 {pdf}")
        csv_path, program = (folder / (slug + ext) for ext in (".csv", ".py"))
        expected.update([csv_path, program])
        with csv_path.open("r", encoding="utf-8", newline="") as stream:
            rows = list(csv.reader(stream))
            require(len(rows) > 1 and all(len(row) == len(rows[0]) >= 2 for row in rows),
                    f"示例表缺少字段 {slug}")
        ast.parse(program.read_text(encoding="utf-8"), filename=program.name)
    archive = base / "Performance-Figures.zip"
    expected.add(archive)
    require(expected == {p for p in base.rglob("*") if p.is_file() and not p.name.startswith(".")},
            "性能图模板目录和索引不一致")
    files = collection(plots, base)
    with ZipFile(archive) as zf:
        require(zf.namelist() == list(files), "请用 tools/pack_plots.py 重新打包练习")
        for name, raw in files.items():
            info = zf.getinfo(name)
            require(info.file_size == len(raw) and zf.read(name) == raw,
                    f"练习包与单独下载的版本不同 {name}")
    return expected

def check_site(docs=DOCS, decode=False):
    index = docs / "data"
    catalog = read_json(index / "catalog.json")
    date.fromisoformat(catalog["updated"])
    require(set(catalog["roles"]) == ROLES, "图类应为 A/S/B/F/D/T/P/C/E/I")
    for key in ("tags", "forms", "aims"):
        unique(catalog[key], key)
    for volume, source in catalog.get("sources", {}).items():
        require(volume in catalog["volumes"], f"来源缺少分卷 {volume}")
        https(source, volume)
    volumes = unique(catalog["volumes"], "volumes")
    require(volumes, "没有收录会议")
    expected_files = {"catalog", "local", *volumes}
    require({f.stem for f in index.glob("*.json")} == expected_files, "请核对 volumes 与 data 目录的文件")
    figs, papers, expected_images = {}, set(), set()
    image_tasks = []
    by_role, by_venue = Counter(), Counter()
    for key in volumes:
        require(SLUG.fullmatch(key), f"卷名无效 {key}")
        vol = read_json(index / (key + ".json"))
        require(key == volume_id(vol["venue"], vol["year"]), f"文件名与会议年份不一致 {key}")
        require(isinstance(vol["papers"], list) and vol["papers"], f"{key} 缺少论文")
        for paper in vol["papers"]:
            pid = check_paper(paper, key, catalog)
            require(pid not in papers, f"论文重复 {pid}")
            papers.add(pid)
            for f in paper["figures"]:
                n = f["n"]
                figs[f"{pid}/{n}"] = f
                by_role[f["type"]] += 1
                by_venue[vol["venue"]] += 1
                for suffix, size in (("-sm", THUMB), ("", READING)):
                    path = docs / "img" / pid / f"{n}{suffix}.webp"
                    image_tasks.append((path, size))
                    expected_images.add(path)
    with ThreadPoolExecutor(max_workers=6) as pool:
        for _ in pool.map(lambda item: image_check(*item, decode), image_tasks):
            pass
    extra = {p for p in (docs / "img").rglob("*") if p.is_file() and not p.name.startswith(".")} - expected_images
    require(not extra, f"存在无引用图片 {list(extra)[:4]}")
    for fid in unique(catalog["featured"], "featured"):
        require(fid in figs, f"推荐图缺失 {fid}")
    for key in ("guides", "pairs", "plots"):
        for item in catalog[key]:
            for side in ("a", "b"):
                fid = text(item, side, key)
                require(fid in figs, f"{key} 引用不存在 {fid}")
            require(item["a"] != item["b"], f"{key} 两图相同")
            if key == "pairs":
                text(item, "question", key)
    topics = unique([item["label"] for item in catalog["pairs"]], "pairs.label")
    lessons = unique([g["slug"] for k in ("guides", "plots") for g in catalog[k]], "练习标识")
    for g in catalog["plots"]:
        for topic in unique(g.get("related", []), g["slug"] + ".related"):
            require(topic in topics, f"未找到相关对读 {topic}")
    guide_total = 0
    for field in ("forms", "aims", "tags"):
        rows = catalog["fieldnotes"][field]
        require(isinstance(rows, list) and rows, f"选图指南缺少 {field}")
        unique([r["key"] for r in rows], f"fieldnotes.{field}")
        guide_total += len(rows)
        for r in rows:
            key = r["key"]
            ref = text(r, "ref", key)
            require(ref in figs and key in figs[ref].get(field, []), f"选图指南 {key} 例图不存在或标签不符 {ref}")
            text(r, "question", key)
            text(r, "tip", key)
            if r.get("exercise"):
                require(r["exercise"] in lessons, f"选图指南 {key} 的练习不存在")
    guides = catalog["guides"]
    unique([g["slug"] for g in guides], "guides.slug")
    for i, g in enumerate(guides, 1):
        require(g["id"] == i and SLUG.fullmatch(g["slug"]), f"画法编号或 slug 有误 {i}")
        for field in "label title lead left right do watch sample exercise".split():
            text(g, field, g["slug"])
        base = docs / "templates" / f"{i:02d}-{g['slug']}"
        for ext in (".svg", ".tex", ".pdf"):
            p = base.with_suffix(ext)
            require(p.is_file() and p.stat().st_size, f"缺少模板 {p.name}")
        ET.parse(base.with_suffix(".svg"))
    diagram = ET.parse(docs / "templates" / "System-Figures.drawio")
    require(len(diagram.findall("diagram")) == len(guides), "draw.io 页数与画法数量不同")
    templates = check_plots(docs, catalog)
    local = read_json(index / "local.json")
    for name in ("files", "offline"):
        require(isinstance(local[name], dict), f"本机映射 {name} 格式不对")
        for filename, fid in local[name].items():
            require(fid in figs and "/" not in filename and "\\" not in filename,
                    f"本机映射错误 {filename} → {fid}")
    for path in ("index.html", ".nojekyll", "assets/site.css", "assets/mark.svg", "assets/cover.png",
                 "assets/app.js", "assets/browse.js", "assets/local.js", "assets/library.js",
                 "assets/guide.js", "assets/exports.js",
                 "assets/plots.js", "assets/sections.js", "assets/ui.js", "assets/viewer.js"):
        require((docs / path).is_file(), f"缺少网站文件 {path}")
    for path in docs.rglob("*"):
        if path.is_file():
            require(path.stat().st_size < 5_000_000, f"请勿提交大文件 {path.name}")
            if path.suffix.lower() in {".pdf", ".png", ".zip", ".jpg", ".jpeg"}:
                ok = path in templates or path == docs / "assets" / "cover.png" or (
                    path.parent == docs / "templates" and path.suffix == ".pdf")
                require(ok, f"请勿发布未处理的素材 {path.name}")
    arch = sum(by_role[r] for r in "ASB")
    aux = sum(by_role[r] for r in "FDT")
    analysis = by_role["P"]
    examples = len(figs) - arch - aux - analysis
    return (f"通过 · {len(by_venue)} 个会议，{len(volumes)} 卷，{len(papers)} 篇论文，{len(figs)} 张图"
            f"（架构 {arch}，辅助 {aux}，分析 {analysis}，示例 {examples}），{len(expected_images)} 个 WebP，"
            f"{guide_total} 条选图建议，{len(guides)} 组架构图练习，{len(catalog['plots'])} 组性能图练习，{len(catalog['pairs'])} 组对读")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--decode", action="store_true", help="用 Pillow 解码全部图片并检查尺寸")
    args = parser.parse_args()
    try:
        print(check_site(decode=args.decode))
    except (ValueError, OSError, ImportError, KeyError, TypeError, ET.ParseError) as exc:
        sys.exit(f"检查未通过 · {exc}")
