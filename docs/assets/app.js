import {
  data,
  ui,
  esc,
  short,
  publication,
  publicPDF,
  pdfLabel,
  academic,
  linkTo,
  paperRoute,
  compareRoute,
  loadLibrary,
  putStore,
} from "./library.js";
import {
  byId,
  $,
  $$,
  action,
  icon,
  add,
  pin,
  activateImages,
  toast,
  downloadable,
  copy,
} from "./ui.js";
import { renderPlots } from "./plots.js";
import { renderGuide } from "./guide.js";
import { exportIndex } from "./exports.js";
import { filters, modify, renderBrowse } from "./browse.js";
import { renderPaper, renderLesson, renderPairs, about, missing } from "./sections.js";
import {
  activeViewer,
  drawDetail,
  drawCompare,
  dismiss,
  step,
  changeZoom,
  resetZoom,
} from "./viewer.js";

const main = byId("main");
const rootTitle = "系统论文图鉴";
const base = "Systems Figures";
const browseRoutes = ["atlas", "papers", "saved"];
let pendingFilter = 0;
function updatePrefs() {
  document.body.classList.toggle("gray-mode", ui.gray);
  document.body.classList.toggle("column-mode", ui.narrow);
  $$('[data-do="gray"]').forEach((el) => el.setAttribute("aria-pressed", String(ui.gray)));
  $$('[data-do="narrow"]').forEach((el) => el.setAttribute("aria-pressed", String(ui.narrow)));
  byId("fav-count").textContent = ui.stars.size;
}
function updateTile(id) {
  for (const el of $$('[data-do="save"], .pick[data-do="pick"]')) {
    if (el.dataset.value !== id) continue;
    const render = el.dataset.do === "save" ? pin : add;
    el.outerHTML = render(id, el.classList.contains("btn"));
  }
  byId("fav-count").textContent = ui.stars.size;
}
function save(id, force = false) {
  if (!data.fig.has(id)) return;
  if (ui.stars.has(id) && !force) {
    ui.stars.delete(id);
    toast(ui.notes[id] ? "已取消收藏，原有笔记仍保留" : "已取消收藏");
  } else {
    ui.stars.add(id);
    if (!force) toast("已添加到收藏");
  }
  if (!putStore("saved", [...ui.stars])) toast("本机存储不可用，请在关闭页面前导出笔记");
  updateTile(id);
  if (ui.route === "saved" && !activeViewer()) route(true);
}
function changeNote(input) {
  const id = ui.current;
  if (!id) return;
  const t = input.value;
  if (t.trim()) {
    ui.notes[id] = t;
    if (!ui.stars.has(id)) save(id, true);
  } else delete ui.notes[id];
  byId("note-status").textContent = putStore("notes", ui.notes)
    ? "已保存到本机"
    : "暂存本页，请导出笔记";
}
function exportNotes() {
  const md = [
    "# 系统论文读图笔记",
    "",
    "共 " + ui.stars.size + " 张图。原图权利归原作者所有。",
    "",
  ];
  for (const id of [...ui.stars].reverse()) {
    const f = data.fig.get(id),
      p = f.paper;
    md.push(
      "## " + short(f) + "　" + f.title,
      "",
      "**" + f.role + "**　" + f.facets.join(" · "),
      "",
      f.note,
      "",
    );
    if (ui.notes[id])
      md.push(
        "### 我的笔记",
        "",
        ...ui.notes[id].split("\n").map((t) => "> " + t.replace(/</g, "&lt;")),
        "",
      );
    md.push(
      p.author +
        " · [" +
        p.title +
        "](" +
        p.url +
        ") · " +
        publication(p) +
        " · [" +
        pdfLabel(f) +
        "](" +
        publicPDF(f) +
        ")" +
        (p.license ? " · [许可](" + p.license + ")" : "") +
        " · [返回图集](" +
        linkTo("#/figure/" + id) +
        ")",
      "",
    );
  }
  const url = URL.createObjectURL(
    new Blob([md.join("\n")], { type: "text/markdown;charset=utf-8" }),
  );
  downloadable("系统论文读图笔记.md", url);
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function refreshTray() {
  const n = ui.tray.length,
    panel = byId("tray");
  panel.hidden = n === 0;
  document.body.classList.toggle("has-tray", n > 0);
  panel.innerHTML = n
    ? `<div class="tray-list">${ui.tray.map((k) => `<button data-do="pick" data-value="${esc(k)}" aria-label="移除 ${esc(short(data.fig.get(k)))}">${esc(short(data.fig.get(k)))} ${icon("close", 15)}</button>`).join("")}</div>
    <div class="row no-wrap">${action("clearTray", "清空", "", "", "text-link")}${action("compare", n < 2 ? "再选一张" : "并排对比 " + n, "compare", "", "btn mainbtn", true, n < 2 ? "disabled" : "")}</div>`
    : "";
}
function togglePicked(id) {
  if (!data.fig.has(id)) return;
  if (ui.tray.includes(id)) ui.tray = ui.tray.filter((key) => key !== id);
  else if (ui.tray.length === 5) {
    toast("最多选择 5 张图");
    return;
  } else ui.tray.push(id);
  updateTile(id);
  refreshTray();
  if (activeViewer())
    toast(ui.tray.includes(id) ? "已选入对比栏，返回图集即可比较" : "已从对比栏移除");
}
function clearTray() {
  const ids = ui.tray;
  ui.tray = [];
  ids.forEach(updateTile);
  refreshTray();
}
function drawer(open) {
  document.body.classList.toggle("drawer", open);
  if (!open) return;
  $("#rail .phone")?.focus({ preventScroll: true });
}
function setActive(view) {
  for (const el of $$("[data-nav]")) {
    if (el.dataset.nav === (view === "paper" ? "papers" : view === "plots" ? "lessons" : view))
      el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  }
}
function renderBase(hash) {
  const [path, query = ""] = hash.slice(2).split("?");
  const [raw, ...parts] = path.split("/");
  const view = raw || "atlas",
    argument = parts.join("/");
  ui.baseURL = hash;
  ui.route = view;
  ui.visible = [];
  setActive(view);
  let title;
  if (browseRoutes.includes(view)) title = renderBrowse(new URLSearchParams(query));
  else if (view === "paper") title = renderPaper(argument, new URLSearchParams(query));
  else if (view === "guide") title = renderGuide(argument);
  else if (view === "lessons") title = renderLesson(argument);
  else if (view === "plots") title = renderPlots(argument, new URLSearchParams(query));
  else if (view === "pairs") title = renderPairs(argument, new URLSearchParams(query));
  else if (view === "about") title = about();
  else title = missing();
  document.title = title === rootTitle ? rootTitle + " · " + base : title + " · " + rootTitle;
  ui.baseTitle = document.title;
  updatePrefs();
}
function route(force = false) {
  clearTimeout(pendingFilter);
  drawer(false);
  const hash = location.hash.startsWith("#/") ? location.hash : "#/";
  const isModal = hash.startsWith("#/figure/") || hash.startsWith("#/compare/");
  if (isModal) {
    if (!ui.baseURL) {
      // A shared deep link should only fetch the figure(s) being read.
      main.replaceChildren();
      ui.visible = [];
      updatePrefs();
    }
    const arg = hash.slice(hash.indexOf("/", 2) + 1);
    if (hash.startsWith("#/figure/") && data.fig.has(arg)) {
      const f = data.fig.get(arg);
      drawDetail(f, !!history.state?.fromPair);
      document.title = short(f) + " · " + rootTitle;
      return;
    }
    const ids = [...new Set(arg.split(","))];
    if (
      hash.startsWith("#/compare/") &&
      ids.length >= 2 &&
      ids.length <= 5 &&
      ids.every((k) => data.fig.has(k))
    ) {
      drawCompare(ids);
      document.title = "并排对读 · " + rootTitle;
      return;
    }
    if (activeViewer()) dismiss();
    ui.baseURL = "";
    ui.route = "";
    missing();
    return;
  }
  const wasOpen = activeViewer();
  if (wasOpen) dismiss();
  if (!force && wasOpen && ui.baseURL === hash && ui.route !== "saved") {
    document.title = ui.baseTitle;
    updatePrefs();
    return;
  }
  const y = scrollY;
  renderBase(hash);
  const top = force || (wasOpen && ui.route === "saved") ? y : history.state?.scroll || 0;
  window.scrollTo(0, top);
}
function navigate(hash) {
  if (hash === "#main") {
    main.focus();
    return;
  }
  if (!hash.startsWith("#/")) return;
  const overlay = hash.startsWith("#/figure/") || hash.startsWith("#/compare/");
  const isPair = location.hash.startsWith("#/compare/");
  if (!activeViewer()) history.replaceState({ ...history.state, scroll: scrollY }, "");
  if (location.hash !== hash) {
    history.pushState({ overlay, fromPair: overlay && isPair }, "", hash);
    route();
  } else {
    history.replaceState({ ...history.state, scroll: 0 }, "");
    route();
  }
}
function closeViewer() {
  if (history.state?.overlay && history.length > 1) {
    history.back();
    return;
  }
  history.replaceState({}, "", ui.baseURL || "#/");
  route();
}
const run = (cmd, v) => {
  switch (cmd) {
    case "save":
      save(v);
      break;
    case "pick":
      togglePicked(v);
      break;
    case "clearTray":
      clearTray();
      break;
    case "compare":
      if (ui.tray.length >= 2) navigate(compareRoute(ui.tray));
      break;
    case "filtersOpen":
      drawer(true);
      break;
    case "filtersClose":
      drawer(false);
      break;
    case "reset":
      clearTimeout(pendingFilter);
      modify(cmd, v);
      break;
    case "tag":
    case "scope":
    case "venue":
    case "drop":
    case "page":
      modify(cmd, v);
      break;
    case "csv": {
      const field = byId("query");
      if (field && field.value !== filters.q) {
        clearTimeout(pendingFilter);
        modify("q", field.value, false);
      }
      exportIndex();
      break;
    }
    case "md":
      exportNotes();
      break;
    case "top":
      window.scrollTo({ top: 0, behavior: "smooth" });
      break;
    case "close":
      closeViewer();
      break;
    case "gray":
      ui.gray = !ui.gray;
      putStore("gray", ui.gray);
      updatePrefs();
      break;
    case "narrow":
      ui.narrow = !ui.narrow;
      updatePrefs();
      resetZoom();
      break;
    case "prev":
      step(-1);
      break;
    case "next":
      step(1);
      break;
    case "zoomIn":
      changeZoom(1.4);
      break;
    case "zoomOut":
      changeZoom(1 / 1.4);
      break;
    case "fit":
      ui.narrow = false;
      updatePrefs();
      resetZoom();
      break;
    case "cite":
      copy(academic(data.fig.get(v)));
      break;
    case "share":
      copy(linkTo(v));
      break;
    case "paperlink":
      copy(linkTo(paperRoute(data.paper.get(v))));
      break;
    case "import":
      import("./local.js")
        .then((m) => m.openImport())
        .catch(() => toast("组件暂未载入，请联网后重试"));
      break;
  }
};
function bind() {
  history.scrollRestoration = "manual";
  if (!location.hash) history.replaceState({}, "", location.href);
  window.addEventListener("popstate", () => route());
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (link && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      navigate(link.getAttribute("href"));
      return;
    }
    const btn = e.target.closest("[data-do]");
    if (btn && !btn.disabled) run(btn.dataset.do, btn.dataset.value || "");
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "query") {
      clearTimeout(pendingFilter);
      const value = e.target.value;
      pendingFilter = setTimeout(() => modify("q", value, false), 80);
    }
    if (e.target.id === "note") changeNote(e.target);
  });
  document.addEventListener("change", (e) => {
    if (!e.target.dataset.field) return;
    modify(e.target.dataset.field, e.target.value);
  });
  const panel = byId("viewer");
  panel.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeViewer();
  });
  panel.addEventListener("click", (e) => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
      closeViewer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("drawer")) {
      drawer(false);
      return;
    }
    if (
      e.isComposing ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
      byId("importer").open
    )
      return;
    if (e.key === "/" && !panel.open && byId("query")) {
      e.preventDefault();
      byId("query").focus();
      return;
    }
    if (panel.open && ui.current) {
      const cmd = {
        ArrowLeft: "prev",
        ArrowRight: "next",
        "+": "zoomIn",
        "=": "zoomIn",
        "-": "zoomOut",
        0: "fit",
      }[e.key];
      if (cmd) {
        e.preventDefault();
        run(cmd, "");
      }
    }
  });
  addEventListener(
    "scroll",
    () => {
      byId("top").hidden = scrollY < 620;
    },
    { passive: true },
  );
}
try {
  await loadLibrary();
  bind();
  route();
} catch (err) {
  main.innerHTML = `<section class="empty"><h1>暂时无法加载图集</h1><p>${location.protocol === "file:" ? "本项目需要通过 HTTP 读取本地数据。请通过 GitHub Pages 访问，或按 README 在本地预览。" : "请检查连接后重新载入。"} </p>
   ${location.protocol === "file:" ? '<a class="btn mainbtn" href="https://chenyuheee.github.io/systems-figures/">打开在线图集</a>' : '<button id="retry-gallery" class="btn mainbtn" type="button">重新载入</button>'}</section>`;
  byId("retry-gallery")?.addEventListener("click", () => location.reload());
  console.error(err);
}
