"use strict";

const $ = selector => document.querySelector(selector);
const lang = new URL(location.href).searchParams.get("lang");
const en = lang ? lang === "en" : !navigator.language.toLowerCase().startsWith("ko");
const t = (ko, english) => en ? english : ko;
document.documentElement.lang = t("ko", "en");
if (en) {
  document.title = "Character board · Deskour";
  document.querySelectorAll("[data-en]").forEach(el => el.textContent = el.dataset.en);
  $("#language").textContent = "한국어";
  $("#language").href = "?lang=ko";
  $("#language").lang = "ko";
  $("#search").placeholder = "Search by name, base or creator";
  $("#search").ariaLabel = $("#search").placeholder;
  $("#refresh").ariaLabel = $("#refresh").title = "Refresh";
  $("#close").ariaLabel = "Close";
  $("#file").ariaLabel = "Choose a character file";
}
document.querySelectorAll("[data-local]").forEach(a => {
  const url = new URL(a.href);
  url.searchParams.set("lang", document.documentElement.lang);
  a.href = url;
});

const repo = "Namer-kimhyojin/deskour";
const issues = "https://github.com/" + repo + "/issues";
const marker = "<!-- deskour-character:v1 -->";
const fence = "\x60\x60\x60";
const bases = new Map(Object.entries({
  KITE:"카이트", MINAE:"민애", NAYEON:"나연", MOMO:"모모", INK:"잉크", GECKO:"게코",
  BOMI:"보미", VOLT:"볼트", PIKO:"피코", NABI:"나비", AERO:"에어로", SOMI:"솜이"
}));
const accessories = t(["기본 장식","리본","별","왕관","헤드폰"], ["Original","Bow","Star","Crown","Headphones"]);
const outfits = t(["기본 의상","스카프","줄무늬 조끼","별 배지"], ["Original","Scarf","Striped vest","Star pin"]);
const baseLabel = key => t(bases.get(key), key);

// Only reconstruct a Deskour/1 data file. Never embed issue markup, attachments or URLs.
function parseRecipe(raw) {
  if (new TextEncoder().encode(raw).length > 2048) return null;
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  if (lines.at(-1) === "") lines.pop();
  const keys = ["name=", "base=", "colors=", "shape=", "accessory=", "outfit="];
  if (lines.length !== 7 || lines[0] !== "Deskour/1" ||
      !keys.every((key, i) => lines[i+1].startsWith(key))) return null;
  const [name, base, palette, shape, accessory, outfit] =
    keys.map((key, i) => lines[i+1].slice(key.length));
  if (!/^[\p{L}\p{N} _-]{1,8}$/u.test(name) || name.trim() !== name ||
      !/[\p{L}\p{N}]/u.test(name) || !bases.has(base)) return null;
  const colors = palette.toLowerCase().split(",");
  const values = shape.split(",");
  if (colors.length !== 4 || !colors.every(v => /^(00[0-9a-f]{6}|ffffffff)$/.test(v)) ||
      values.length !== 6 || !values.every(v => /^-?\d{1,3}$/.test(v) && Math.abs(+v) <= 100) ||
      !/^[0-4]$/.test(accessory) || !/^[0-3]$/.test(outfit)) return null;
  const data = ["Deskour/1", "name="+name, "base="+base, "colors="+colors.join(","),
    "shape="+values.map(Number).join(","), "accessory="+accessory, "outfit="+outfit, ""].join("\n");
  return {name, base, colors, accessory, outfit, data};
}

function fromIssue(issue) {
  if (issue.pull_request || issue.state !== "open" || !Number.isSafeInteger(issue.number) ||
      issue.number < 1 || !issue.user?.login || typeof issue.body !== "string") return null;
  const body = issue.body.replace(/\r\n/g, "\n");
  if (!body.includes(marker)) return null;
  const start = "\n"+fence+"deskour\n";
  const parts = body.split(start);
  if (parts.length !== 2) return null;
  const end = parts[1].indexOf("\n"+fence);
  if (end < 0) return null;
  const recipe = parseRecipe(parts[1].slice(0, end));
  if (!recipe) return null;
  return {...recipe, number:issue.number, author:"@"+issue.user.login,
    date:issue.created_at?.slice(0,10), comments:issue.comments || 0};
}

const samples = [];
const community = new Map();
const downloads = new Map();
function fillPalette(parent, colors) {
  const names = t(["머리·털","의상","포인트","눈"], ["Hair or fur","Outfit","Accent","Eyes"]);
  colors.forEach((v,i) => {
    const dot = document.createElement("span");
    const hex = v === "ffffffff" ? "" : "#"+v.slice(2);
    if (hex) dot.style.background = hex;
    dot.title = names[i]+" "+(hex || t("원래 색","Original"));
    dot.role = "img";
    dot.ariaLabel = dot.title;
    parent.append(dot);
  });
}
function card(post) {
  const el = $("#post").content.firstElementChild.cloneNode(true);
  const find = sel => el.querySelector(sel);
  const base = post.base;
  const thumb = base === "MINAE" ? "luma" : base === "NAYEON" ? "pip" : base.toLowerCase();
  const art = find(".art");
  const link = find(".download");
  if (post.sample) {
    art.classList.add(post.sample);
    find("img").src = post.sample+".png";
    find("img").alt = post.name;
    find("small").textContent = t("공식 예제","Official");
    link.href = post.sample+".deskour";
  } else {
    find("img").src = "bases/"+thumb+".png";
    find("img").alt = baseLabel(base);
    find("small").textContent = t("기본형 예시","Base preview");
    const comments = find(".comment");
    comments.hidden = false;
    comments.href = issues+"/"+post.number;
    comments.textContent = t("게시글 · 댓글 ","Post · Comments ")+post.comments+" ↗";
    if (!downloads.has(post.number)) {
      downloads.set(post.number, URL.createObjectURL(new Blob([post.data], {type:"application/octet-stream"})));
    }
    link.href = downloads.get(post.number);
  }
  find(".by").textContent = post.author+(post.date ? " · "+post.date : "");
  find("h3").textContent = post.name;
  find(".details").textContent = [baseLabel(base), accessories[post.accessory], outfits[post.outfit]].join(" · ");
  fillPalette(find(".palette"), post.colors);
  link.download = post.name+".deskour";
  link.ariaLabel = t(post.name+" 다운로드", "Download "+post.name);
  find(".download span").textContent = t("다운로드", "Download");
  return el;
}
function render() {
  const q = $("#search").value.trim().toLowerCase();
  const posts = [...samples, ...community.values()].filter(p =>
    [p.name, p.base, bases.get(p.base), p.author].some(value => value.toLowerCase().includes(q)));
  $("#list").replaceChildren(...posts.map(card));
  $("#count").textContent = posts.length;
  $("#empty").hidden = posts.length > 0 || !q;
}
$("#search").addEventListener("input", render);

