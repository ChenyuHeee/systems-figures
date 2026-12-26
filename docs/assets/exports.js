import {
  data, ui, publicPDF, linkTo, paperRoute, figRoute, label, categories, academic,
} from "./library.js";
import { downloadable, toast } from "./ui.js";

// Explicit columns keep favorites, private notes and local image paths out of the public index.
function csvCell(value) {
  const raw = String(value ?? "").replace(/\r\n?|\n/g, " ");
  const safe = /^[\s\u0000-\u001f]*[+=@\-＋＝＠－]/u.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}
const csvLine = (cols) => cols.map(csvCell).join(",") + "\r\n";
const paperHeader = ["会议", "年份", "论文简称", "论文标题", "作者", "研究主题", "论文主页", "论文图集", "论文许可"];
const paperData = (p) => [
  p.venue, p.year, p.name, p.title, p.authors?.join(" / ") || p.author, p.topic,
  p.url, linkTo(paperRoute(p)), p.license,
];
function byPaper(p) {
  return [
    ...paperData(p), p.pdf, p.figures.length,
    ...Object.keys(categories).map((key) => p.figures.filter((f) => f.scope === key).length),
    label(p.first), linkTo(figRoute(p.first)),
  ];
}
function byFigure(f) {
  return [
    ...paperData(f.paper), label(f), f.title, categories[f.scope], f.role,
    f.forms.join(" / "), f.aims.join(" / "), f.tags.join(" / "), f.note,
    f.page, f.printPage, publicPDF(f), linkTo(figRoute(f)), academic(f), f.paper.info,
  ];
}
export function exportIndex() {
  const papers = ui.route === "papers";
  if ((!papers && ui.route !== "atlas") || !ui.visible?.length) return;
  const columns = papers
    ? ["论文 PDF", "图片总数", ...Object.values(categories), "推荐图号", "推荐图链接"]
    : [
        "图号", "中文标题", "大类", "图类", "图表形式", "分析主题", "结构画法", "画法笔记",
        "原文 PDF 页", "论文集印刷页", "来源页（优先勘误）", "图鉴链接", "出处", "版本说明",
      ];
  const lines = ["\uFEFF", csvLine([...paperHeader, ...columns])];
  for (const id of ui.visible) {
    const f = data.fig.get(id);
    lines.push(csvLine(papers ? byPaper(f.paper) : byFigure(f)));
  }
  const href = URL.createObjectURL(new Blob(lines, { type: "text/csv;charset=utf-8" }));
  const name = papers ? "论文目录" : "图片索引";
  downloadable(`系统论文图鉴-${name}-${ui.visible.length}.csv`, href);
  setTimeout(() => URL.revokeObjectURL(href), 30000);
  toast(`已导出 ${ui.visible.length} 条${name}，不含个人笔记`);
}
