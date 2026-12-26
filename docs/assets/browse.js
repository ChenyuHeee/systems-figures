import {
  data,
  ui,
  esc,
  pad,
  norm,
  matches,
  compareOrder,
  figRoute,
  paperRoute,
  label,
} from "./library.js";
import {
  byId,
  $,
  action,
  icon,
  card,
  activateImages,
  thumb,
  grayBtn,
  searchBox,
  intro,
  choose,
  chip,
  badge,
} from "./ui.js";

export const filters = {};
const defaults = {
  q: "",
  scope: "all",
  venue: "",
  year: "",
  topic: "",
  type: "",
  tags: [],
  sort: "",
  page: 1,
};
const allUrl = () => (ui.route === "atlas" ? "#/" : "#/" + ui.route);
function fromParams(params) {
  const st = { ...defaults, tags: [] };
  for (const k of ["q", "scope", "venue", "year", "topic", "type", "sort"])
    if (params.has(k)) st[k] = params.get(k);
  st.tags = [...new Set((params.get("tags") || "").split(",").filter((t) => data.tags.includes(t)))];
  st.page = Math.max(1, parseInt(params.get("p"), 10) || 1);
  if (!["all", "arch", "aux"].includes(st.scope)) st.scope = "all";
  if (!Object.hasOwn(data.roles, st.type)) st.type = "";
  if (ui.route === "papers") Object.assign(st, { tags: [], type: "", scope: "all" });
  Object.assign(filters, st);
}
function syncAddress() {
  const u = new URLSearchParams();
  for (const k of Object.keys(defaults)) {
    const v = filters[k];
    if (k === "tags") {
      if (v.length) u.set("tags", v.join(","));
      continue;
    }
    if (v && v !== defaults[k]) u.set(k === "page" ? "p" : k, v);
  }
  const url = allUrl() + (u.size ? "?" + u : "");
  if (location.hash !== url) history.replaceState(history.state, "", url);
  ui.baseURL = url;
}
const savedItems = () =>
  Array.from(ui.stars)
    .reverse()
    .map((k) => data.fig.get(k))
    .filter(Boolean);
const allItems = () =>
  ui.route === "papers" ? data.papers : ui.route === "saved" ? savedItems() : data.figures;
