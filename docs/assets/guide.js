import { data, ui, esc, figRoute, facetRoute, compareRoute, short } from "./library.js";
import { byId, activateImages, intro, icon, grayBtn, badge, thumb } from "./ui.js";

const chapters = {
  forms: ["图表形式", "form", "先看图的形状。想读出精确差值、整体分布或局部变化，适合的画法各不相同。"],
  aims: ["分析问题", "aim", "从实验要回答的问题出发，找出要比较的量、需要保留的基线和适合的图。"],
  tags: ["结构画法", "tags", "从读者需要跟踪的对象出发，选择分层、路径、时序或局部放大的画法。"],
};
const guideURL = (key) => "#/guide" + (key === "forms" ? "" : "/" + key);

function exercise(row) {
  if (!row.exercise) return "";
  const plot = data.plots?.find((g) => g.slug === row.exercise);
  const lesson = plot || data.guides.find((g) => g.slug === row.exercise);
  return lesson
    ? `<a class="text-link guide-exercise" href="#/${plot ? "plots" : "lessons"}/${lesson.slug}">${icon("book", 15)}${esc(lesson.label)}练习</a>`
    : "";
}

function matchingRows(f) {
  return Object.keys(chapters).flatMap((key) =>
    (data.fieldnotes?.[key] || []).filter((r) => f[key].includes(r.key) && data.fig.has(r.ref)),
  );
}

// No additional images are fetched until the reader opens the comparison.
export function readerGuide(f) {
  const rows = matchingRows(f);
  if (!rows.length) return "";
  const entries = rows.map((r) => {
    const sample = data.fig.get(r.ref);
    const compare = sample === f
      ? '<span class="guide-here">本图为指南例图</span>'
      : `<a class="text-link" href="${compareRoute([f.id, r.ref])}" aria-label="与 ${esc(short(sample))} 对读">${icon("compare", 15)}与例图对读</a>`;
    return `<section>
      <b>${esc(r.key)} · ${esc(r.question)}</b>
      <p>${sample === f ? "" : `以 ${esc(short(sample))} 为例，`}${esc(r.tip)}</p>
      <div class="reader-links">${compare}${exercise(r)}</div>
    </section>`;
  });
  return `<details class="reader-guide">
    <summary>选图指南 · ${rows.length} 个相关问题</summary>
    ${entries.join("")}
  </details>`;
}

export function guidePrompt(figures) {
  if (figures.length !== 2) return "";
  const [current, sample] = figures;
  const row = matchingRows(current).find((r) => r.ref === sample.id);
  return row ? `${short(sample)} · ${row.question} ${row.tip}` : "";
}

function example(row, field, count) {
  const f = data.fig.get(row.ref);
  return `<article class="guide-item">
    <a href="${figRoute(f)}" class="guide-preview" aria-label="查看例图 · ${esc(short(f) + "　" + f.title)}">
      <div class="guide-source">${badge(f.paper)}<span>${esc(short(f))}</span>${icon("expand", 15)}</div>
      <div class="guide-thumb">${thumb(f)}</div>
    </a>
    <div class="guide-copy">
      <strong>${esc(row.key)}</strong>
      <h2>${esc(row.question)}</h2>
      <p>${esc(row.tip)}</p>
    </div>
    <div class="guide-links">
      <a class="text-link" href="${esc(facetRoute(field, row.key))}" aria-label="浏览${esc(row.key)} · ${count} 张图">同类 ${count} 张${icon("right", 15)}</a>
      ${exercise(row)}
    </div>
  </article>`;
}

export function renderGuide(key) {
  if (!Object.hasOwn(chapters, key)) key = "forms";
  const [name, field, description] = chapters[key];
  const rows = (data.fieldnotes?.[key] || []).filter((x) => data.fig.has(x.ref));
  if (rows.length === 0) {
    byId("main").innerHTML = `<section class="empty"><h1>选图指南暂未载入</h1><p>请刷新页面，或打开图集按主题浏览。</p><a class="btn mainbtn" href="#/">打开图集</a></section>`;
    return "选图指南";
  }
  ui.visible = rows.map((r) => r.ref);
  const counts = new Map();
  for (const f of data.figures)
    for (const t of f[key]) counts.set(t, (counts.get(t) || 0) + 1);
  const tabs = Object.entries(chapters)
    .map(([k, [title]]) =>
      `<a href="${guideURL(k)}" ${k === key ? 'aria-current="page"' : ""}>${title}<span>${data.fieldnotes[k].length}</span></a>`,
    )
    .join("");
  const select = rows.map((r, i) => `<option value="${i}">${esc(r.key)}</option>`).join("");
  byId("main").innerHTML =
    intro("选图指南", description, grayBtn()) +
    `<div class="guide-tools">
        <nav aria-label="选择指南" class="pair-nav guide-tabs">${tabs}</nav>
        <select id="guide-jump" aria-label="定位${name}"><option value="">定位${name}</option>${select}</select>
      </div>
      <div class="guide-grid">${rows.map((row) => example(row, field, counts.get(row.key))).join("")}</div>
      <p class="guide-foot">点击例图阅读画法笔记和原文出处。每张图可以属于多个标签，分类数量不相加。</p>`;
  byId("guide-jump").addEventListener("change", (e) => {
    const select = e.currentTarget;
    if (!select.value) return;
    const card = document.querySelectorAll(".guide-item")[Number(select.value)];
    select.value = "";
    card?.scrollIntoView({ block: "start" });
    card?.querySelector("a")?.focus({ preventScroll: true });
  });
  activateImages();
  return "选图指南 · " + name;
}
