"use strict";
/* NOCTIA SPA — dependency-free. All user data stays in localStorage. */
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { logError("localStorage保存失敗: " + e.message); } }
};
function logError(msg) { const l = LS.get("noctia_error_log", []); l.unshift({ at: new Date().toISOString(), msg: String(msg) }); LS.set("noctia_error_log", l.slice(0, 100)); }
window.addEventListener("error", (e) => logError(e.message));
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function el(html) { const d = document.createElement("div"); d.innerHTML = html; return d; }
const app = document.getElementById("app");
let WORKS = []; let MAGS = [];
let AFF = { stores: [] };
const todayStr = () => new Date().toISOString().slice(0, 10);

/* ---------- age gate ---------- */
(function ageGate() {
  const g = document.getElementById("agegate");
  if (LS.get("noctia_age_verified", null) === true) return;
  g.hidden = false;
  document.getElementById("age-yes").addEventListener("click", () => { LS.set("noctia_age_verified", true); g.hidden = true; });
  document.getElementById("age-no").addEventListener("click", () => { document.getElementById("age-msg").textContent = "18歳未満の方はご利用いただけません。"; });
})();

/* ---------- data ---------- */
async function loadData() {
  let base = [], demo = [];
  try { base = await (await fetch("data/works.json")).json(); } catch (e) { logError("works.json読込失敗"); }
  try { demo = await (await fetch("data/demo-works.json")).json(); } catch (e) { logError("demo-works.json読込失敗"); }
  try { AFF = await (await fetch("data/affiliate.json")).json(); } catch (e) { logError("affiliate.json読込失敗"); }
  try { MAGS = await (await fetch("data/magazines.json")).json(); } catch (e) { logError("magazines.json読込失敗"); }
  const local = LS.get("noctia_works", []);
  const map = new Map();
  [...base, ...demo, ...local].forEach((w) => map.set(w.id, w));
  WORKS = [...map.values()];
}
const pub = () => WORKS.filter((w) => w.review_status === "approved" || w.review_status === "published");
/* 購入リンク: 作品に store の url がある場合のみ。affiliate_id 設定時はテンプレートで差し替え、空なら通常URL。 */
function storeURL(s, w) {
  const url = (s && s.url || "").trim();
  if (!url) return null;
  const st = (AFF.stores || []).find((x) => x.name === s.name);
  if (st && st.affiliate_id) return (st.url_template || "{url}").replaceAll("{affiliate_id}", st.affiliate_id).replaceAll("{isbn}", (w && w.isbn) || "").replaceAll("{url}", url);
  return url;
}
function detailHref(w) { return (w.review_status === "published" && !w.demo && w.isbn) ? `works/${w.isbn}.html` : `#/work/${w.id}`; }
function coverHTML(w) {
  if (w.cover_url) return `<div class="cover"><img src="${esc(w.cover_url)}" alt="${esc(w.title)}" loading="lazy" onerror="this.outerHTML='<span>'+this.alt+'</span>'"></div>`;
  return `<div class="cover">${esc(w.title)}</div>`;
}
function cardHTML(w) {
  return `<article class="card">${coverHTML(w)}<h3><a href="${esc(detailHref(w))}">${esc(w.title)}</a></h3>
  ${w.demo ? '<span class="badge demo">DEMO（実在しないテストデータ）</span>' : ""} ${w.sale ? '<span class="badge sale">セール</span>' : ""}
  ${w.bonuses && w.bonuses.length ? '<span class="badge">特典あり</span>' : ""}
  <p>${esc(w.author)}｜${esc(w.publisher)}<br>発売日: ${esc(w.release_date)}｜${esc(w.price)}円｜形式: ${esc(w.format)}</p>
  <button data-fav="${esc(w.id)}">☆ お気に入り</button></article>`;
}
function bindFav(scope) {
  scope.querySelectorAll("[data-fav]").forEach((b) => b.addEventListener("click", () => {
    const fav = LS.get("noctia_favorites", []); const id = b.getAttribute("data-fav");
    if (!fav.includes(id)) { fav.push(id); LS.set("noctia_favorites", fav); b.textContent = "★ 登録済み"; }
  }));
}
function setTitle(t) { document.title = t + " | NOCTIA"; }
function crumb(items) { return `<p class="crumb">${items.map((i) => esc(i)).join(" ＞ ")}</p>`; }