const paperOf = (item) => (ui.route === "papers" ? item : item.paper);
function accept(item, ignore = "", st = filters) {
  const p = paperOf(item);
  if (ignore !== "venue" && st.venue && p.venue !== st.venue) return false;
  if (ignore !== "year" && st.year && String(p.year) !== st.year) return false;
  if (ignore !== "topic" && st.topic && p.topic !== st.topic) return false;
  if (ui.route === "papers") {
    const name = data.names.get(norm(st.q));
    return (
      !st.q ||
      (name
        ? name === item.id
        : st.q
            .trim()
            .split(/\s+/)
            .every((t) => item.search.includes(norm(t))))
    );
  }
  if (ignore !== "scope" && st.scope !== "all" && item.arch !== (st.scope === "arch")) return false;
  if (ignore !== "scope" && st.type && item.type !== st.type) return false;
  if (ignore !== "tags" && st.tags.some((t) => !item.tags.includes(t))) return false;
  if (!matches(item, st.q, ui.route === "saved")) return false;
  return true;
}
const countBy = (items, field, value) => items.filter((x) => paperOf(x)[field] === value).length;
function sidebar(source) {
  const forPapers = ui.route === "papers";
  const forced = source.filter((item) => accept(item, "venue"));
  const venueOptions = [
    ["", "全部会议"],
    ...data.venues.map((venue) => [venue, venue === "ATC" ? "USENIX ATC" : venue]),
  ];
  const venues = venueOptions
    .map(([id, t]) => {
      const n = id ? countBy(forced, "venue", id) : forced.length;
      return `<button data-do="venue" data-value="${esc(id)}" aria-pressed="${filters.venue === id}"><span>${esc(t)}</span><small>${n}</small></button>`;
    })
    .join("");
  const roles = Object.entries(data.roles).filter(
    ([code]) => filters.scope === "all" || "ASB".includes(code) === (filters.scope === "arch"),
  );
  const subjects = choose("topic", data.topics, "全部主题", filters.topic);
  const years = choose("year", data.years, "所有年份", filters.year);
  const pool = source.filter((x) => accept(x, "tags"));
  const techniques = forPapers
    ? ""
    : data.tags
        .map((t) => {
          const active = filters.tags.includes(t);
          const n = pool.filter(
            (f) => f.tags.includes(t) && filters.tags.every((a) => f.tags.includes(a)),
          ).length;
          return `<button data-do="tag" data-value="${esc(t)}" aria-pressed="${active}" title="${esc(t)} · ${n} 张">${esc(t)}</button>`;
        })
        .join("");
  const reset = action("reset", "重置", "reset", "", "text-link compact");
  return `<div class="rail-heading"><h2>筛选</h2>${reset}${action("filtersClose", "关闭筛选", "close", "", "square phone", false)}</div>
    <section><h3>会议</h3><div class="venues">${venues}</div></section>
    <section class="select-group"><h3>分类</h3>${years}${subjects}${forPapers ? "" : choose("type", roles, "全部图类", filters.type)}</section>
    ${forPapers ? "" : `<section><h3>画法 <span>可多选</span></h3><div class="tech">${techniques}</div></section>`}
    <div class="mobile-apply">${action("filtersClose", "查看结果", "", "", "btn mainbtn")}</div>`;
}
function paperRow(p) {
  return `<a class="paper-row" href="${paperRoute(p)}">
    <span class="paper-thumb">${thumb(p.first)}</span>
    <div class="paper-meta"><div>${badge(p)} <strong>${esc(p.name)}</strong></div>
      <p lang="en">${esc(p.title)}</p><small>${esc(p.author)} · ${esc(p.topic)}</small>
    </div>
    <span class="paper-pick"><b>${p.figures.length} 张</b><small>先看 ${esc(label(p.first))}</small></span>${icon("right", 19)}</a>`;
}
function paginate(page, total) {
  if (total <= 1) return "";
  const pages = [];
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - page) < 2)
      pages.push(
        `<button data-do="page" data-value="${n}" ${n === page ? 'aria-current="page"' : ""}>${n}</button>`,
      );
    else if (!pages.at(-1)?.includes("…")) pages.push("<span>…</span>");
  }
  return `<div class="pagination" aria-label="切换结果页">${action("page", "上一页", "left", page - 1, "square", false, page === 1 ? "disabled" : "")}${pages.join("")}${action("page", "下一页", "right", page + 1, "square", false, page === total ? "disabled" : "")}</div>`;
}
function empty() {
  if (ui.route === "saved" && !ui.stars.size) {
    return `<div class="empty">${icon("mark", 34)}<h2>把想再读的图收藏在这里</h2><p>点卡片右上角的书签，或在大图旁写下自己的笔记。</p><a class="btn mainbtn" href="#/">浏览图集</a></div>`;
  }
  return `<div class="empty"><h2>没有符合条件的结果</h2><p>试试清除筛选，或换一个系统名和图号。</p>${action("reset", "清除筛选", "reset", "", "btn")}</div>`;
}
function toolbar(list, count) {
  const isPaper = ui.route === "papers";
  const options = [
    ["", ui.route === "saved" ? "最近收藏" : isPaper ? "目录顺序" : "推荐顺序"],
    ["year", "会议年份"],
    ["name", "论文简称"],
  ];
  if (ui.route !== "saved") options.push(["recent", "最近收录"]);
  if (!isPaper && ui.route !== "saved") options.push(["sequence", "论文顺序"]);
  const qualified = list.filter((f) => accept(f, "scope"));
  const tabs = isPaper
    ? `<b>找到 ${count} 篇论文</b>`
    : `<div class="segments">${[
        ["all", "全部"],
        ["arch", "架构图"],
        ["aux", "辅助图"],
      ]
        .map(([v, n]) => {
          const size =
            v === "all" ? qualified.length : qualified.filter((f) => f.arch === (v === "arch")).length;
          return `<button data-do="scope" data-value="${v}" aria-pressed="${filters.scope === v}">${n} <span>${size}</span></button>`;
        })
        .join("")}</div>`;
  const active =
    filters.tags.length + ["year", "topic", "venue", "type"].filter((k) => filters[k]).length;
  const toggle = action(
    "filtersOpen",
    "筛选" + (active ? " " + active : ""),
    "filter",
    "",
    "btn filter-btn",
  );
  return `<div class="tools">${tabs}<div class="tool-actions">${toggle}${grayBtn()}${choose("sort", options, "排序", filters.sort, true)}</div></div>`;
}
function applied(count) {
  const chips = [];
  for (const [key, value] of [
    ["venue", filters.venue],
    ["year", filters.year],
    ["type", data.roles[filters.type]],
    ["topic", filters.topic],
  ]) {
    if (value)
      chips.push(
        `<button data-do="drop" data-value="${key}">${esc(value)} ${icon("close", 13)}</button>`,
      );
  }
  for (const t of filters.tags)
    chips.push(`<button data-do="tag" data-value="${esc(t)}">${esc(t)} ${icon("close", 13)}</button>`);
  if (!chips.length && !filters.q) return "";
  return `<div class="applied"><span>共 ${count} ${ui.route === "papers" ? "篇" : "张"}</span>${chips.join("")}${action("reset", "清除全部", "", "", "text-link compact")}</div>`;
}
function showResults() {
  const source = allItems(),
    isPaper = ui.route === "papers";
  const results = source.filter((x) => accept(x));
  if (isPaper) {
    if (filters.sort === "year") results.sort((a, b) => b.year - a.year);
    if (filters.sort === "recent") results.sort((a, b) => (b.added || "").localeCompare(a.added || ""));
    if (filters.sort === "name") results.sort((a, b) => a.name.localeCompare(b.name, "en"));
  } else if (filters.sort || ui.route !== "saved")
    results.sort((a, b) => compareOrder(a, b, filters.sort));
  const perPage = isPaper ? 20 : 24;
  ui.visible = results.map((item) => (isPaper ? item.first.id : item.id));
  const total = Math.max(1, Math.ceil(results.length / perPage));
  filters.page = Math.min(filters.page, total);
  const page = results.slice((filters.page - 1) * perPage, filters.page * perPage);
  const html = isPaper
    ? `<div class="paper-list">${page.map(paperRow).join("")}</div>`
    : `<div class="grid">${page.map(card).join("")}</div>`;
  const side = byId("rail"),
    scroll = side.scrollTop;
  side.innerHTML = sidebar(source);
  side.scrollTop = scroll;
  byId("toolbar").innerHTML = toolbar(source, results.length) + applied(results.length);
  byId("result-count").textContent = "共 " + results.length + (isPaper ? " 篇论文" : " 张图");
  byId("feed").innerHTML = page.length ? html + paginate(filters.page, total) : empty();
  activateImages();
}
export function renderBrowse(params) {
  fromParams(params);
  const title =
    ui.route === "papers" ? "论文目录" : ui.route === "saved" ? "我的收藏" : "系统论文架构图鉴";
  const counts = `<b>${data.venues.length}</b> 个会议 <i>·</i> <b>${data.papers.length}</b> 篇论文 <i>·</i> <b>${data.figures.length}</b> 张图`;
  const explanation =
    ui.route === "papers"
      ? counts + " <i>·</i> 每篇标出一张推荐图"
      : ui.route === "saved"
        ? "收藏和笔记只保存在当前浏览器，可以导出 Markdown。"
        : counts;
  const hint =
    ui.route === "papers"
      ? "搜索论文、作者或研究主题"
      : ui.route === "saved"
        ? "搜索收藏和个人笔记"
        : "搜索论文、关键词或图号";
  byId("main").innerHTML =
    intro(title, explanation, searchBox(filters.q, hint)) +
    (ui.route === "saved" && ui.stars.size
      ? `<div class="saved-tools">${action("md", "导出 Markdown", "download", "", "btn mainbtn")}</div>`
      : "") +
    `<div class="layout"><div id="shade" data-do="filtersClose"></div><aside aria-label="筛选条件" id="rail"></aside>
    <section class="right-pane"><div id="toolbar"></div><div class="sr" role="status" id="result-count"></div><div id="feed"></div></section></div>`;
  showResults();
  return title;
}
export function modify(key, value, move = true) {
  if (key === "reset") {
    Object.assign(filters, defaults, { tags: [] });
    byId("query").value = "";
  } else if (key === "tag") {
    if (filters.tags.includes(value)) filters.tags = filters.tags.filter((t) => t !== value);
    else filters.tags.push(value);
  } else if (key === "drop") {
    if (Object.hasOwn(defaults, value)) filters[value] = defaults[value];
  } else if (key === "page") filters.page = Number(value);
  else if (Object.hasOwn(defaults, key)) {
    filters[key] = value;
    if (key === "scope") filters.type = "";
  }
  if (key !== "page") filters.page = 1;
  showResults();
  syncAddress();
  if (move && !document.body.classList.contains("drawer")) window.scrollTo(0, 0);
}