async function get(url, init={}) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {...init, signal:controller.signal, credentials:"omit"});
    if (!res.ok) throw Error(String(res.status));
    return await res.text();
  } finally { clearTimeout(id); }
}
async function loadSamples() {
  const results = await Promise.allSettled(["mint", "candy"].map(async sample => {
    const recipe = parseRecipe(await get(sample+".deskour"));
    if (!recipe) throw Error("Invalid sample");
    return {...recipe, sample, author:"Deskour"};
  }));
  results.forEach(result => { if (result.status === "fulfilled") samples.push(result.value); });
  render();
}

let page = 0;
async function refresh(next=false) {
  if ($("#refresh").disabled) return;
  const target = next ? page+1 : 1;
  $("#refresh").disabled = $("#more").disabled = true;
  $("#notice").textContent = t("공유 글을 불러오는 중…", "Loading community posts…");
  try {
    const items = JSON.parse(await get("https://api.github.com/repos/"+repo+
      "/issues?state=open&per_page=100&sort=created&direction=desc&page="+target, {cache:"no-store"}));
    if (!Array.isArray(items)) throw Error("Invalid response");
    const posts = items.map(fromIssue).filter(Boolean);
    if (!next) {
      downloads.forEach(url => URL.revokeObjectURL(url));
      downloads.clear();
      community.clear();
    }
    posts.forEach(post => community.set(post.number, post));
    page = target;
    $("#more").hidden = items.length !== 100;
    $("#notice").textContent = community.size
      ? t("사용자 작품은 기본형 사진으로 표시됩니다. 적용 전 제작소에서 확인하세요.",
          "Community cards show base models. Preview the design in Workshop before applying.")
      : t("아직 사용자 작품이 없습니다. 첫 작품을 공유해 보세요!", "Be the first to share your character!");
    render();
  } catch {
    $("#notice").textContent = t("공유 글을 불러오지 못했습니다. 잠시 후 새로고침하거나 GitHub에서 확인하세요.",
      "Could not load posts. Refresh later or visit GitHub.");
  } finally {
    $("#refresh").disabled = $("#more").disabled = false;
  }
}
$("#refresh").onclick = () => refresh();
$("#more").onclick = () => refresh(true);

const dialog = $("#shareDialog");
const upload = $("#file");
const publish = $("#publish");
const check = $("#check");
let selection = 0;
function resetFile() {
  publish.removeAttribute("href");
  publish.setAttribute("aria-disabled", "true");
  check.replaceChildren();
  check.className = "";
  return ++selection;
}
$("#share").onclick = () => {
  upload.value = "";
  resetFile();
  dialog.showModal();
};
$("#close").onclick = () => dialog.close();
async function validateFile(file) {
  const id = resetFile();
  if (!file) return;
  try {
    if (!/\.deskour$/i.test(file.name) || file.size > 2048) throw Error();
    const bytes = await file.arrayBuffer();
    const recipe = parseRecipe(new TextDecoder("utf-8", {fatal:true, ignoreBOM:true}).decode(bytes));
    if (id !== selection) return;
    if (!recipe) throw Error();
    check.className = "valid";
    check.textContent = "✓ "+recipe.name+" · "+baseLabel(recipe.base)+" · "+accessories[recipe.accessory]+" · "+outfits[recipe.outfit];
    const draft = new URL(issues+"/new");
    draft.searchParams.set("title", "[Deskour] "+recipe.name);
    draft.searchParams.set("body", marker+"\n\n"+fence+"deskour\n"+recipe.data+fence);
    publish.href = draft.href;
    publish.removeAttribute("aria-disabled");
  } catch {
    if (id !== selection) return;
    check.className = "error";
    check.textContent = t("지원하지 않는 파일입니다. 제작소에서 내보낸 2 KB 이하의 .deskour 파일을 선택하세요.",
      "Choose a valid .deskour file from Workshop (up to 2 KB).");
  }
}
upload.onchange = () => validateFile(upload.files[0]);
const drop = $("#drop");
drop.ondragover = event => { event.preventDefault(); drop.classList.add("over"); };
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = event => {
  event.preventDefault();
  drop.classList.remove("over");
  upload.value = "";
  validateFile(event.dataTransfer.files[0]);
};
let returning = false;
publish.onclick = () => {
  if (publish.hasAttribute("href")) {
    returning = true;
    dialog.close();
  }
};
window.addEventListener("focus", () => {
  if (returning) { returning = false; refresh(); }
});
loadSamples();
refresh();
