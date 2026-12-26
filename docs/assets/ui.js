import { esc, ui, data, label, short, figRoute, external, media, facetRoute } from "./library.js";
const ico = {
  book: '<path d="M3 5c4-2 6-2 9 0 3-2 5-2 9 0v14c-4-1.5-6-1.5-9 .5-3-2-5-2-9-.5zM12 5v14"/>',
  filter:
    '<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
  share:
    '<path d="M10 14a4.9 4.9 0 0 0 7.3-.2l2.6-2.6A5 5 0 0 0 13 4.1l-2.2 2.2m3.2 3.7a5 5 0 0 0-7.3.2L4.1 13a5 5 0 0 0 7.1 7.1l2.1-2.2"/>',
  column: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M8 4v16m8-16v16"/>',
  upload: '<path d="M12 17V3m-5 5 5-5 5 5M4 15v6h16v-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  expand: '<path d="m3 9 6-6M3 3h6v6m12 6-6 6m6 0h-6v-6"/>',
  mark: '<path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  tick: '<path d="m5 12 4.5 5L19 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="10" cy="10" r="6.7"/><path d="m15.5 15.5 5 5"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  ext: '<path d="M14 4h6v6m0-6L9 15m10 0v5H4V5h5"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="1.7"/><path d="M15 5V3H4v12h1"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4.5m0 3h.01"/>',
  gray: '<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3v18a9 9 0 1 1 0-18Z"/>',
  compare:
    '<rect x="2.5" y="5" width="8" height="14" rx="1"/><rect x="13.5" y="5" width="8" height="14" rx="1"/>',
  reset: '<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>',
  zoom: '<path d="M3 9V3h6M3 15v6h6m6 0h6v-6M15 3h6v6"/>',
};
export const icon = (s, z = 18) =>
  `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ico[s]}</svg>`;

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
export const byId = (id) => document.getElementById(id);
export const action = (
  name,
  caption,
  symbol = "",
  arg = "",
  cls = "btn",
  show = true,
  options = "",
) =>
  `<button type="button" class="${cls}" data-do="${name}" data-value="${esc(arg)}" title="${esc(caption)}" aria-label="${esc(caption)}" ${options}>${symbol ? icon(symbol) : ""}${show ? "<span>" + esc(caption) + "</span>" : ""}</button>`;
export const outside = (url, t, cls = "text-link", ic = "ext") =>
  `<a class="${cls}" href="${external(url)}" target="_blank" rel="noopener noreferrer">${esc(t)}${ic ? icon(ic, 15) : ""}</a>`;
export const grayBtn = () =>
  action("gray", "灰度", "gray", "", "btn gray", true, `aria-pressed="${ui.gray}"`);
export const columnBtn = () =>
  action("narrow", "单栏", "column", "", "btn narrow", true, `aria-pressed="${ui.narrow}"`);
export const pin = (id, show = false) =>
  action(
    "save",
    ui.stars.has(id) ? "已收藏" : "收藏",
    "mark",
    id,
    (show ? "btn" : "square") + " save",
    show,
    `aria-pressed="${ui.stars.has(id)}"`,
  );
export const add = (id, show = false) =>
  action(
    "pick",
    ui.tray.includes(id) ? "移出对比" : "加入对比",
    ui.tray.includes(id) ? "tick" : "compare",
    id,
    (show ? "btn" : "square") + " pick",
    show,
    `aria-pressed="${ui.tray.includes(id)}"`,
  );
export const badge = (p, showYear = true) =>
  `<span class="conf" data-conf="${esc(p.venue)}">${esc(showYear ? p.conf : p.venue)}</span>`;
export const previewURL = (f, small = false) => (!small && data.local.get(f.id)) || media(f, small);
export const full = (f) =>
  `<img class="paper-image" src="${previewURL(f)}" alt="${esc(short(f) + "　" + f.title)}" draggable="false">`;
export const thumb = (f) =>
  `<img class="paper-image pending" decoding="async" data-thumb="${esc(f.id)}" alt="${esc(short(f) + " " + f.title)}">`;
const observer =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (arr) => {
          for (const item of arr)
            if (item.isIntersecting) {
              const im = item.target;
              observer.unobserve(im);
              const f = data.fig.get(im.dataset.thumb);
              if (f && im.isConnected) loadImage(im, f);
            }
        },
        { rootMargin: "160px 0px" },
      )
    : null;
