#!/usr/bin/env python3
"""NOCTIA 静的詳細ページ生成スクリプト。

data/works.json の review_status=published/approved 作品について
works/<isbn>.html を生成し、sitemap.xml を再構築する。
購入リンクは data/affiliate.json の構造を使い、作品に store の url がある場合のみ表示する。
affiliate_id が空なら通常URL、設定済みなら url_template で差し替える。
store URL が無い作品は「販売元リンク準備中」と表示し、架空URLは置かない。

使い方: python3 scripts/gen_pages.py
"""
import html
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE_URL = "https://noctia-cmk.pages.dev"


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def resolve_store_url(store, affiliate_stores):
    """store: {name, price, url} -> 表示用URL。url が無ければ None。"""
    url = (store.get("url") or "").strip()
    if not url:
        return None
    for st in affiliate_stores:
        if st.get("name") == store.get("name") and st.get("affiliate_id"):
            tpl = st.get("url_template") or "{url}"
            return (tpl.replace("{affiliate_id}", st["affiliate_id"])
                       .replace("{url}", url)
                       .replace("{isbn}", ""))
    return url


def page_html(w, affiliate_stores):
    isbn = w.get("isbn", "")
    title = w.get("title", "")
    author = w.get("author", "")
    publisher = w.get("publisher", "")
    label = w.get("label", "")
    rdate = w.get("release_date", "")
    price = w.get("price", 0)
    url = f"{BASE_URL}/works/{isbn}.html"
    desc = (f"成年コミック『{title}』（{author}／{publisher}）の発売日・価格・レーベル情報。"
            f"発売日は{rdate}、定価は税込{price}円。NOCTIAは成人向け漫画の商品情報サイトです（18歳未満閲覧不可）。")
    e = html.escape
    stores = w.get("stores") or []
    store_rows = []
    for s in stores:
        su = resolve_store_url(s, affiliate_stores)
        if su:
            store_rows.append(
                f'<p><a href="{e(su, quote=True)}" rel="nofollow sponsored noopener" target="_blank">'
                f'{e(s.get("name", ""))}で購入</a> {e(str(s.get("price", "")))}円</p>')
        else:
            store_rows.append(f'<p>{e(s.get("name", ""))}（リンク準備中）</p>')
    stores_html = "".join(store_rows) if store_rows else "<p>販売元リンク準備中</p>"
    cover_html = ""
    if isbn:
        _alt = e(title, quote=True)
        cover_html = '<div class="cover"><img src="https://cover.openbd.jp/' + isbn + '.jpg" alt="' + _alt + '" loading="lazy" onerror="this.remove()"></div>' 
    pages_row = f'<tr><th>ページ数</th><td>{w["pages"]}（{e(w.get("pages_basis") or "")}）</td></tr>' if w.get("pages") else ""
    bonuses = w.get("bonuses") or []
    bonuses_html = "".join(
        f'<p>{e(b.get("store", ""))}：{e(b.get("type", ""))}（{e(b.get("condition") or "")}／{e(b.get("period") or "")}）</p>'
        for b in bonuses) or "<p>登録された特典はありません。</p>"
    ld_book = {
        "@context": "https://schema.org", "@type": "Book",
        "name": title, "author": {"@type": "Person", "name": author},
        "publisher": {"@type": "Organization", "name": publisher},
        "isbn": isbn, "datePublished": rdate, "inLanguage": "ja",
        "bookFormat": "https://schema.org/Paperback", "url": url,
    }
    ld_product = {
        "@context": "https://schema.org", "@type": "Product",
        "name": title, "isbn": isbn,
        "brand": {"@type": "Brand", "name": publisher},
        "offers": {"@type": "Offer", "priceCurrency": "JPY", "price": price,
                   "availability": "https://schema.org/InStock", "url": url},
    }
    return f"""<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}（{e(author)}）発売日・価格｜NOCTIA</title>
<meta name="description" content="{e(desc, quote=True)}">
<meta name="rating" content="adult">
<meta name="RATING" content="RTA-5042-1996-1400-1577-RTA">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{e(title, quote=True)}｜NOCTIA">
<meta property="og:description" content="{e(desc, quote=True)}">
<meta property="og:type" content="book">
<meta property="og:site_name" content="NOCTIA">
<meta property="og:url" content="{url}">
<link rel="icon" href="../assets/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="../assets/style.css">
<script type="application/ld+json">{json.dumps(ld_book, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(ld_product, ensure_ascii=False)}</script>
</head>
<body>
<p class="adult-notice" style="border:2px solid #c0392b;padding:10px"><strong>成人向け作品の情報ページです。</strong>
このページは18歳以上の方を対象とした成人向け漫画の商品情報です。18歳未満の方は
<a href="../index.html">トップページの年齢確認</a>へお戻りください（年齢確認を経ていない場合はトップで確認画面が表示されます）。</p>
<div class="ad-slot" hidden></div>
<main>
<p class="crumb">トップ ＞ 作品一覧 ＞ {e(title)}</p>
<article class="card">
<h1>{e(title)}</h1>
{cover_html}
<table>
<tr><th>作者</th><td>{e(author)}</td></tr>
<tr><th>出版社</th><td>{e(publisher)}</td></tr>
<tr><th>レーベル</th><td>{e(label or "-")}</td></tr>
<tr><th>発売日</th><td>{e(rdate)}</td></tr>
<tr><th>価格（税込）</th><td>{price}円</td></tr>
<tr><th>ISBN</th><td>{e(isbn)}</td></tr>
<tr><th>形式</th><td>紙書籍</td></tr>
{pages_row}
</table>
<p>{e(w.get("description") or "")}</p>
<h2>購入特典</h2>
{bonuses_html}
<h2>正規販売元</h2>
{stores_html}
<p><a href="../index.html#/work/w-{isbn}">NOCTIAアプリ内ページで見る</a> ｜ <a href="../index.html">トップへ</a></p>
</article>
</main>
<footer><p>NOCTIA（ノクティア）は成人向け漫画の正規商品情報を整理する情報サイトです。作品の違法配信は行いません。</p><p>© NOCTIA</p></footer>
</body>
</html>
"""



