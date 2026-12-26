// The public catalog is plain JSON. New volumes and papers need no code changes.
export const repository = "https://github.com/ChenyuHeee/systems-figures";
export const contact = repository + "/issues/new?template=copyright.yml";
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
export const norm = (text) =>
  String(text ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s·./_–—’'‑-]+/gu, "");
export const pad = (n) => String(n).padStart(2, "0");
export const label = (f) => f.label || `Fig. ${f.n}`;
export const short = (f) => `${f.paper.name} · ${label(f)}`;
export const publication = (p) =>
  `${p.venue === "ATC" ? "USENIX ATC" : p.venue} ’${String(p.year).slice(-2)}`;
export const academic = (f) =>
  `${f.paper.author}, “${f.paper.title}”, ${publication(f.paper)}, ${label(f)}${f.printPage ? ", p. " + f.printPage : ""}. ${f.paper.url}`;
export const publicPDF = (f) => f.paper.pdf.split("#")[0] + "#page=" + f.page;
export const figRoute = (f) => "#/figure/" + f.id;
export const paperRoute = (p) => "#/paper/" + p.id;
export const compareRoute = (keys) => "#/compare/" + keys.join(",");
export const linkTo = (route) => new URL(route, location.href).href;
export const external = (url) => (/^https:\/\/[^\s<>"]+$/i.test(String(url)) ? esc(url) : "#");
export const bundle = "./templates/System-Figures.drawio";
export const media = (f, thumbnail = false) =>
  "./img/" + f.paper.id + "/" + f.n + (thumbnail ? "-sm" : "") + ".webp";
export const noteStore = "systems-figures.v1.";
export const data = {
  papers: [],
  figures: [],
  paper: new Map(),
  fig: new Map(),
  names: new Map(),
  local: new Map(),
};
export function readStore(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(noteStore + name)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function putStore(name, obj) {
  try {
    localStorage.setItem(noteStore + name, JSON.stringify(obj));
    return true;
  } catch {
    return false;
  }
}
export const ui = {
  gray: !!readStore("gray", false),
  narrow: false,
  stars: new Set(),
  notes: readStore("notes", {}),
  tray: [],
  visible: [],
  route: "",
  current: "",
};
export async function getJSON(path) {
  const response = await fetch("./data/" + path + ".json");
  if (!response.ok) throw new Error(path + " 的请求状态为 " + response.status);
  return response.json();
}
export async function loadLibrary() {
  const catalog = await getJSON("catalog");
  Object.assign(data, catalog);
  const volumes = await Promise.all(catalog.volumes.map(getJSON));
  const ranked = new Map(catalog.featured.map((id, i) => [id, i]));
  const collator = new Intl.Collator(["zh-CN", "en"], { numeric: true, sensitivity: "base" });
  for (const [idx, volume] of volumes.entries()) {
    const { year, venue } = volume;
    const key = catalog.volumes[idx];
    for (const entry of volume.papers) {
      const p = { ...entry, year, venue, volume: key, id: key + "-" + entry.key };
      p.conf = publication(p);
      p.search = norm(
        [p.name, p.key, p.title, p.author, p.venue, p.year, p.conf, p.topic, p.keywords, p.doi].join(
          " ",
        ),
      );
      data.paper.set(p.id, p);
      for (const name of [p.name, ...p.name.split(" / "), p.key]) {
        const value = norm(name);
        if (value)
          data.names.set(value, data.names.has(value) && data.names.get(value) !== p.id ? null : p.id);
      }
      for (const f of p.figures) {
        f.paper = p;
        f.id = p.id + "/" + f.n;
        f.arch = "ASB".includes(f.type);
        f.role = catalog.roles[f.type];
        f.position = data.figures.length;
        f.rank = ranked.get(f.id) ?? 1000 + 10000 * "ASBFDT".indexOf(f.type) + f.position;
        f.search = norm(
          [
            p.search,
            f.title,
            f.note,
            f.role,
            f.tags.join(" "),
            label(f),
            f.type === "A" ? "architecture overview 系统架构总览" : "",
            f.tags.includes("路径区分") ? "数据流 控制流" : "",
            f.tags.includes("分区边界") ? "跨域 分区" : "",
            f.tags.includes("局部放大") ? "细节 局部" : "",
            f.n ? "图" + f.n : "无编号图",
          ].join(" "),
        );
        data.fig.set(f.id, f);
        data.figures.push(f);
      }
      p.first = p.figures.find((f) => f.n === p.pick) || p.figures[0];
      p.arch = p.figures.filter((f) => f.arch).length;
      data.papers.push(p);
    }
  }
  data.topics = [...new Set(data.papers.map((p) => p.topic))].sort(collator.compare);
  data.venues = [...new Set(data.papers.map((p) => p.venue))].sort(
    (a, b) =>
      data.figures.filter((f) => f.paper.venue === b).length -
      data.figures.filter((f) => f.paper.venue === a).length,
  );
  data.years = [...new Set(data.papers.map((p) => p.year))].sort((a, b) => b - a);
  const keys = readStore("saved", []);
  ui.stars = new Set((Array.isArray(keys) ? keys : []).filter((k) => data.fig.has(k)));
  if (!ui.notes || Array.isArray(ui.notes) || typeof ui.notes !== "object") ui.notes = {};
}
export function matches(f, query, withNotes = false) {
  let q = query.normalize("NFKC").trim();
  if (!q) return true;
  const match = q.match(/(?:fig(?:ure)?\.?|图|#)\s*(\d{1,3})(?!\d)/i);
  if (match) {
    if (f.n !== Number(match[1])) return false;
    q = q.replace(match[0], " ");
  }
  const id = data.names.get(norm(q));
  if (id && !withNotes) return f.paper.id === id;
  const hay = f.search + (withNotes ? norm(ui.notes[f.id]) : "");
  return q
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => hay.includes(norm(term)));
}
export function compareOrder(a, b, mode) {
  if (mode === "recent")
    return (b.paper.added || "").localeCompare(a.paper.added || "") || a.position - b.position;
  if (mode === "sequence") return a.position - b.position;
  if (mode === "year") return b.paper.year - a.paper.year || a.position - b.position;
  if (mode === "name") return a.paper.name.localeCompare(b.paper.name, "en") || a.n - b.n;
  return a.rank - b.rank;
}
