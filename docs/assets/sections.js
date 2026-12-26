import {
  data,
  ui,
  esc,
  pad,
  short,
  label,
  publication,
  figRoute,
  paperRoute,
  compareRoute,
  academic,
  publicPDF,
  bundle,
  repository,
  contact,
  categoryCounts,
  sourceLicense,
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
export function renderPaper(id, params) {
  const p = data.paper.get(id);
  if (!p) return missing();
  const pos = data.papers.indexOf(p);
  const prev = data.papers[pos - 1],
    next = data.papers[pos + 1];
  const activeScope = params.get("scope");
  const filtered = p.figures.filter((f) => f.scope === activeScope);
  const figures = filtered.length ? filtered : p.figures;
  const cards = figures.map(card).join("");
  const first = figures.includes(p.first) ? p.first : figures[0];
  ui.visible = figures.map((f) => f.id);
  const groups = [["all", "全部", p.figures.length], ...p.counts].filter((item) => item[2]);
  const jump = groups
    .map(
      ([k, t, n]) =>
        `<a href="${paperRoute(p)}${k === "all" ? "" : "?scope=" + k}" ${k === (filtered.length ? activeScope : "all") ? 'aria-current="page"' : ""}>${esc(t)} <span>${n}</span></a>`,
    )
    .join("");
  const countInfo = `<div class="paper-categories" aria-label="按图类查看">${jump}</div>`;
  byId("main").innerHTML =
    `<div class="breadcrumbs">${navPath("#/papers", "论文目录")}<div class="row">
    ${prev ? `<a class="text-link" href="${paperRoute(prev)}">上一篇</a>` : ""}
    ${next ? `<a class="text-link" href="${paperRoute(next)}">下一篇</a>` : ""}</div></div>
    <article class="paper-info">
      <div class="row">${badge(p)}${chip(p.topic)}</div>
      <h1>${esc(p.name)}</h1><h2 lang="en">${esc(p.title)}</h2>
      <p>${esc(p.author)} <span>·</span> ${esc(publication(p))} ${p.license ? ` <span>·</span> ${outside(p.license, sourceLicense(p))} · 原图裁切与压缩预览` : ""}</p>
      ${p.authors?.length > 2 ? `<details class="authors"><summary>全部作者 · ${p.authors.length}</summary><p>${esc(p.authors.join(", "))}</p></details>` : ""}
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
export function lessonSwitch(plots = false) {
  return `<nav class="lesson-switch" aria-label="练习类型">
    <a href="#/lessons" ${plots ? "" : 'aria-current="page"'}>架构图</a>
    <a href="#/plots" ${plots ? 'aria-current="page"' : ""}>性能图</a>
  </nav>`;
}
export function lessonExample(f, note) {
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
    <aside class="chapters">${lessonSwitch()}<div id="lesson-menu">${nav}</div>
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
      <div class="between">${prev ? navPath(lessonUrl(prev), prev.label) : navPath("#/", "图集")}<a class="text-link" href="${next ? lessonUrl(next) : "#/pairs"}">${next ? esc(next.label) : "图表对读"}${icon("right")}</a></div>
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
export function renderPairs(venue, params) {
  const group = params.get("scope") || "";
  const topic = params.get("topic") || "";
  const involved = (r, v) => !v || [r.a, r.b].some((k) => data.fig.get(k).paper.venue === v);
  const scope = (r) =>
    r.scope ||
    ([r.a, r.b].some((k) => data.fig.get(k).scope === "analysis") ? "analysis" : "design");
  const available = data.pairs.filter((r) => !group || group === scope(r));
  const venues = data.venues.filter((v) => available.some((r) => involved(r, v)));
  const list = available.filter((r) => involved(r, venue));
  const rows = list.filter((r) => !topic || topic === r.label);
  if (!rows.length) return missing();
  ui.visible = [...new Set(rows.flatMap((x) => [x.a, x.b]))];
  function path(v, s, t = "") {
    const q = new URLSearchParams();
    if (s) q.set("scope", s);
    if (t) q.set("topic", t);
    return "#/pairs" + (v ? "/" + v : "") + (q.size ? "?" + q : "");
  }
  const groups = [
    ["", "全部"],
    ["analysis", "性能分析"],
    ["design", "结构与流程"],
  ]
    .map(([key, label]) => {
      if (key && !data.pairs.some((r) => scope(r) === key)) return "";
      const v = data.pairs.some((r) => (!key || scope(r) === key) && involved(r, venue))
        ? venue
        : "";
      return `<a href="${esc(path(v, key))}" ${key === group ? 'aria-current="page"' : ""}>${label}</a>`;
    })
    .join("");
  const tabs = ["", ...venues]
    .map(
      (v) =>
        `<a href="${esc(path(v, group))}" ${v === venue ? 'aria-current="page"' : ""}>${esc(v || "所有会议")}</a>`,
    )
    .join("");
  const topics = [...new Set(list.map((r) => r.label).filter(Boolean))];
  const chooser = topics.length
    ? `<select id="pair-issue" aria-label="按问题筛选"><option value="">全部问题 · ${list.length} 组</option>${topics.map((t) => `<option ${topic === t ? "selected" : ""} value="${esc(t)}">${esc(t)}</option>`).join("")}</select>`
    : "";
  byId("main").innerHTML =
    intro("图表对读", `一个问题，两张图。共 ${data.pairs.length} 组。`, grayBtn()) +
    `<div class="pair-filters">
    <nav class="pair-nav" aria-label="学习方向">${groups}</nav>
    <nav class="pair-nav" aria-label="涉及会议">${tabs}</nav>
    ${chooser}</div><div class="paired">${rows
      .map((row) => {
        const a = data.fig.get(row.a),
          b = data.fig.get(row.b),
          idx = data.pairs.indexOf(row) + 1;
        return `<section class="pair-set"><div class="pair-info"><div class="eyebrow">对读 ${pad(idx)} / ${esc(row.label || a.tags[0] || a.forms[0] || a.role)}</div>
     <h2>${esc(a.paper.name)}${a.paper === b.paper ? ` · ${esc(label(a))} 与 ${esc(label(b))}` : ` × ${esc(b.paper.name)}`}</h2><p>${esc(row.question)}</p>
     <a class="btn" href="${compareRoute([row.a, row.b])}">${icon("compare")} 并排放大</a></div>
     ${oneSide(a)}${oneSide(b)}</section>`;
      })
      .join("")}</div>`;
  activateImages();
  byId("pair-issue")?.addEventListener("change", (e) => {
    location.hash = path(venue, group, e.target.value);
  });
  return topic || "图表对读";
}
export function about() {
  const ranges = Object.entries(data.roles)
    .map(
      ([k, v]) => `<li>${esc(v)}　<b>${data.figures.filter((f) => f.type === k).length}</b></li>`,
    )
    .join("");
  const volumes = Object.entries(data.sources || {})
    .map(([volume, source]) => {
      const ps = data.papers.filter((p) => p.volume === volume);
      if (!ps.length) return "";
      const first = ps[0];
      const figures = ps.flatMap((p) => p.figures);
      const href = "#/?venue=" + first.venue + "&year=" + first.year;
      return `<li><a href="${esc(href)}">${esc(first.conf)}</a><span>${ps.length} 篇 · ${figures.length} 张</span><a href="${esc(href)}&amp;scope=analysis">分析图 ${figures.filter((f) => f.scope === "analysis").length} 张</a>${outside(source, "会议目录")}</li>`;
    })
    .join("");
  const other = data.papers.filter((p) => !data.sources?.[p.volume]);
  byId("main").innerHTML = `<article class="explainer">${navPath("#/", "回到图集")}
    <h1>收录说明</h1>
    <p>这里记录系统论文怎样画系统、呈现测量和说明结论。先选一个需要回答的问题，再比较作者如何安排布局、图例、坐标、误差与参照线。每张图有单独的中文画法笔记和原文页。</p>
    <h2>收录范围</h2>
    <p>目前收录 ${data.papers.length} 篇论文、${data.figures.length} 张图。下列会议按整届论文收录。</p>
    <ul class="volumes">${volumes}</ul>
    ${other.length ? `<p>其他届次按论文选读，收录 ${other.length} 篇、${other.reduce((s, p) => s + p.figures.length, 0)} 张。${other.every((p) => p.complete) ? "这些论文的编号图也已全部收录。" : ""}</p>` : ""}
    <p>统计单位是原文独立编号的 Figure，包括附录和以图编号的伪代码、表格、照片等。多幅子图按一个图号保留在一起。单独以 Table、Algorithm 或 Listing 编号的内容不计入。另收录少量在正文中单独展示的无编号图，卡片会标出所在章节。</p>
    <ul class="counts">${ranges}</ul>
    <p>每张图按主要用途归入一类。架构图包括系统总图、子系统与接口、背景与对照。辅助图包括路径与流程、布局与映射、时序与状态。性能分析也覆盖工作负载、统计分布和实测数据。示例与实物包含代码、公式、界面等。混合图可以兼有多种画法、图表形式和分析主题。</p>
    <p>中文标题和读图笔记由本站整理，专注于画法。跨论文比较时，请先确认实验条件、指标定义、单位和坐标起点。各篇论文的测量值不能直接横向排名。</p>
    <h2>读图与引用</h2>
    <p>网页展示压缩后的学习预览。图号和 PDF 页按链接内的文件核对，可能包括单篇封面。原图已裁去页边与主图注并压缩，请回到论文核对图注、方法与结论。如果阅读器没有自动跳转，请按详情中列出的 PDF 页定位。McQueen 的正式引用标题按 ${outside("https://www.usenix.org/system/files/fast26_errata_baron.pdf", "USENIX 勘误")} 更正为 ACOS。GFS、PipeDream 和 vLLM 使用公开作者版，vLLM 采用 arXiv:2309.06180v1。</p>
    <p>本站论文图片仅供学习，版权归原作者所有。如有侵权，请${outside(contact, "联系删除")}。反馈时请提供论文题目、图号或页面链接，无需在公开讨论区填写私人联系方式。</p>
    <h2>怎样用这份图集</h2>
    <p>打开选图指南，按<a href="#/guide">图表形式</a>、<a href="#/guide/aims">分析问题</a>或<a href="#/guide/tags">结构画法</a>找论文例图，点击“同类”浏览同一标签下的全部图片。在单图页展开“选图指南”，还能把当前图与指南例图并排对读。</p>
    <p>在图集或论文目录中筛选后，点击“导出 CSV”可保存所有命中的条目。表格保留当前排序、图鉴链接和出处，不含个人笔记。要带上自己的笔记，请在收藏页导出 Markdown。</p>
    <p>使用 <kbd>/</kbd> 搜索，例如 “MlsDisk 图5” 、“KV Cache” 或 “P99”。点击图片进入大图，按 <kbd>←</kbd> 或 <kbd>→</kbd> 切换，<kbd>+</kbd> 和 <kbd>−</kbd> 缩放，<kbd>Esc</kbd> 返回。用卡片上的对比按钮选 2–5 张图，可以跨页选择。</p>
    <p>用“单栏”按 CSS 85 mm 限制图宽，用“灰度”检查配色。最终尺寸以论文 PDF 为准。可以直接复制单张图、对比组或画法练习的链接。收藏和文字笔记保存在浏览器的本地存储中，请在清理浏览器前导出 Markdown。</p>
    <p>在<a href="#/lessons">架构图练习</a>中可以下载 draw.io、SVG、TikZ 和 PDF。<a href="#/plots">性能图练习</a>用同一份虚构数据比较两种画法，每组提供自测题、示例 CSV 和独立 Python 脚本。练习中的数值与论文实验无关。</p>
    <p>如果你已有本机的首批离线图集、图片素材包或按原文件名存放的单图，可在当前标签页临时载入更高分辨率的图片。此功能不向服务器上传文件，刷新即清除。</p>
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
