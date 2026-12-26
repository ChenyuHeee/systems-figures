import { data, ui, esc, pad, compareRoute } from "./library.js";
import { byId, action, icon, grayBtn, activateImages, copy } from "./ui.js";
import { lessonExample, lessonSwitch, navPath, missing } from "./sections.js";

const exerciseLink = (item, variant = 0) =>
  "#/plots/" + item.slug + (variant ? "?view=" + item.views[variant].key : "");
const downloadLink = (path, label) =>
  `<a class="btn" href="${path}" download>${icon("download", 15)}${esc(label)}</a>`;

export function renderPlots(slug, params) {
  const lessons = data.plots || [];
  const g = slug ? lessons.find((item) => item.slug === slug) : lessons[0];
  if (!g) return missing();
  const i = lessons.indexOf(g);
  const prev = lessons[i - 1],
    next = lessons[i + 1];
  const folder = "./templates/plots/" + g.slug + "/" + g.slug;
  const choices = g.views
    .map(
      (v, j) =>
        `<button type="button" aria-controls="plot-sample" data-variant="${j}">${esc(v.name)}</button>`,
    )
    .join("");
  const nav = lessons
    .map(
      (item) =>
        `<a href="${exerciseLink(item)}" ${item === g ? 'aria-current="page"' : ""}><span>${pad(item.id)}</span>${esc(item.label)}</a>`,
    )
    .join("");
  const command = `python3 ${g.slug}.py --input ${g.slug}.csv --output plots`;
  const more = "#/?scope=analysis&aim=" + encodeURIComponent(g.aim);
  ui.visible = [g.a, g.b];
  byId("main").innerHTML = `<div class="lesson-layout">
    <aside class="chapters">
      ${lessonSwitch(true)}
      <div id="lesson-menu">${nav}</div>
      <a class="btn mainbtn" download href="./templates/plots/Performance-Figures.zip">${icon("download")} 下载全部练习</a>
    </aside>
    <article class="lesson plot-lesson">
      <div class="eyebrow">性能图 ${pad(g.id)} / ${esc(g.label)}</div>
      <h1>${esc(g.title)}</h1>
      <p class="lead">${esc(g.lead)}</p>
      <section class="plot-lab" aria-label="同一组数据的两种画法">
        <div class="plot-controls">
          <div class="plot-switch" role="group" aria-label="切换画法">${choices}</div>
          <span class="meta">虚构数据 · 单栏 85 mm</span>
        </div>
        <div class="plot-body">
          <figure id="plot-sample" aria-live="polite"></figure>
          <div class="plot-explain">
            <div class="eyebrow">怎么读</div>
            <p id="plot-note" aria-live="polite"></p>
            <div class="quiz">
              <b>${esc(g.ask)}</b>
              <details><summary><span>查看答案</span><span>收起答案</span></summary><p>${esc(g.answer)}</p></details>
            </div>
          </div>
        </div>
        <div class="plot-tools">
          <div class="row">
            ${downloadLink(folder + ".py", "Python")}
            ${downloadLink(folder + ".csv", "CSV")}
            <div id="plot-downloads" class="row"></div>
          </div>
          <div class="row">${grayBtn()}${action("share", "分享这幅", "share", exerciseLink(g))}</div>
        </div>
      </section>
      <details class="plot-command">
        <summary>怎样换成自己的数据？</summary>
        <p>使用 Python 3.10 或更新版本。下载 Python 脚本和 CSV，放进同一文件夹。安装依赖后在该目录运行下方命令。</p>
        <div class="cmd-box"><pre><code>python3 -m pip install "matplotlib&gt;=3.8" numpy
${esc(command)}</code></pre><button class="btn" id="copy-run" type="button">${icon("copy", 16)} 复制</button></div>
        <p>保留列名和单位，替换 CSV 中的示例值，再运行第二行。两种画法都会保存为 SVG 和 PDF，输出在 plots 目录。省略 <code>--input</code> 即可使用脚本内的虚构数据，<code>--width-mm</code> 可调整图宽。</p>
      </details>
      <div class="tips"><p><b>动笔</b><span>${esc(g.do)}</span></p><p><b>自检</b><span>${esc(g.watch)}</span></p></div>
      <div class="plot-references"><h2>回到论文看画法</h2><a class="text-link" href="${esc(more)}">更多${esc(g.aim)}图${icon("right")}</a></div>
      <div class="twoup">${lessonExample(data.fig.get(g.a), g.left)}${lessonExample(data.fig.get(g.b), g.right)}</div>
      <div class="lesson-bar"><a class="btn" href="${compareRoute(ui.visible)}">${icon("compare")} 并排放大</a><a class="btn" href="#/pairs?scope=analysis">${icon("book")} 性能图对读</a></div>
      ${g.related?.length ? `<nav class="study-more" aria-label="相关对读"><b>继续对读</b>${g.related
        .map((topic) => `<a class="text-link" href="#/pairs?topic=${encodeURIComponent(topic)}">${esc(topic)}${icon("right", 15)}</a>`)
        .join("")}</nav>` : ""}
      <div class="between">${prev ? navPath(exerciseLink(prev), prev.label) : navPath("#/lessons", "架构图练习")}<a class="text-link" href="${next ? exerciseLink(next) : "#/?scope=analysis"}">${next ? esc(next.label) : "全部分析图"}${icon("right")}</a></div>
    </article>
  </div>`;
  const root = byId("main");
  const buttons = [...root.querySelectorAll("[data-variant]")];
  const share = root.querySelector('[data-do="share"]');
  function setView(j, updateURL) {
    const item = g.views[j];
    const base = folder + "-" + item.key;
    buttons.forEach((button, idx) => button.setAttribute("aria-pressed", String(j === idx)));
    byId("plot-sample").innerHTML =
      `<a href="${base}.svg" target="_blank" rel="noopener noreferrer" title="打开矢量图"><img class="paper-image" src="${base}.svg" alt="${esc(g.label + " · " + item.name + "。" + item.note)}"></a>`;
    byId("plot-note").textContent = item.note;
    byId("plot-downloads").innerHTML =
      downloadLink(base + ".svg", "SVG") + downloadLink(base + ".pdf", "PDF");
    share.dataset.value = exerciseLink(g, j);
    if (updateURL) {
      ui.baseURL = share.dataset.value;
      history.replaceState({ ...history.state, scroll: scrollY }, "", ui.baseURL);
    }
  }
  buttons.forEach((button, j) => button.addEventListener("click", () => setView(j, true)));
  setView(
    Math.max(
      0,
      g.views.findIndex((item) => item.key === params.get("view")),
    ),
    false,
  );
  byId("copy-run").addEventListener("click", () =>
    copy(root.querySelector(".cmd-box code").textContent),
  );
  const active = byId("lesson-menu").querySelector('[aria-current="page"]');
  if (active && innerWidth <= 960)
    active.parentElement.scrollLeft = Math.max(0, active.offsetLeft - 12);
  activateImages();
  return g.label + " · 性能图练习";
}
