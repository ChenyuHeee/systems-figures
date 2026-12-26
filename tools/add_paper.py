#!/usr/bin/env python3
"""Add a paper or append figures from a local JSON manifest and sibling images."""

from __future__ import annotations

import argparse
import sys
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory

from check import (DOCS, SLUG, as_json, check_paper, check_site, image_check,
                   number, read_json, require, text, volume_id)
from images import READING, THUMB, make_images


def plan(manifest, docs, append=False):
    item = read_json(manifest)
    require(isinstance(item, dict), "请提供单篇论文的 JSON 对象")
    venue, year = item.pop("venue"), item.pop("year")
    key = volume_id(venue, year)
    slug = text(item, "key", key)
    require(SLUG.fullmatch(slug), "论文 key 需要小写字母、数字或短横线")
    pid = f"{key}-{slug}"
    index = docs / "data"
    catalog_path, volume_path = index / "catalog.json", index / f"{key}.json"
    catalog = read_json(catalog_path)
    if key in catalog["volumes"]:
        volume = read_json(volume_path)
        require(volume["venue"] == venue and volume["year"] == year, "会议或年份与已有分卷不一致")
    else:
        require(not volume_path.exists(), "发现未登记的分卷，请先确认 catalog.json")
        volume = {"venue": venue, "year": year, "papers": []}
        catalog["volumes"].insert(0, key)

    existing = next((p for p in volume["papers"] if p["key"] == slug), None)
    if append:
        require(existing, f"{pid} 尚未收录，请去掉 --append 并填写完整元数据")
        require(set(item) == {"key", "figures"}, "--append 只需 venue、year、key 和新增 figures")
    else:
        require(not existing, f"{pid} 已收录，追加新图请使用 --append，修改笔记请直接编辑分卷")
        require(not (docs / "img" / pid).exists(), f"{pid} 图片目录已有文件，请先核对")

    records = item.get("figures")
    require(isinstance(records, list) and records, "需要至少一张图")
    images = {}
    for fig in records:
        require(isinstance(fig, dict), "figures 应包含对象")
        n = number(fig.get("n"), "n", 0)
        filename = text(fig, "image", f"{pid}/{n}")
        source = (manifest.parent / filename).resolve()
        require(not Path(filename).is_absolute() and source.is_relative_to(manifest.parent),
                "image 使用 JSON 所在目录下的相对路径")
        require(source.is_file(), f"找不到图片 {filename}")
        images[n] = source
        del fig["image"]
    today = date.today().isoformat()
    if append:
        paper = existing
        paper["figures"].extend(records)
    else:
        paper = item
        paper.setdefault("pick", records[0]["n"])
        volume["papers"].append(paper)
    paper["figures"].sort(key=lambda f: f["n"])
    paper["added"] = today
    catalog["updated"] = today
    check_paper(paper, key, catalog)
    return pid, images, {volume_path: as_json(volume), catalog_path: as_json(catalog)}


def publish(docs, stage, images, metadata):
    """Install only new image files. Restore the prior indexes if a check fails."""
    old = {path: path.read_bytes() if path.exists() else None for path in metadata}
    created = []
    new_dir = not images.exists()
    try:
        images.mkdir(exist_ok=True)
        for src in stage.glob("*.webp"):
            dest = images / src.name
            with dest.open("xb") as fp:
                created.append(dest)
                fp.write(src.read_bytes())
        for dest, content in metadata.items():
            tmp = stage / dest.name
            tmp.write_text(content, encoding="utf-8")
            tmp.replace(dest)
        print(check_site(docs))
    except BaseException:
        for path, content in old.items():
            if content is None:
                path.unlink(missing_ok=True)
            else:
                path.write_bytes(content)
        for path in created:
            path.unlink(missing_ok=True)
        if new_dir and images.is_dir() and not any(images.iterdir()):
            images.rmdir()
        raise


def add(manifest, *, docs=DOCS, append=False, dry_run=False):
    check_site(docs)
    pid, sources, metadata = plan(manifest.resolve(), docs, append)
    folder = docs / "img" / pid
    with TemporaryDirectory(prefix=".figure-stage-", dir=docs.parent) as tmp:
        stage = Path(tmp)
        total = 0
        for n, src in sources.items():
            small, large = make_images(src, stage, n)
            for suffix, size in (("-sm", THUMB), ("", READING)):
                name = f"{n}{suffix}.webp"
                require(not (folder / name).exists(), f"已有 {name}，不会覆盖")
                image_check(stage / name, size, decode=True)
            total += small + large
            print(f"  {pid}/{n} · {(small+large)/1024:.1f} KiB")
        print(f"合计 {len(sources)} 张图，新增预览约 {total/1024:.1f} KiB")
        if dry_run:
            print("试运行通过，网站文件未修改")
            return
        publish(docs, stage, folder, metadata)
        print(f"请检查本地页面 #/paper/{pid}，确认后再提交 docs/data 和 docs/img")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path, help="本机的论文 JSON 文件")
    parser.add_argument("--append", action="store_true", help="只给已收录的论文追加新图")
    parser.add_argument("--dry-run", action="store_true", help="试压缩并检查，不写入网站")
    args = parser.parse_args()
    try:
        add(args.manifest, append=args.append, dry_run=args.dry_run)
    except ImportError as exc:
        sys.exit(f"请先安装 tools/requirements.txt 中的依赖 · {exc}")
    except (ValueError, OSError, KeyError, TypeError) as exc:
        sys.exit(f"未导入 · {exc}")
