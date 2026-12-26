// Local files never leave this tab. Only known PNG filenames and inert base64
// image records are read; an imported HTML document is never parsed or run.
import { data, getJSON, esc } from "./library.js";
import { byId, $, icon, toast } from "./ui.js";

const panel = byId("importer");
const maxImage = 6 * 1024 * 1024;
const maxTotal = 100 * 1024 * 1024;
const fileTypes = ".html,.zip,.png";
let index;
const validPng = (bytes) => {
  if (bytes.length < 26 || bytes.length > maxImage) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const w = view.getUint32(16),
    h = view.getUint32(20);
  return (
    view.getUint32(0) === 0x89504e47 &&
    view.getUint32(4) === 0x0d0a1a0a &&
    w > 0 &&
    h > 0 &&
    w * h <= 20_000_000
  );
};
async function readEntry(data, method, size) {
  if (!method) return data;
  if (method !== 8) throw Error("压缩格式不匹配，请先解压再选 PNG。");
  let ds;
  try {
    ds = new DecompressionStream("deflate-raw");
  } catch {
    throw Error("浏览器不支持此 ZIP，请先解压再选 PNG。");
  }
  const stream = new Blob([data]).stream().pipeThrough(ds).getReader();
  const result = new Uint8Array(size);
  let offset = 0;
  for (;;) {
    const { value, done } = await stream.read();
    if (done) break;
    if (offset + value.length > size) {
      await stream.cancel();
      throw Error("图片长度不符。");
    }
    result.set(value, offset);
    offset += value.length;
  }
  if (offset !== size) throw Error("图片不完整。");
  return result;
}
async function fromZip(file, receive) {
  const buffer = await file.arrayBuffer(),
    view = new DataView(buffer);
  const u16 = (i) => view.getUint16(i, true),
    u32 = (i) => view.getUint32(i, true);
  let end = buffer.byteLength - 22;
  while (end >= Math.max(buffer.byteLength - 65557, 0) && u32(end) !== 0x06054b50) end--;
  if (end < 0 || u32(end) !== 0x06054b50) throw Error("无法识别 ZIP，请检查下载是否完整。");
  const count = u16(end + 10);
  let pos = u32(end + 16);
  if (count > 3000) throw Error("请载入配套的图集素材包。");
  const decoder = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (u32(pos) !== 0x02014b50) throw Error("素材包目录不完整。");
    const n = u16(pos + 28),
      method = u16(pos + 10),
      compressed = u32(pos + 20),
      size = u32(pos + 24),
      offset = u32(pos + 42);
    const name = decoder
      .decode(new Uint8Array(buffer, pos + 46, n))
      .split("/")
      .pop();
    pos += 46 + n + u16(pos + 30) + u16(pos + 32);
    const k = index.files[name];
    if (!k || !size || size > maxImage || compressed > maxImage || u32(offset) !== 0x04034b50)
      continue;
    const start = offset + 30 + u16(offset + 26) + u16(offset + 28);
    const bytes = await readEntry(new Uint8Array(buffer, start, compressed), method, size);
    receive(k, bytes);
  }
}
async function fromOffline(file, receive) {
  const html = await file.text();
  const re =
    /<script type="application\/octet-stream" id="f(\d\d-\d\d|X\d\d)">([a-zA-Z0-9+/=]+)<\/script>/g;
  let found,
    count = 0;
  while ((found = re.exec(html))) {
    const k = index.offline[found[1]];
    if (k && found[2].length < maxImage * 1.4) {
      const decoded = atob(found[2]),
        bytes = new Uint8Array(decoded.length);
      for (let n = 0; n < decoded.length; n++) bytes[n] = decoded.charCodeAt(n);
      receive(k, bytes);
    }
    if (++count % 20 === 0) await new Promise((resolve) => setTimeout(resolve, 1));
  }
}
function footer() {
  const n = data.local.size;
  $('.site-foot [data-do="import"]').textContent = n ? "本机原图 · " + n : "本机载入原图";
}
async function load(files) {
  const out = byId("import-result"),
    input = byId("local-files"),
    batch = new Map();
  const info = (t) => {
    if (out) out.textContent = t;
  };
  let used = 0;
  function receive(k, bytes) {
    if (!data.fig.has(k) || !validPng(bytes)) return;
    used += bytes.length;
    if (used > maxTotal) throw Error("图片合计超过本次载入限制。");
    batch.set(k, new Blob([bytes], { type: "image/png" }));
    if (batch.size % 10 === 0) info("已识别 " + batch.size + " 张原图…");
  }
  try {
    input.disabled = true;
    if (files.reduce((a, b) => a + b.size, 0) > maxTotal)
      throw Error("请分批载入不超过 100 MB 的文件。");
    info("在浏览器内读取图片…");
    for (const file of files) {
      if (/\.zip$/i.test(file.name)) await fromZip(file, receive);
      else if (/\.html$/i.test(file.name)) await fromOffline(file, receive);
      else if (index.files[file.name] && file.size <= maxImage)
        receive(index.files[file.name], new Uint8Array(await file.arrayBuffer()));
    }
    if (!batch.size) throw Error("没有匹配到已收录的图片。请保持素材包内的原文件名。");
    for (const [key, blob] of batch) {
      if (data.local.has(key)) URL.revokeObjectURL(data.local.get(key));
      data.local.set(key, URL.createObjectURL(blob));
    }
    footer();
    info("本次载入 " + batch.size + " 张。现在打开图片详情即可查看本机原图。");
    byId("clear-local").hidden = false;
  } catch (error) {
    info(error instanceof RangeError ? "文件内容不完整，请重新选择。" : error.message);
  } finally {
    input.disabled = false;
    input.value = "";
  }
}
export async function openImport() {
  if (!index) index = await getJSON("local");
  panel.innerHTML = `<div class="modal-top"><b>在本机查看原图</b><button class="square" aria-label="关闭">${icon("close")}</button></div>
    <div class="import-info"><p>默认展示网页预览。已有首批 246 张图的离线版时，可在本标签页临时载入更高清的论文图，图集和笔记保持不变。</p>
    <ul><li>图集素材包 ZIP</li><li>离线交互图集 HTML</li><li>素材包中的一张或多张 PNG</li></ul>
    <label class="btn mainbtn">${icon("upload")} 选择本地文件<input type="file" id="local-files" multiple accept="${fileTypes}" class="sr"></label>
    <button id="clear-local" class="btn" ${data.local.size ? "" : "hidden"}>清除本机原图</button>
    <p id="import-result" role="status">${data.local.size ? "已经载入 " + data.local.size + " 张。" : ""}</p>
    <p class="meta">仅读取可识别的图像，不会上传，刷新或关闭标签页后清除。以每次 100 MB 为限。</p></div>`;
  $(".modal-top button", panel).onclick = () => panel.close();
  byId("local-files").onchange = (e) => load(Array.from(e.target.files));
  byId("clear-local").onclick = () => {
    for (const u of data.local.values()) URL.revokeObjectURL(u);
    data.local.clear();
    footer();
    byId("clear-local").hidden = true;
    byId("import-result").textContent = "已恢复网页预览。";
  };
  panel.showModal();
}
