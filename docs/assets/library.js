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
    .replace(/[\s·./_–—’'‐‑-]+/gu, "");
export const pad = (n) => String(n).padStart(2, "0");
export const label = (f) => f.label || `Fig. ${f.n}`;
export const short = (f) => `${f.paper.name} · ${label(f)}`;
export const publication = (p) =>
  `${p.venue === "ATC" ? "USENIX ATC" : p.venue} ’${String(p.year).slice(-2)}`;
export const academic = (f) =>
  `${f.paper.author}, “${f.paper.title}”, ${publication(f.paper)}, ${label(f)}${f.printPage ? ", p. " + f.printPage : ""}. ${f.paper.url}${f.source ? " · 勘误 " + f.source : ""}${f.paper.license ? " · " + sourceLicense(f.paper) + " " + f.paper.license : ""}`;
export const publicPDF = (f) =>
  (f.source || f.paper.pdf).split("#")[0] + "#page=" + (f.sourcePage || f.page);
export const pdfLabel = (f) =>
  f.source ? `勘误 PDF 第 ${f.sourcePage} 页` : `原文 PDF 第 ${f.page} 页`;
export const scopeOf = (type) =>
  "ASB".includes(type)
    ? "arch"
    : "FDT".includes(type)
      ? "aux"
      : type === "P"
        ? "analysis"
        : "example";
export const categories = {
  arch: "架构图",
  analysis: "性能分析",
  aux: "辅助图",
  example: "示例与实物",
};
export const categoryCounts = (items) =>
  Object.entries(categories).map(([key, title]) => [
    key,
    title,
    items.reduce((n, f) => n + (f.scope === key), 0),
  ]);
export const facetRoute = (k, v) => "#/?" + new URLSearchParams([[k, v]]);
export function sourceLicense(p) {
  if (!p.license) return "";
  if (p.license === "https://creativecommons.org/licenses/by/4.0/") return "CC BY 4.0";
  if (p.license === "https://creativecommons.org/licenses/by-nc-nd/4.0/") return "CC BY-NC-ND 4.0";
  return "原文许可";
}
const synonyms = {
  折线图: "line chart 曲线 趋势图",
  柱状与条形图: "柱状图 条形图 分组柱状图 bar chart",
  堆叠图: "stacked 堆叠柱 分段",
  "CDF/CCDF": "CDF CCDF 累积分布 分布函数 累计分布",
  尾延迟: "tail latency 长尾 尾部延迟 高分位 P99",
  延迟与耗时: "latency 时延 时间 runtime",
  吞吐与带宽: "吞吐量 throughput bandwidth",
  热力图: "heatmap 热图",
  瀑布图: "waterfall chart 瀑布",
  矩形树图: "treemap 矩形树 树状面积图",
  雷达图: "雷达 蛛网图 radar spider",
  集合关系图: "维恩 韦恩 欧拉图 交集 Venn Euler UpSet",
  饼图与环形图: "pie chart donut 饼图 环形图",
  面积图: "area chart 填充",
  代码与日志: "logs 源码 伪代码",
  散点图: "scatter 点云",
  箱线与小提琴图: "boxplot 箱线图 箱型图 盒须图 violin 小提琴图",
  直方与密度图: "histogram 直方图 概率密度",
  点图与区间图: "error bar 误差棒 误差条",
  开销与分解: "breakdown 分解图 开销分析",
  扩展性: "scaling scalability 可扩展性",
  消融实验: "ablation 消融",
  参数敏感性: "sensitivity 敏感度",
  权衡关系: "tradeoff 折中 取舍",
  成本与能耗: "cost energy 功耗",
  资源利用: "utilization 利用率",
  负载特征: "workload 工作负载",
  生产观测: "实测 生产环境 trace 轨迹",
  质量与准确性: "accuracy 精度 准确率",
  时序泳道: "泳道图 时间线 时序图",
  甘特与时间线: "时间轴 甘特图 gantt timeline",
  拓扑与副本: "topology 拓扑图",
  并排对照: "对比",
  分层堆叠: "层次结构 分层图",
};
const lookupWords = new Map(Object.entries(synonyms).map(([k, v]) => [k, norm(v)]));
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
  const url = "./data/" + path + ".json";
  for (let attempt = 0; attempt < 3; attempt++) {
    let response;
    try {
      response = await fetch(url, { cache: attempt ? "reload" : "default" });
      if (response.ok) return await response.json();
      throw new Error(path + " 的请求状态为 " + response.status);
    } catch (error) {
      if (
        location.protocol === "file:" ||
        attempt === 2 ||
        (response && response.status >= 400 && response.status < 500 && response.status !== 408)
      ) {
        throw error;
      }
      await new Promise((done) => setTimeout(done, 250 * (attempt + 1)));
    }
  }
}
export async function loadLibrary() {
  const catalog = await getJSON("catalog");
  Object.assign(data, catalog);
  const volumes = await Promise.all(catalog.volumes.map(getJSON));
  data.volumeMax = Math.max(...volumes.map((x) => x.papers.length));
  const ranked = new Map(catalog.featured.map((id, i) => [id, i]));
  const collator = new Intl.Collator(["zh-CN", "en"], { numeric: true, sensitivity: "base" });
  for (const [idx, volume] of volumes.entries()) {
    const { year, venue } = volume;
    const key = catalog.volumes[idx];
    for (const [paperIndex, entry] of volume.papers.entries()) {
      const p = { ...entry, year, venue, volume: key, id: key + "-" + entry.key };
      p.conf = publication(p);
      p.search = norm(
        [
          p.name,
          p.key,
          p.title,
          p.author,
          ...(p.authors || []),
          p.venue,
          p.year,
          p.conf,
          p.topic,
          p.keywords,
          p.doi,
        ].join(" "),
      );
      data.paper.set(p.id, p);
      for (const name of [p.name, ...p.name.split(" / "), p.key]) {
        const value = norm(name);
        if (value)
          data.names.set(
            value,
            data.names.has(value) && data.names.get(value) !== p.id ? null : p.id,
          );
      }
      for (const [figureIndex, f] of p.figures.entries()) {
        f.paper = p;
        f.id = p.id + "/" + f.n;
        f.scope = scopeOf(f.type);
        f.arch = f.scope === "arch";
        f.role = catalog.roles[f.type];
        f.position = data.figures.length;
        f.tags ??= [];
        f.forms ??= [];
        f.aims ??= [];
        f.facets = [...f.tags, ...f.forms, ...f.aims];
        // Rotate through papers and volumes before showing a second figure from the same paper.
        const round = f.n === p.pick ? 0 : figureIndex + 1;
        f.rank =
          ranked.get(f.id) ??
          catalog.featured.length + (round * data.volumeMax + paperIndex) * volumes.length + idx;
        f.number = !f.n ? "0" : norm(label(f).replace(/^fig(?:ure)?[. ]*/i, ""));
        f.aliases = [f.number];
        if (f.label && /^\d+[a-z]/i.test(f.number)) {
          f.aliases.push(
            String(f.n),
            ...Array.from(f.number.replace(/^\d+/, ""), (letter) => f.n + letter),
          );
        }
        f.search =
          p.search +
          norm(
            [
              f.title,
              f.note,
              f.role,
              categories[f.scope],
              f.facets.join(" "),
              f.facets.map((t) => lookupWords.get(t) || "").join(" "),
              label(f),
              f.type === "A" ? "architecture overview 系统架构总览" : "",
              f.tags.includes("路径区分") ? "数据流 控制流" : "",
              f.tags.includes("分区边界") ? "跨域 分区" : "",
              f.tags.includes("局部放大") ? "细节 局部" : "",
              f.n ? "图" + f.number : "无编号图",
            ].join(" "),
          );
        data.fig.set(f.id, f);
        data.figures.push(f);
      }
      p.first = p.figures.find((f) => f.n === p.pick) || p.figures[0];
      p.counts = categoryCounts(p.figures);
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
// A conference typed by itself has the same meaning in the atlas and directory.
let lastVenueQuery, venueMatch;
export function conferenceMatches(paper, query) {
  if (lastVenueQuery !== query) {
    lastVenueQuery = query;
    const text = norm(query);
    const name = data.venues.find((v) => text.startsWith(v.toLowerCase()));
    const digits = name && text.slice(name.length);
    venueMatch = name && /^(?:\d{2}|20\d{2})?$/.test(digits)
      ? { name, year: digits.slice(-2) }
      : null;
  }
  if (!venueMatch) return null;
  return paper.venue === venueMatch.name && String(paper.year).endsWith(venueMatch.year);
}
let lastQuery, compiled;
export function matches(f, query, withNotes = false) {
  if (!query) return true;
  if (lastQuery !== query) {
    lastQuery = query;
    let q = query.normalize("NFKC").trim();
    const match = q.match(
      /(?:fig(?:ure)?\.?|图|#)\s*((?:[a-z][.‐‑–—-]?)?\d{1,3}(?:[a-z](?:[–-][a-z])?)?)(?!\d)/i,
    );
    if (match) q = q.replace(match[0], " ");
    compiled = {
      number: match ? norm(match[1]) : "",
      name: data.names.get(norm(q)),
      terms: q.split(/\s+/).filter(Boolean).map(norm),
    };
  }
  if (compiled.number && !f.aliases.includes(compiled.number)) return false;
  if (compiled.name && !withNotes) return f.paper.id === compiled.name;
  const hay = f.search + (withNotes ? norm(ui.notes[f.id]) : "");
  return compiled.terms.every((t) => hay.includes(t));
}
export function compareOrder(a, b, mode) {
  if (mode === "recent")
    return (b.paper.added || "").localeCompare(a.paper.added || "") || a.position - b.position;
  if (mode === "sequence") return a.position - b.position;
  if (mode === "year") return b.paper.year - a.paper.year || a.position - b.position;
  if (mode === "name") return a.paper.name.localeCompare(b.paper.name, "en") || a.n - b.n;
  return a.rank - b.rank;
}
