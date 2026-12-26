import {
  data,
  ui,
  esc,
  contact,
  figRoute,
  paperRoute,
  publicPDF,
  pdfLabel,
  sourceLicense,
  short,
  publication,
  compareRoute,
} from "./library.js";
import {
  byId,
  $,
  action,
  icon,
  add,
  pin,
  grayBtn,
  columnBtn,
  full,
  closeButton,
  outside,
  tags,
  badge,
} from "./ui.js";

import { readerGuide, guidePrompt } from "./guide.js";

const panel = byId("viewer");
let zoom = 1,
  sequence = [],
  current = null;
let focusTarget = null;
export const activeViewer = () => panel.open;
export function viewerTip(f) {
  const pairs = data.pairs.filter((x) => x.a === f.id || x.b === f.id);
  const lesson = [...data.guides, ...(data.plots || [])].find((x) => x.a === f.id || x.b === f.id);
  let s = "";
  if (lesson)
    s += `<a class="text-link" href="#/${data.guides.includes(lesson) ? "lessons" : "plots"}/${lesson.slug}">${icon("book")}画法练习 · ${esc(lesson.label)}</a>`;
  for (const ex of pairs) {
    const other = data.fig.get(ex.a === f.id ? ex.b : ex.a);
    s += `<a class="text-link" href="${compareRoute([ex.a, ex.b])}">${icon("compare")}对读 ${esc(short(other))}</a>`;
    if (f.id === ex.a) s += `<p class="small-question">${esc(ex.question)}</p>`;
  }
  return s ? `<div class="related">${s}</div>` : "";
}
function show(kind, title, html) {
  if (!panel.open) focusTarget = document.activeElement;
  panel.className = kind;
  panel.setAttribute("aria-label", title);
  panel.innerHTML = html;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  document.body.classList.add("modal-open");
  $(".close", panel).focus({ preventScroll: true });
}
export function dismiss() {
  if (panel.open) panel.close();
  panel.innerHTML = "";
  ui.current = "";
  current = null;
  document.body.classList.remove("modal-open");
  if (focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
  focusTarget = null;
}
export function drawDetail(f, fromPair = false) {
  current = f;
  ui.current = f.id;
  zoom = 1;
  const p = f.paper;
  sequence = (fromPair ? ui.paired : ui.visible) || [];
  if (!sequence.includes(f.id)) sequence = p.figures.map((item) => item.id);
  sequence = sequence.filter((key) => data.fig.has(key));
  const idx = sequence.indexOf(f.id);
  const online = publicPDF(f);
  const material = data.local.has(f.id) ? "本机原图" : "阅读预览";
  const report =
    contact +
    "&title=" +
    encodeURIComponent("图片权利反馈 · " + short(f)) +
    "&link=" +
    encodeURIComponent(location.href);
  show(
    "detail",
    short(f),
    `
    <div class="modal-top">
      <div class="row tight">
        ${fromPair ? action("close", "返回对比", "left", "", "btn backpair") : ""}
        ${action("prev", "上一张", "left", "", "square", false, idx === 0 ? "disabled" : "")}
        <span class="position">${idx + 1} / ${sequence.length}</span>
        ${action("next", "下一张", "right", "", "square", false, idx === sequence.length - 1 ? "disabled" : "")}
        <b class="modal-title">${esc(short(f))}</b>
      </div>
      <div class="row tight">${action("share", "链接", "share", figRoute(f), "btn share")}${add(f.id, true)}${pin(f.id, true)}${closeButton()}</div>
    </div>
    <div class="detail-body">
      <div class="stage">
        <div class="stage-hint"><span>${material}</span><span>双击缩放 · 可拖动</span></div>
        <div id="view" tabindex="0" aria-label="图片查看"><div id="canvas">${full(f)}</div></div>
        <div class="image-tools">${action("zoomOut", "缩小", "minus", "", "square", false)}<button data-do="fit" id="ratio" title="适应窗口">适应</button>${action("zoomIn", "放大", "plus", "", "square", false)}
          <span class="spacer"></span>${action("fit", "适应", "zoom", "", "btn")}${columnBtn()}${grayBtn()}
        </div>
      </div>
      <aside class="annotation">
        <div class="ref-line">${badge(p)} <span>${esc(short(f))}</span></div>
        <h2>${esc(f.title)}</h2>${tags(f)}
        <div class="annotation-note"><b>画法笔记</b><p>${esc(f.note)}</p></div>
        ${viewerTip(f)}
        <div class="paper-source">
          <h3 lang="en">${esc(p.title)}</h3>
          <p>${esc(p.author)} · ${esc(publication(p))}</p>
          <p>${pdfLabel(f)}${f.printPage ? "　·　论文集印刷页 " + f.printPage : ""}</p>
          ${p.license ? `<p>原文许可　${outside(p.license, sourceLicense(p))} · 裁切与压缩预览</p>` : ""}
          ${f.source ? outside(p.pdf + "#page=" + f.page, "参照原文 PDF 第 " + f.page + " 页") : ""}
          ${p.info ? `<p class="version-note">${esc(p.info)} ${p.infoUrl ? outside(p.infoUrl, "来源") : ""}</p>` : ""}
          <div class="link-row">${outside(online, f.source ? "查看勘误图" : "查看原图页", "btn mainbtn")}${action("cite", "复制出处", "copy", f.id)}</div>
          <div class="link-row"><a class="text-link" href="${paperRoute(p)}">本篇 ${p.figures.length} 张图 ${icon("arrow", 15)}</a>${outside(p.url, "论文主页")}</div>
        </div>
        ${readerGuide(f)}
        <label class="scratch"><b>我的笔记</b><span id="note-status">${ui.notes[f.id] ? "仅保存在本机" : "填写后自动收藏"}</span>
          <textarea rows="3" maxlength="8000" id="note" placeholder="记下想借鉴的布局、图例或标注…">${esc(ui.notes[f.id] || "")}</textarea>
        </label>
        <p class="rights">仅供学习，版权归原作者所有。如有侵权，请${outside(report, "联系删除")}。</p>
      </aside>
    </div>`,
  );
  const im = $("#canvas img"),
    key = f.id;
  im.onload = () => {
    if (ui.current === key) fitImage();
  };
  im.onerror = () => {
    if (ui.current === key) {
      byId("canvas").innerHTML = `<p>预览图暂时不可用。${outside(online, "打开论文页")}</p>`;
    }
  };
  if (im.complete && im.naturalWidth) fitImage();
  drag();
}
export function drawCompare(keys) {
  const figures = keys.map((k) => data.fig.get(k));
  const lesson = [...data.guides, ...(data.plots || [])].find(
    (g) => keys.length === 2 && keys.includes(g.a) && keys.includes(g.b),
  );
  const ex = data.pairs.find((g) => keys.length === 2 && keys[0] === g.a && keys[1] === g.b);
  const tip =
    ex?.question ||
    lesson?.do ||
    guidePrompt(figures) ||
    (figures.some((f) => f.scope === "analysis")
      ? "先核对轴的单位、刻度和基线，再比较图中强调的变化。点任一张图可单独放大。"
      : "先找共同的参照物，再看线型、分组与标注怎样引导视线。点任一张图可单独放大。");
  ui.paired = keys;
  ui.current = "";
  current = null;
  show(
    "comparison",
    "并排对比",
    `<div class="modal-top">
     <b>并排对读 · ${figures.length}</b><div class="row tight">${action("share", "分享", "share", compareRoute(keys), "btn share")}${columnBtn()}${grayBtn()}${closeButton()}</div>
    </div>
    <div class="compare-body"><p class="prompt">${esc(tip)}</p>
      <div class="compare-grid cols-${figures.length}">
        ${figures
          .map(
            (
              f,
            ) => `<article><div class="tile-top"><div class="ref-line">${badge(f.paper)}<span>${esc(short(f))}</span></div>${pin(f.id)}</div>
        <a class="compare-image" href="${figRoute(f)}" aria-label="放大 ${esc(short(f))}">${full(f)}</a>
        <div class="read-more"><h3>${esc(f.title)}</h3><p>${esc(f.note)}</p>${outside(publicPDF(f), pdfLabel(f))} ${f.paper.license ? outside(f.paper.license, sourceLicense(f.paper)) : ""}</div></article>`,
          )
          .join("")}
      </div>
      <p class="rights">仅供学习，版权归原作者所有。如有侵权，请${outside(contact, "联系删除")}。</p>
    </div>`,
  );
}
export function step(delta) {
  if (!current) return;
  const next = data.fig.get(sequence[sequence.indexOf(current.id) + delta]);
  if (!next) return;
  history.replaceState(history.state, "", figRoute(next));
  drawDetail(next, !!history.state?.fromPair);
  document.title = short(next) + " · 系统论文图鉴";
}
function fitImage(cx = 0.5, cy = 0.5, fx = 0.5, fy = 0.5) {
  const vp = byId("view"),
    canvas = byId("canvas"),
    img = $("#canvas img");
  if (!current || !vp || !img?.naturalWidth) return;
  const w = vp.clientWidth,
    h = vp.clientHeight,
    aspect = img.naturalWidth / img.naturalHeight;
  const maxW = ui.narrow ? (85 * 96) / 25.4 : Math.max(img.naturalWidth, 720);
  const width = Math.max(30, Math.min(w - 26, (h - 26) * aspect, maxW) * zoom);
  const height = width / aspect;
  img.style.width = width + "px";
  img.style.height = height + "px";
  canvas.style.width = Math.max(w, width + 26) + "px";
  canvas.style.height = Math.max(h, height + 26) + "px";
  vp.scrollLeft = cx * canvas.offsetWidth - fx * w;
  vp.scrollTop = cy * canvas.offsetHeight - fy * h;
  vp.classList.toggle("large", zoom > 1);
  byId("ratio").textContent = Math.round(zoom * 100) + "%";
}
export function resetZoom() {
  zoom = 1;
  fitImage();
}
export function changeZoom(factor, x = 0.5, y = 0.5) {
  const vp = byId("view"),
    canvas = byId("canvas");
  if (!current || !vp || !canvas) return;
  const a = (vp.scrollLeft + x * vp.clientWidth) / canvas.offsetWidth;
  const b = (vp.scrollTop + y * vp.clientHeight) / canvas.offsetHeight;
  zoom = Math.max(1, Math.min(8, zoom * factor));
  fitImage(a, b, x, y);
}
function drag() {
  const viewport = byId("view");
  let start;
  viewport.onpointerdown = (e) => {
    if (e.pointerType !== "mouse" || zoom <= 1) return;
    viewport.setPointerCapture(e.pointerId);
    start = [e.clientX, e.clientY, viewport.scrollLeft, viewport.scrollTop];
  };
  viewport.onpointermove = (e) => {
    if (!start) return;
    viewport.scrollLeft = start[2] + start[0] - e.clientX;
    viewport.scrollTop = start[3] + start[1] - e.clientY;
  };
  viewport.onpointerup = viewport.onlostpointercapture = () => {
    start = null;
  };
  function at(e, value) {
    const r = viewport.getBoundingClientRect();
    changeZoom(value, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  }
  viewport.ondblclick = (e) => at(e, zoom > 1 ? 1 / zoom : 2);
  viewport.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      at(e, Math.exp(-e.deltaY * 0.006));
    },
    { passive: false },
  );
}
window.addEventListener("resize", () => {
  if (current) fitImage();
});
