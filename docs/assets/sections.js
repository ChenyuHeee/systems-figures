import {
  data,
  ui,
  esc,
  pad,
  short,
  publication,
  figRoute,
  paperRoute,
  compareRoute,
  academic,
  publicPDF,
  bundle,
  repository,
  contact,
} from "./library.js";
import {
  action,
  icon,
  pin,
  add,
  card,
  previewURL,
  activateImages,
  thumb,
  grayBtn,
  byId,
  chip,
  badge,
  intro,
  outside,
} from "./ui.js";

export function navPath(name, title) {
  return `<a href="${name}" class="text-link">${icon("left")}${esc(title)}</a>`;
}
export function renderPaper(id) {
  const p = data.paper.get(id);
  if (!p) return missing();
  const pos = data.papers.indexOf(p);
  const prev = data.papers[pos - 1],
    next = data.papers[pos + 1];
  const cards = p.figures.map(card).join("");
  const first = p.first;
  ui.visible = p.figures.map((f) => f.id);
  const countInfo = p.count
    ? `<p class="meta">原文共有 ${p.count} 个编号图${p.figures.some((f) => !f.n) ? "，另录一张无编号图" : ""}。本页收录 ${p.arch} 张架构图和 ${p.figures.length - p.arch} 张辅助图。</p>`
    : `<p class="meta">本篇选读 ${p.figures.length} 张图。</p>`;
  byId("main").innerHTML = `<div class="breadcrumbs">${navPath("#/papers", "论文目录")}<div class="row">
    ${prev ? `<a class="text-link" href="${paperRoute(prev)}">上一篇</a>` : ""}
    ${next ? `<a class="text-link" href="${paperRoute(next)}">下一篇</a>` : ""}</div></div>
    <article class="paper-info">
      <div class="row">${badge(p)}${chip(p.topic)}</div>
      <h1>${esc(p.name)}</h1><h2 lang="en">${esc(p.title)}</h2>
      <p>${esc(p.author)} <span>·</span> ${esc(publication(p))}</p>
      ${p.info ? `<p class="correction">${esc(p.info)} ${p.infoUrl ? outside(p.infoUrl, "版本说明") : ""}</p>` : ""}
      <div class="row">${outside(p.url, "论文主页", "btn")}${outside(p.pdf, "论文 PDF", "btn")}${p.doi ? outside("https://doi.org/" + p.doi, "DOI", "btn") : ""}
      ${action("paperlink", "复制链接", "share", p.id)}${grayBtn()}</div>
    </article>
    <div class="paper-summary">${countInfo}<a href="${figRoute(first)}" class="text-link">建议先看 · ${esc(first.title)} ${icon("arrow")}</a></div>
    <div class="grid full-width">${cards}</div>`;
  activateImages();
  return p.name;
}
const lessonUrl = (guide) => "#/lessons/" + guide.slug;
function lessonExample(f, note) {
  return `<article class="reading">${card(f)}<p>${esc(note)}</p></article>`;
}
export function renderLesson(slug) {
  const g = slug ? data.guides.find((x) => x.slug === slug) : data.guides[0];
  if (!g) return missing();
  const idx = data.guides.indexOf(g),
    prev = data.guides[idx - 1],
    next = data.guides[idx + 1];
  const files = "./templates/" + pad(g.id) + "-" + g.slug;
  const nav = data.guides
    .map(
      (t) =>
        `<a href="${lessonUrl(t)}" ${t === g ? 'aria-current="page"' : ""}><span>${pad(t.id)}</span>${esc(t.label)}</a>`,
    )
    .join("");
  ui.visible = [g.a, g.b];
  byId("main").innerHTML = `<div class="lesson-layout">
    <aside class="chapters"><b>画法与模板</b><div id="lesson-menu">${nav}</div>
    <a class="btn mainbtn" download href="${bundle}">${icon("download")} 下载 draw.io 全套</a></aside>
    <article class="lesson">
      <div class="eyebrow">画法 ${pad(g.id)} / ${esc(g.label)}</div>
      <h1>${esc(g.title)}</h1><p class="lead">${esc(g.lead)}</p>
      <div class="twoup">${lessonExample(data.fig.get(g.a), g.left)}${lessonExample(data.fig.get(g.b), g.right)}</div>
      <div class="lesson-bar"><a class="btn" href="${compareRoute(ui.visible)}">${icon("compare")} 并排放大</a>${grayBtn()}${action("share", "分享这组", "share", lessonUrl(g))}</div>
      <div class="tips"><p><b>动笔</b><span>${esc(g.do)}</span></p><p><b>自检</b><span>${esc(g.watch)}</span></p></div>
      <section class="demo">
        <div><div class="eyebrow">原创示例 / 虚构缓存系统</div>
        <h2>${esc(g.sample)}</h2><p>${esc(g.exercise)}</p>
        <div class="row">${[
          ["svg", "SVG"],
          ["tex", "TikZ"],
          ["pdf", "PDF"],
        ]
          .map(
            ([ext, text]) =>
              `<a href="${files}.${ext}" download class="btn">${icon("download", 16)}${text}</a>`,
          )
          .join("")}</div></div>
        <a href="${files}.svg" target="_blank" rel="noopener noreferrer" title="打开 SVG 查看原尺寸"><img class="paper-image" src="${files}.svg" alt="${esc(g.exercise)}"></a>
      </section>
      <p class="lesson-footnote">示意图中的数值与时间仅供练习。单张 PDF 的原宽约 84.7 mm，修改源文件后请按论文栏宽检查。</p>
      <div class="between">${prev ? navPath(lessonUrl(prev), prev.label) : navPath("#/", "图集")}<a class="text-link" href="${next ? lessonUrl(next) : "#/pairs"}">${next ? esc(next.label) : "跨会对读"}${icon("right")}</a></div>
    </article>
  </div>`;
  const active = byId("lesson-menu").querySelector('[aria-current="page"]');
  if (active && innerWidth <= 960)
    active.parentElement.scrollLeft = Math.max(0, active.offsetLeft - 12);
  activateImages();
  return g.label;
}
function oneSide(f) {
  return `<a class="pair-preview" href="${figRoute(f)}">
    <div class="pair-label">${badge(f.paper)}<b>${esc(short(f))}</b></div>
    <div class="pair-art">${thumb(f)}</div><h3>${esc(f.title)}</h3>
  </a>`;
}
export function renderPairs(venue) {
  const venues = [...new Set(data.pairs.map((item) => data.fig.get(item.a).paper.venue))];
  const rows = data.pairs.filter((r) => !venue || data.fig.get(r.a).paper.venue === venue);
  if (!rows.length) return missing();
  ui.visible = rows.flatMap((x) => [x.a, x.b]);
  const tabs = ["", ...venues]
    .map(
      (v) =>
        `<a href="#/pairs${v ? "/" + v : ""}" ${v === venue ? 'aria-current="page"' : ""}>${esc(v || "全部")}</a>`,
    )
    .join("");
  byId("main").innerHTML =
    intro("跨会对读", `每次看两张图，从同一个问题出发。共 ${data.pairs.length} 组。`, grayBtn()) +
    `<div class="pair-nav">${tabs}</div><div class="paired">${rows
      .map((row) => {
        const a = data.fig.get(row.a),
          b = data.fig.get(row.b),
          idx = data.pairs.indexOf(row) + 1;
        return `<section class="pair-set"><div class="pair-info"><div class="eyebrow">对读 ${pad(idx)} / ${esc(a.tags[0])}</div>
     <h2>${esc(a.paper.name)} × ${esc(b.paper.name)}</h2><p>${esc(row.question)}</p>
     <a class="btn" href="${compareRoute([row.a, row.b])}">${icon("compare")} 并排放大</a></div>
     ${oneSide(a)}${oneSide(b)}</section>`;
      })
      .join("")}</div>`;
  activateImages();
  return "跨会对读";
}
export function about() {
  const fast = data.figures.filter((f) => f.paper.volume === "fast26");
  const arch = fast.filter((f) => f.arch).length;
  const ranges = Object.entries(data.roles)
    .map(([k, v]) => `<li>${esc(v)}　<b>${fast.filter((f) => f.type === k).length}</b></li>`)
    .join("");
  byId("main").innerHTML = `<article class="explainer">${navPath("#/", "回到图集")}
    <h1>收录说明</h1>
    <p>这里收集系统研究论文中值得学习的结构、路径、布局和时序图。先看一张图要求读者回答什么，再把布局、线型和标注方式用到自己的设计中。</p>
    <h2>收录范围</h2>
    <p>本次整理以 ${outside("https://www.usenix.org/conference/fast26/technical-sessions", "FAST ’26")} 的 44 篇论文为起点，核对 686 个编号图，另补 HARE §2.3 的无编号示意。多幅子图按一个图号计算，优先保留完整组合。共选 ${arch} 张架构相关图和 ${fast.length - arch} 张辅助图。DPAS 和 LESS 两篇只收辅助图。</p>
    <ul class="counts">${ranges}</ul>
    <p>其余会议为选读。中文标题、类型、画法标签和解读为本站整理。图的类型按主要用途选一项，画法可以多选。时间图会保留在辅助类，若兼做系统总览则可能归入架构类。</p>
    <h2>读图与引用</h2>
    <p>网页展示压缩后的学习预览。图号和 PDF 页按链接内的文件核对，可能包括单篇封面。如果阅读器没有自动跳转，请按详情中列出的 PDF 页定位。McQueen 的正式引用标题按 ${outside("https://www.usenix.org/system/files/fast26_errata_baron.pdf", "USENIX 勘误")} 更正为 ACOS。GFS、PipeDream 和 vLLM 使用公开作者版，vLLM 采用 arXiv:2309.06180v1。</p>
    <p>本站论文图片仅供学习，版权归原作者所有。如有侵权，请${outside(contact, "联系删除")}。反馈时请提供论文题目、图号或页面链接，无需在公开讨论区填写私人联系方式。</p>
    <h2>怎样用这份图集</h2>
    <p>使用 <kbd>/</kbd> 搜索，例如 “MlsDisk 图5” 或 “KV Cache”。点击图片进入大图，按 <kbd>←</kbd> 或 <kbd>→</kbd> 切换，<kbd>+</kbd> 和 <kbd>−</kbd> 缩放，<kbd>Esc</kbd> 返回。用卡片上的对比按钮选 2–5 张图，可以跨页选择。</p>
    <p>用“单栏”按 CSS 85 mm 限制图宽，用“灰度”检查配色。最终尺寸以论文 PDF 为准。可以直接复制单张图、对比组或画法练习的链接。收藏和文字笔记保存在浏览器的本地存储中，请在清理浏览器前导出 Markdown。</p>
    <p>如果你已有本机的离线图集、图片素材包或按原文件名存放的单图，可在当前标签页临时载入更高分辨率的图片。此功能不向服务器上传文件，刷新即清除。</p>
    <div class="row">${action("import", "本机载入原图", "upload")}${outside(repository, "项目仓库", "btn")}</div>
    <p class="meta">最近收录更新　${esc(data.updated)}</p>
  </article>`;
  return "收录说明";
}
export function missing() {
  byId("main").innerHTML =
    `<section class="empty"><h1>没有找到这个条目</h1><p>它可能已更新或移除，请到图集搜索论文题目或图号。</p><a class="btn mainbtn" href="#/">打开图集</a></section>`;
  return "未找到条目";
}