function loadImage(im, f) {
  im.onload = () => im.classList.remove("pending");
  im.onerror = () => {
    im.classList.remove("pending");
    if (!im.dataset.retried) {
      im.dataset.retried = "yes";
      im.src = previewURL(f);
    }
  };
  im.src = previewURL(f, true);
  im.dataset.loaded = "yes";
}
export function activateImages() {
  observer?.disconnect();
  for (const im of $$("img[data-thumb]")) {
    if (im.dataset.loaded === "yes") continue;
    if (observer) observer.observe(im);
    else loadImage(im, data.fig.get(im.dataset.thumb));
  }
}
export function updateImages() {
  for (const im of $$("img[data-thumb]")) {
    delete im.dataset.loaded;
    if (!im.src?.startsWith("blob:")) continue;
    im.removeAttribute("src");
  }
  activateImages();
}
export const chip = (t, cls = "") => `<span class="chip ${cls}">${esc(t)}</span>`;
export const closeButton = () => action("close", "关闭窗口", "close", "", "square close", false);
function roleChip(f) {
  return chip(
    f.role,
    { arch: "main", aux: "support", analysis: "analysis", example: "example" }[f.scope] + "-tag",
  );
}
export const tags = (f) => {
  const chips = [
    ["tags", f.tags],
    ["form", f.forms],
    ["aim", f.aims],
  ].flatMap(([key, items]) =>
    items.map(
      (t) =>
        `<a title="查看所有「${esc(t)}」" href="${esc(facetRoute(key, t))}" class="chip">${esc(t)}</a>`,
    ),
  );
  return `<div class="tags">${roleChip(f)}${chips.join("")}</div>`;
};
function cardTags(f) {
  const chosen = f.tags.length ? f.tags.slice(0, 2) : [f.forms[0], f.aims[0]];
  return `<div class="tags">${roleChip(f)}${[...new Set(chosen)]
    .filter((t) => t && t !== f.role)
    .map((t) => chip(t))
    .join("")}</div>`;
}
export function card(f) {
  const { paper: p, id } = f;
  return `<article class="tile" data-key="${esc(id)}">
    <div class="tile-top">
      <a href="#/paper/${p.id}" class="paper-link" title="查看 ${esc(p.name)} 论文">${badge(p)}<b>${esc(p.name)}</b></a>
      <div class="tile-actions">${add(id)}${pin(id)}</div>
    </div>
    <a href="${figRoute(f)}" class="tile-open" aria-label="阅读 ${esc(short(f) + " " + f.title)}">
      <div class="art">${thumb(f)}</div>
      <div class="tile-desc">
        <div class="title-line"><h3>${esc(f.title)}</h3><span class="number">${esc(label(f))}</span></div>
        ${cardTags(f)}
      </div>
    </a>
    ${ui.route === "saved" && ui.notes[id] ? '<p class="saved-note">' + esc(ui.notes[id]) + "</p>" : ""}
  </article>`;
}
export function searchBox(value = "", hint = "搜索论文、组件、画法或图号") {
  return `<label class="search">${icon("search", 21)}<input autocomplete="off" type="search" aria-label="搜索" id="query" value="${esc(value)}" placeholder="${esc(hint)}"><kbd>/</kbd></label>`;
}
export function choose(key, labels, title, value, skip = false) {
  const values = labels.map((x) => (Array.isArray(x) ? x : [x, x]));
  const opts = values
    .map(
      ([v, text, disabled]) =>
        `<option value="${esc(v)}" ${disabled ? "disabled" : ""} ${String(v) === String(value) ? "selected" : ""}>${esc(text)}</option>`,
    )
    .join("");
  return `<select class="${!skip && value ? "chosen" : ""}" aria-label="${esc(title)}" data-field="${key}">${skip ? "" : '<option value="">' + esc(title) + "</option>"}${opts}</select>`;
}
export const intro = (title, text = "", right = "") =>
  `<section class="intro"><div class="intro-title"><h1>${esc(title)}</h1>${text ? "<p>" + text + "</p>" : ""}</div>${right}</section>`;
export function toast(text) {
  const target = $("dialog#importer[open]") || $("dialog#viewer[open]") || document.body;
  let el = $(":scope>.toast", target);
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.role = "status";
    target.append(el);
  }
  el.textContent = text;
  el.hidden = false;
  clearTimeout(el.timer);
  el.timer = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}
export function downloadable(name, href) {
  const link = document.createElement("a");
  link.download = name;
  link.href = href;
  document.body.append(link);
  link.click();
  link.remove();
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("已复制到剪贴板");
    return;
  } catch {}
  const area = document.createElement("textarea");
  area.value = text;
  area.style.cssText = "position:fixed;opacity:0;top:0;left:0";
  ($("dialog[open]") || document.body).append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {}
  area.remove();
  if (ok) toast("已复制到剪贴板");
  else window.prompt("复制下方内容", text);
}