/* ---------- pages ---------- */
function pageHome() {
  setTitle("トップ");
  const t = todayStr(); const list = pub();
  const today = list.filter((w) => w.release_date === t);
  const upcoming = list.filter((w) => w.release_date >= t).sort((a, b) => a.release_date.localeCompare(b.release_date)).slice(0, 6);
  app.innerHTML = `<h1>NOCTIA — 成年コミック・同人の発売日／特典／セール図鑑</h1>
  <div class="ad-slot" hidden></div>
  <p>成人向け漫画・同人誌・電子書籍の正規商品情報を整理する図鑑です。作品そのものの配信は行いません。</p>
  <form id="qform"><input name="q" placeholder="タイトル・作者で検索" style="width:70%"><button>検索</button></form>
  <h2>本日発売</h2><div class="grid">${today.map(cardHTML).join("") || "<p>本日発売の登録作品はありません。</p>"}</div>
  <h2>発売予定</h2><div class="grid">${upcoming.map(cardHTML).join("")}</div>
  <h2>セール中</h2><div class="grid">${list.filter((w) => w.sale).map(cardHTML).join("") || "<p>セール情報はありません。</p>"}</div>`;
  bindFav(app);
  document.getElementById("qform").addEventListener("submit", (e) => { e.preventDefault(); location.hash = "#/works?q=" + encodeURIComponent(new FormData(e.target).get("q")); });
}
function filterWorks(qs) {
  let list = pub();
  const q = (qs.get("q") || "").toLowerCase();
  if (q) list = list.filter((w) => (w.title + w.author + w.publisher).toLowerCase().includes(q));
  for (const k of ["author", "publisher", "label", "genre"]) { const v = qs.get(k); if (v) list = list.filter((w) => k === "genre" ? (w.genres || []).includes(v) : w[k] === v); }
  const f = qs.get("format"); if (f) list = list.filter((w) => w.format === f);
  const d = qs.get("date"); if (d) list = list.filter((w) => w.release_date === d);
  const pmax = qs.get("pmax"); if (pmax) list = list.filter((w) => w.price <= Number(pmax));
  if (qs.get("bonus") === "1") list = list.filter((w) => w.bonuses && w.bonuses.length);
  if (qs.get("sale") === "1") list = list.filter((w) => w.sale);
  return list;
}
function opts(key, qs) { const vals = [...new Set(pub().flatMap((w) => key === "genre" ? (w.genres || []) : [w[key]]).filter(Boolean))].sort(); return `<option value="">すべて</option>` + vals.map((v) => `<option ${qs.get(key) === v ? "selected" : ""} value="${esc(v)}">${esc(v)}</option>`).join(""); }
function pageWorks(qs) {
  setTitle("作品一覧");
  const list = filterWorks(qs);
  app.innerHTML = `${crumb(["トップ", "作品一覧"])}<h1>作品一覧（${list.length}件）</h1>
  <form class="filters" id="f">
    <input name="q" placeholder="キーワード" value="${esc(qs.get("q") || "")}">
    <select name="author">${opts("author", qs)}</select><select name="publisher">${opts("publisher", qs)}</select>
    <select name="label">${opts("label", qs)}</select><select name="genre">${opts("genre", qs)}</select>
    <input name="date" type="date" value="${esc(qs.get("date") || "")}">
    <select name="format"><option value="">形式すべて</option><option value="paper">紙</option><option value="ebook">電子</option><option value="doujin">同人</option></select>
    <select name="pmax"><option value="">価格帯すべて</option><option value="500">〜500円</option><option value="1000">〜1000円</option><option value="2000">〜2000円</option></select>
    <label><input type="checkbox" name="bonus" value="1" ${qs.get("bonus") === "1" ? "checked" : ""}> 特典あり</label>
    <label><input type="checkbox" name="sale" value="1" ${qs.get("sale") === "1" ? "checked" : ""}> セール対象</label>
    <button>絞り込む</button></form>
  <div class="grid">${list.map(cardHTML).join("") || "<p>条件に合う作品はありません。</p>"}</div>`;
  bindFav(app);
  document.getElementById("f").addEventListener("submit", (e) => { e.preventDefault(); const fd = new FormData(e.target); const p = new URLSearchParams(); for (const [k, v] of fd.entries()) if (v) p.set(k, v); location.hash = "#/works?" + p.toString(); });
}
function pageWork(id) {
  const w = pub().find((x) => x.id === id);
  if (!w) { page404(); return; }
  setTitle(w.title);
  const hist = LS.get("noctia_history", []); if (!hist.includes(id)) { hist.unshift(id); LS.set("noctia_history", hist.slice(0, 50)); }
  app.innerHTML = `${crumb(["トップ", "作品一覧", w.title])}<article class="card">${coverHTML(w)}
  <h1>${esc(w.title)}</h1>${w.demo ? '<span class="badge demo">DEMO（実在しないテストデータ）</span>' : ""}
  <table><tr><th>作者</th><td><a href="#/works?author=${encodeURIComponent(w.author)}">${esc(w.author)}</a></td></tr>
  <tr><th>出版社</th><td>${esc(w.publisher)}</td></tr><tr><th>レーベル</th><td>${esc(w.label || "-")}</td></tr>
  <tr><th>発売日</th><td>${esc(w.release_date)}</td></tr><tr><th>価格</th><td>${esc(w.price)}円</td></tr>
  <tr><th>ジャンル</th><td>${esc((w.genres || []).join("、"))}</td></tr><tr><th>ISBN</th><td>${esc(w.isbn || "-")}</td></tr>
  <tr><th>形式</th><td>${esc(w.format)}</td></tr>${w.pages ? `<tr><th>ページ数</th><td>${esc(w.pages)}（${esc(w.pages_basis || "")}）</td></tr>` : ""}</table><p>${esc(w.description || "")}</p>
  <h2>購入特典</h2>${(w.bonuses || []).map((b) => `<p>${esc(b.store)}：${esc(b.type)}（${esc(b.condition || "")}／${esc(b.period || "")}）</p>`).join("") || "<p>登録された特典はありません。</p>"}
  ${w.sale ? `<h2>セール</h2><p>${esc(w.sale.store)}：${esc(w.sale.discount_percent)}%OFF 〜${esc(w.sale.ends_at)} ${esc(w.sale.note || "")}</p>` : ""}
  <h2>正規販売元</h2>${(w.stores || []).map((s) => { const u = storeURL(s, w); return u ? `<p><a href="${esc(u)}" rel="nofollow sponsored noopener" target="_blank">${esc(s.name)}</a> ${esc(s.price)}円</p>` : `<p>${esc(s.name)}（リンク準備中）</p>`; }).join("") || "<p>販売元リンク準備中</p>"}
  <p><button data-fav="${esc(w.id)}">☆ お気に入り</button> <button class="sub" id="plan">購入予定に追加</button> <button class="sub" id="owned">購入済みに追加</button></p></article>
  <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Book", name: w.title, author: w.author, isbn: w.isbn || undefined, datePublished: w.release_date })}</` + `script>`;
  bindFav(app);
  const add = (key) => { const a = LS.get(key, []); if (!a.includes(id)) { a.push(id); LS.set(key, a); alert("追加しました"); } };
  document.getElementById("plan").addEventListener("click", () => add("noctia_plan"));
  document.getElementById("owned").addEventListener("click", () => add("noctia_owned"));
}
function pageNew() {
  setTitle("新刊・発売予定"); const t = todayStr(); const list = pub();
  const sec = (title, arr) => `<h2>${title}</h2><div class="grid">${arr.map(cardHTML).join("") || "<p>該当作品はありません。</p>"}</div>`;
  const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  app.innerHTML = `<h1>新刊・発売予定</h1>` + sec("本日発売", list.filter((w) => w.release_date === t)) + sec("明日発売", list.filter((w) => w.release_date === inDays(1))) + sec("今週発売", list.filter((w) => w.release_date >= t && w.release_date <= inDays(7))) + sec("今月発売", list.filter((w) => w.release_date.slice(0, 7) === t.slice(0, 7))) + sec("今後の発売予定", list.filter((w) => w.release_date > t)) + sec("過去の発売作品", list.filter((w) => w.release_date < t));
  bindFav(app);
}
let calCursor = new Date();
function pageCalendar() {
  setTitle("発売日カレンダー");
  const y = calCursor.getFullYear(), m = calCursor.getMonth();
  const first = new Date(y, m, 1).getDay(); const days = new Date(y, m + 1, 0).getDate();
  const byDay = {}; pub().forEach((w) => { if (w.release_date.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`)) { const d = Number(w.release_date.slice(8)); (byDay[d] = byDay[d] || []).push(w); } });
  let cells = ""; for (let i = 0; i < first; i++) cells += `<div class="d"></div>`;
  for (let d = 1; d <= days; d++) { const ds = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`; cells += `<div class="d ${ds === todayStr() ? "today" : ""}"><strong>${d}</strong>${(byDay[d] || []).map((w) => `<br><a href="#/work/${esc(w.id)}">${esc(w.title)}</a>`).join("")}</div>`; }
  app.innerHTML = `<h1>発売日カレンダー</h1><p><button class="sub" id="prev">← 前月</button> <strong>${y}年${m + 1}月</strong> <button class="sub" id="next">次月 →</button></p><div class="cal">${cells}</div>`;
  document.getElementById("prev").addEventListener("click", () => { calCursor.setMonth(m - 1); pageCalendar(); });
  document.getElementById("next").addEventListener("click", () => { calCursor.setMonth(m + 1); pageCalendar(); });
}

function pageMagazines() { setTitle("成人向けコミック誌一覧"); app.innerHTML = `<h1>成人向けコミック誌一覧（${MAGS.length}誌）</h1><p>現在発行中を確認できた成人向けコミック誌です。発売日・価格は確認できた範囲で掲載しています。</p>` + MAGS.map((m) => `<div class="card"><strong>${esc(m.name)}</strong> <span class="badge">${esc(m.medium)}</span><br>出版社: ${esc(m.publisher)}／刊行: ${esc(m.frequency)}<br>${m.release_day_note ? "発売: " + esc(m.release_day_note) + "<br>" : ""}${m.latest_issue_date ? "最新確認号: " + esc(m.latest_issue_date) + (m.latest_price ? "／" + m.latest_price + "円" : "") + "<br>" : ""}${m.note ? esc(m.note) + "<br>" : ""}<a href="${esc(m.official_url)}" rel="nofollow noopener" target="_blank">公式サイト</a></div>`).join(""); }
function pageBonuses() { setTitle("購入特典一覧"); const rows = []; pub().forEach((w) => (w.bonuses || []).forEach((b) => rows.push({ w, b }))); app.innerHTML = `<h1>購入特典一覧（${rows.length}件）</h1>` + (rows.map(({ w, b }) => `<div class="card"><a href="#/work/${esc(w.id)}">${esc(w.title)}</a> ${w.demo ? '<span class="badge demo">DEMO</span>' : ""}<br>${esc(b.store)}：${esc(b.type)}（条件: ${esc(b.condition || "-")}／期間: ${esc(b.period || "-")}）</div>`).join("") || "<p>特典情報はありません。</p>"); }
function pageSales() { setTitle("セール情報"); const list = pub().filter((w) => w.sale); app.innerHTML = `<h1>セール情報（${list.length}件）</h1><div class="grid">${list.map(cardHTML).join("") || "<p>セール情報はありません。</p>"}</div>`; bindFav(app); }
function pageMaster(kind, key) {
  setTitle(kind); const vals = [...new Set(pub().map((w) => w[key]).filter(Boolean))].sort();
  const param = key === "label" ? "label" : key;
  app.innerHTML = `<h1>${esc(kind)}一覧</h1>` + vals.map((v) => `<div class="card"><a href="#/works?${param}=${encodeURIComponent(v)}">${esc(v)}</a>（${pub().filter((w) => w[key] === v).length}件）</div>`).join("");
}
function pageGenres() { setTitle("ジャンル一覧"); const vals = [...new Set(pub().flatMap((w) => w.genres || []))].sort(); app.innerHTML = `<h1>ジャンル一覧</h1>` + vals.map((v) => `<div class="card"><a href="#/works?genre=${encodeURIComponent(v)}">${esc(v)}</a></div>`).join(""); }
function pageStores() { setTitle("販売元一覧"); const vals = [...new Set(pub().flatMap((w) => (w.stores || []).map((s) => s.name)))].sort(); app.innerHTML = `<h1>販売元一覧</h1>` + vals.map((v) => `<div class="card">${esc(v)}</div>`).join(""); }
function pageRanking() { setTitle("ランキング"); const fav = LS.get("noctia_favorites", []); const list = [...pub()].sort((a, b) => (fav.includes(b.id) ? 1 : 0) - (fav.includes(a.id) ? 1 : 0) || b.release_date.localeCompare(a.release_date)); app.innerHTML = `<h1>ランキング</h1><p>お気に入り登録（このブラウザ）と発売日の新しさに基づく簡易ランキングです。外部アクセス解析は行っていません。</p><ol>${list.map((w) => `<li><a href="#/work/${esc(w.id)}">${esc(w.title)}</a> ${w.demo ? '<span class="badge demo">DEMO</span>' : ""}</li>`).join("")}</ol>`; }
function pageUserLists() {
  setTitle("お気に入り・リスト");
  const sec = (title, key) => { const ids = LS.get(key, []); const items = ids.map((id) => WORKS.find((w) => w.id === id)).filter(Boolean); return `<h2>${title}（${items.length}件）</h2><div class="grid">${items.map(cardHTML).join("") || "<p>登録はありません。</p>"}</div>`; };
  app.innerHTML = `<h1>お気に入り・購入リスト・履歴</h1><p>すべてこのブラウザのlocalStorageにのみ保存されます。</p>` + sec("お気に入り", "noctia_favorites") + sec("購入予定", "noctia_plan") + sec("購入済み", "noctia_owned") + sec("閲覧履歴", "noctia_history")
    + `<h2>お気に入り作者・出版社・ジャンル</h2><p>${esc([...new Set(pub().filter((w) => LS.get("noctia_favorites", []).includes(w.id)).map((w) => w.author))].join("、") || "お気に入り作品の作者がここに表示されます。")}</p>`;
  bindFav(app);
}
function pageStatic(kind) {
  const C = {
    terms: ["利用規約", "本サイトは成人向け漫画の商品情報提供を目的とします。18歳未満は利用できません。作品そのものの配信は行いません。掲載情報の正確性は保証しません。購入は各正規販売元の規約に従ってください。"],
    privacy: ["プライバシーポリシー", "本サイトはサーバーへ個人情報を送信しません。お気に入り等は利用者のブラウザのlocalStorageにのみ保存され、ブラウザのデータ削除で消去できます。アクセス解析ツールは導入していません（導入する場合は本ポリシーを改定します）。"],
    about: ["運営者情報", "運営: NOCTIA運営者（個人事業・連絡先は削除申請窓口参照）。既存サイト「コミトク」とは独立した別サービスです。"],
    contact: ["権利侵害・削除申請窓口", "権利者の方は、対象作品名・権利の内容・連絡先を明記のうえ、下記フォームからご連絡ください。確認後、速やかに対応します。フォーム内容はこのブラウザに保存されるか、メールソフトで送信されます（サーバー送信は行いません）。"]
  };
  const [t, body] = C[kind]; setTitle(t);
  app.innerHTML = `<h1>${t}</h1><p>${body}</p>` + (kind === "contact" ? `<form id="del"><input name="title" placeholder="対象作品名" required style="width:100%"><br><br><textarea name="detail" placeholder="権利の内容・連絡先" required style="width:100%" rows="5"></textarea><br><button>このブラウザに保存する</button> <a id="maillink" href="mailto:権利者連絡先未設定@example.com?subject=NOCTIA削除申請">メールで送る</a></form><p id="delmsg"></p>` : "");
  if (kind === "contact") document.getElementById("del").addEventListener("submit", (e) => { e.preventDefault(); const fd = new FormData(e.target); const reqs = LS.get("noctia_delete_requests", []); reqs.push({ title: fd.get("title"), detail: fd.get("detail"), at: new Date().toISOString() }); LS.set("noctia_delete_requests", reqs); document.getElementById("delmsg").textContent = "保存しました。運営者が確認します。"; });
}
function page404() { setTitle("404"); app.innerHTML = `<h1>404 — ページが見つかりません</h1><p><a href="#/">トップへ</a></p>`; }

/* ---------- admin ---------- */
async function sha256(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
function normalize(s) { return String(s || "").normalize("NFKC").replace(/\s+/g, "").toLowerCase(); }
function pageAdmin() {
  setTitle("管理画面");
  const hash = LS.get("noctia_admin_hash", null);
  if (!hash) { app.innerHTML = `<h1>管理画面 — 初回パスワード設定</h1><p class="err">注意: 静的サイトのため、これはブラウザ内だけの簡易ゲートです。サーバー側認証ではないため、本格運用時は認証付きバックエンドへの移行が必要です（README参照）。</p><form id="setup"><input type="password" name="pw" required minlength="8" placeholder="8文字以上のパスワード"><button>設定する</button></form>`;
    document.getElementById("setup").addEventListener("submit", async (e) => { e.preventDefault(); LS.set("noctia_admin_hash", await sha256(new FormData(e.target).get("pw"))); pageAdmin(); }); return; }
  if (sessionStorage.getItem("noctia_admin") !== "1") { app.innerHTML = `<h1>管理画面 — ログイン</h1><form id="login"><input type="password" name="pw" required placeholder="パスワード"><button>ログイン</button></form><p id="lm"></p>`;
    document.getElementById("login").addEventListener("submit", async (e) => { e.preventDefault(); if (await sha256(new FormData(e.target).get("pw")) === hash) { sessionStorage.setItem("noctia_admin", "1"); pageAdmin(); } else document.getElementById("lm").textContent = "パスワードが違います。"; }); return; }
  const all = WORKS;
  const dup = []; const seen = new Map();
  all.forEach((w) => { const k1 = w.isbn ? "isbn:" + w.isbn : null; const k2 = "ta:" + normalize(w.title) + "|" + normalize(w.author); for (const k of [k1, k2]) { if (k && seen.has(k)) dup.push(`${w.title}（重複キー: ${k}）`); else if (k) seen.set(k, w.id); } });
  const yure = []; const normMap = new Map();
  all.forEach((w) => { for (const f of ["publisher", "author", "label"]) { const n = normalize(w[f]); if (n && normMap.has(n) && normMap.get(n) !== w[f]) yure.push(`${f}: 「${normMap.get(n)}」と「${w[f]}」は表記揺れ候補`); else if (n) normMap.set(n, w[f]); } });
  const incomplete = all.filter((w) => !w.title || !w.author || !w.release_date || w.price == null).map((w) => `${w.id}: 必須項目欠落`);
  const pending = all.filter((w) => w.review_status === "pending");
  app.innerHTML = `<h1>管理画面</h1><p>全データ ${all.length}件 / 公開中 ${pub().length}件 / 確認待ち ${pending.length}件</p>
  <h2>作品登録・編集</h2><form id="wf">
  <input name="id" placeholder="ID（空欄で自動生成）"> <input name="title" placeholder="タイトル" required> <input name="author" placeholder="作者" required>
  <input name="publisher" placeholder="出版社"> <input name="label" placeholder="レーベル"> <input name="release_date" type="date" required>
  <input name="price" type="number" placeholder="価格" required> <input name="isbn" placeholder="ISBN"> <input name="genres" placeholder="ジャンル（カンマ区切り）">
  <select name="format"><option value="paper">紙</option><option value="ebook">電子</option><option value="doujin">同人</option></select>
  <select name="review_status"><option value="pending">確認待ち(pending)</option><option value="approved">公開(approved)</option></select>
  <label><input type="checkbox" name="demo"> DEMOデータ</label>
  <textarea name="bonus" placeholder="特典: 店舗名|種類|条件|期間（1行1件）" rows="2" style="width:100%"></textarea>
  <input name="sale" placeholder="セール: 店舗|割引%|終了日|メモ（空欄可）" style="width:100%">
  <button>保存（localStorage）</button></form><p id="wm"></p>
  <h2>作品一覧（管理）</h2><table><tr><th>ID</th><th>タイトル</th><th>状態</th><th>操作</th></tr>
  ${all.map((w) => `<tr><td>${esc(w.id)}</td><td>${esc(w.title)} ${w.demo ? "DEMO" : ""}</td><td>${esc(w.review_status)}</td><td><button class="sub" data-approve="${esc(w.id)}">公開する</button> <button class="sub" data-del="${esc(w.id)}">削除</button></td></tr>`).join("")}</table>
  <h2>マスタ</h2><p>出版社: ${esc([...new Set(all.map((w) => w.publisher).filter(Boolean))].join("、"))}<br>作者: ${esc([...new Set(all.map((w) => w.author).filter(Boolean))].join("、"))}<br>レーベル: ${esc([...new Set(all.map((w) => w.label).filter(Boolean))].join("、"))}<br>販売元: ${esc([...new Set(all.flatMap((w) => (w.stores || []).map((s) => s.name)))].join("、"))}</p>
  <h2>データ品質チェック</h2><p>重複: ${dup.map(esc).join(" / ") || "なし"}<br>表記揺れ: ${yure.map(esc).join(" / ") || "なし"}<br>不備: ${incomplete.map(esc).join(" / ") || "なし"}</p>
  <h2>openBD取得（手動トリガー）</h2><form id="ob"><input name="isbn" placeholder="ISBN13" required><button>openBDから取得し確認待ちに追加</button></form><p id="obm"></p>
  <h2>CSV/TSVインポート</h2><input type="file" id="imp" accept=".csv,.tsv,.txt"><p>ヘッダ: id,title,author,publisher,label,release_date,price,isbn,genres,format</p>
  <h2>エクスポート / バックアップ</h2><p><button class="sub" id="expj">JSONエクスポート</button> <button class="sub" id="expc">CSVエクスポート</button> <button class="sub" id="backup">バックアップDL</button> <label>復元: <input type="file" id="restore" accept=".json"></label></p>
  <h2>エラーログ</h2><pre>${esc(JSON.stringify(LS.get("noctia_error_log", []), null, 1))}</pre>
  <h2>デモデータ</h2><p>data/demo-works.json の3件（demo:true・DEMOバッジ表示）が動作確認用に読み込まれています。実在の作品ではありません。</p>`;
  const saveLocal = (arr) => LS.set("noctia_works", arr);
  document.getElementById("wf").addEventListener("submit", (e) => { e.preventDefault(); const fd = new FormData(e.target);
    const bonuses = String(fd.get("bonus") || "").split("\n").filter(Boolean).map((l) => { const [store, type, condition, period] = l.split("|"); return { store: store || "", type: type || "", condition: condition || "", period: period || "" }; });
    const sv = String(fd.get("sale") || "").split("|"); const sale = sv[0] ? { store: sv[0], discount_percent: Number(sv[1] || 0), ends_at: sv[2] || "", note: sv[3] || "" } : null;
    const w = { id: fd.get("id") || "w-" + Date.now(), title: fd.get("title"), author: fd.get("author"), publisher: fd.get("publisher") || "", label: fd.get("label") || "", release_date: fd.get("release_date"), price: Number(fd.get("price")), isbn: fd.get("isbn") || "", genres: String(fd.get("genres") || "").split(",").filter(Boolean), format: fd.get("format"), review_status: fd.get("review_status"), demo: !!fd.get("demo"), bonuses, sale, stores: [], cover_url: null, image_license_confirmed: false, description: "", source: "manual", fetched_at: null };
    const local = LS.get("noctia_works", []); const i = local.findIndex((x) => x.id === w.id); if (i >= 0) local[i] = w; else local.push(w); saveLocal(local); loadData().then(pageAdmin); });
  app.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => { saveLocal(LS.get("noctia_works", []).filter((x) => x.id !== b.getAttribute("data-del"))); loadData().then(pageAdmin); }));
  app.querySelectorAll("[data-approve]").forEach((b) => b.addEventListener("click", () => { const local = LS.get("noctia_works", []); const w = local.find((x) => x.id === b.getAttribute("data-approve")); if (w) { w.review_status = "approved"; saveLocal(local); } loadData().then(pageAdmin); }));
  document.getElementById("ob").addEventListener("submit", async (e) => { e.preventDefault(); const isbn = new FormData(e.target).get("isbn"); const m = document.getElementById("obm");
    try { const r = await (await fetch("https://api.openbd.jp/v1/get?isbn=" + encodeURIComponent(isbn))).json(); const s = r && r[0] && r[0].summary; if (!s) { m.textContent = "openBDに該当書誌がありません。"; return; }
      const local = LS.get("noctia_works", []); local.push({ id: "w-" + isbn, title: s.title || "", author: s.author || "", publisher: s.publisher || "", label: "", release_date: (s.pubdate || "").replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3"), price: 0, isbn, genres: [], format: "paper", review_status: "pending", demo: false, bonuses: [], sale: null, stores: [], cover_url: null, image_license_confirmed: false, description: "", source: "openBD", fetched_at: new Date().toISOString() }); saveLocal(local); m.textContent = "確認待ち(pending)として追加しました。公開前に管理画面で内容を確認し価格等を補完してください。"; loadData(); } catch (err) { m.textContent = "取得失敗: " + err.message; logError(m.textContent); } });
  document.getElementById("imp").addEventListener("change", async (e) => { const text = await e.target.files[0].text(); const delim = text.includes("\t") ? "\t" : ","; const lines = text.trim().split("\n"); const head = lines[0].split(delim).map((h) => h.trim()); const local = LS.get("noctia_works", []);
    lines.slice(1).forEach((l) => { const c = l.split(delim); const o = {}; head.forEach((h, i) => o[h] = (c[i] || "").trim()); if (o.title) local.push({ id: o.id || "w-" + Date.now() + Math.random().toString(36).slice(2, 6), title: o.title, author: o.author || "", publisher: o.publisher || "", label: o.label || "", release_date: o.release_date || "", price: Number(o.price || 0), isbn: o.isbn || "", genres: (o.genres || "").split(";").filter(Boolean), format: o.format || "paper", review_status: "pending", demo: false, bonuses: [], sale: null, stores: [], cover_url: null, image_license_confirmed: false, description: "", source: "csv-import", fetched_at: new Date().toISOString() }); });
    saveLocal(local); alert("インポートしました（確認待ち）"); loadData().then(pageAdmin); });
  const dl = (name, content, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click(); };
  document.getElementById("expj").addEventListener("click", () => dl("noctia-works.json", JSON.stringify(WORKS, null, 1), "application/json"));
  document.getElementById("backup").addEventListener("click", () => dl("noctia-backup.json", JSON.stringify({ works: LS.get("noctia_works", []), favorites: LS.get("noctia_favorites", []) }), "application/json"));
  document.getElementById("expc").addEventListener("click", () => { const rows = [["id", "title", "author", "publisher", "release_date", "price", "isbn"], ...WORKS.map((w) => [w.id, w.title, w.author, w.publisher, w.release_date, w.price, w.isbn || ""])]; dl("noctia-works.csv", rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"), "text/csv"); });
  document.getElementById("restore").addEventListener("change", async (e) => { try { const j = JSON.parse(await e.target.files[0].text()); if (Array.isArray(j.works)) saveLocal(j.works); alert("復元しました"); loadData().then(pageAdmin); } catch (err) { alert("復元失敗: " + err.message); } });
}

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#/, "") || "/";
  const [path, query] = h.split("?"); const qs = new URLSearchParams(query || "");
  const seg = path.split("/").filter(Boolean);
  try {
    if (path === "/") pageHome();
    else if (seg[0] === "works") pageWorks(qs);
    else if (seg[0] === "work") pageWork(decodeURIComponent(seg[1] || ""));
    else if (seg[0] === "new") pageNew();
    else if (seg[0] === "calendar") pageCalendar();
    else if (seg[0] === "bonuses") pageBonuses();
    else if (seg[0] === "magazines") pageMagazines();
    else if (seg[0] === "sales") pageSales();
    else if (seg[0] === "authors") pageMaster("作者", "author");
    else if (seg[0] === "publishers") pageMaster("出版社", "publisher");
    else if (seg[0] === "labels") pageMaster("レーベル", "label");
    else if (seg[0] === "genres") pageGenres();
    else if (seg[0] === "stores") pageStores();
    else if (seg[0] === "ranking") pageRanking();
    else if (seg[0] === "favorites") pageUserLists();
    else if (seg[0] === "admin") pageAdmin();
    else if (seg[0] === "terms") pageStatic("terms");
    else if (seg[0] === "privacy") pageStatic("privacy");
    else if (seg[0] === "about") pageStatic("about");
    else if (seg[0] === "contact") pageStatic("contact");
    else page404();
  } catch (e) { logError("route: " + e.message); app.innerHTML = `<p class="err">表示エラーが発生しました。エラーログに記録しました。</p>`; }
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
loadData().then(route).catch((e) => { logError(e.message); route(); });