def gen_magazines():
    e = html.escape
    mags = json.loads((ROOT / "data" / "magazines.json").read_text(encoding="utf-8"))
    rows = "".join(
        f'<div class="card"><strong>{e(m["name"])}</strong>（{e(m["medium"])}）<br>'
        f'出版社: {e(m["publisher"])}／刊行: {e(m["frequency"])}<br>'
        + (f'発売: {e(m["release_day_note"])}<br>' if m.get("release_day_note") else "")
        + (f'最新確認号: {e(m["latest_issue_date"])}' + (f'／{m["latest_price"]}円' if m.get("latest_price") else "") + '<br>' if m.get("latest_issue_date") else "")
        + (f'{e(m["note"])}<br>' if m.get("note") else "")
        + f'<a href="{e(m["official_url"], quote=True)}" rel="nofollow noopener" target="_blank">公式サイト</a></div>'
        for m in mags)
    doc = f"""<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="rating" content="adult">
<title>成人向けコミック誌一覧 | NOCTIA</title>
<meta name="description" content="現在発行中の成人向けコミック誌（COMIC快楽天、コミックホットミルク、COMIC BAVELほか）の出版社・発売日・価格情報。">
<link rel="canonical" href="{BASE_URL}/magazines.html">
<link rel="stylesheet" href="assets/style.css">
</head><body>
<header><p><a href="./">NOCTIA</a> &gt; コミック誌</p></header>
<main><h1>成人向けコミック誌一覧（{len(mags)}誌）</h1>
<p>現在発行中を確認できた成人向けコミック誌です。発売日・価格は確認できた範囲で掲載しています。</p>
{rows}
</main>
<footer><p><a href="./">NOCTIA トップへ</a></p></footer>
</body></html>"""
    (ROOT / "magazines.html").write_text(doc, encoding="utf-8")
    print("magazines.html generated:", len(mags))

def main():
    works = load("works.json")
    affiliate = load("affiliate.json")
    affiliate_stores = affiliate.get("stores", [])
    out_dir = ROOT / "works"
    out_dir.mkdir(exist_ok=True)
    targets = [w for w in works
               if w.get("review_status") in ("published", "approved") and not w.get("demo") and w.get("isbn")]
    generated = []
    for w in targets:
        p = out_dir / f"{w['isbn']}.html"
        p.write_text(page_html(w, affiliate_stores), encoding="utf-8")
        generated.append(w["isbn"])
    # sitemap 再構築
    gen_magazines()
    urls = [f"{BASE_URL}/", f"{BASE_URL}/magazines.html"] + [f"{BASE_URL}/works/{i}.html" for i in generated]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for i, u in enumerate(urls):
        prio = "1.0" if i == 0 else "0.8"
        lines.append(f"  <url><loc>{u}</loc><changefreq>weekly</changefreq><priority>{prio}</priority></url>")
    lines.append("</urlset>")
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"generated={len(generated)} sitemap_urls={len(urls)}")
    for i in generated:
        print("PAGE:", f"works/{i}.html")


if __name__ == "__main__":
    main()
