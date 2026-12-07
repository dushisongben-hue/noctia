#!/usr/bin/env python3
"""NOCTIA: ISBNリスト -> openBD API -> pendingキューJSON出力。
openBDは無料・APIキー不要。無断スクレイピングは行わない（公式APIのみ）。
使い方: python3 scripts/fetch_openbd.py scripts/isbns.txt data/pending.json
取得データは review_status=pending で出力され、自動公開はされない。
"""
import json, sys, time, urllib.request, urllib.parse
from datetime import datetime, timezone

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "scripts/isbns.txt"
    out = sys.argv[2] if len(sys.argv) > 2 else "data/pending.json"
    with open(src, encoding="utf-8") as f:
        isbns = [l.strip() for l in f if l.strip() and not l.startswith("#")]
    results, seen = [], set()
    for isbn in isbns:
        if isbn in seen:
            continue
        seen.add(isbn)
        url = "https://api.openbd.jp/v1/get?isbn=" + urllib.parse.quote(isbn)
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                data = json.load(r)
        except Exception as e:  # noqa: BLE001
            results.append({"isbn": isbn, "error": str(e), "review_status": "pending",
                            "source": "openBD", "fetched_at": datetime.now(timezone.utc).isoformat()})
            time.sleep(1)
            continue
        item = data[0] if data else None
        if item is None:
            results.append({"isbn": isbn, "error": "not_found_in_openbd", "review_status": "pending",
                            "source": "openBD", "fetched_at": datetime.now(timezone.utc).isoformat()})
            time.sleep(1)
            continue
        s = (item or {}).get("summary") or {}
        pub = s.get("pubdate", "")
        if len(pub) == 8 and pub.isdigit():
            pub = f"{pub[:4]}-{pub[4:6]}-{pub[6:]}"
        results.append({
            "id": "w-" + isbn, "title": s.get("title", ""), "author": s.get("author", ""),
            "publisher": s.get("publisher", ""), "label": "", "release_date": pub,
            "price": 0, "isbn": isbn, "genres": [], "format": "paper",
            "review_status": "pending", "demo": False, "bonuses": [], "sale": None,
            "stores": [], "cover_url": None, "image_license_confirmed": False,
            "description": "", "source": "openBD",
            "fetched_at": datetime.now(timezone.utc).isoformat(),
        })
        time.sleep(1)  # レート制限配慮: 1リクエスト/秒
    with open(out, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=1)
    print(f"{len(results)}件を {out} に出力（全件 pending・自動公開なし）")

if __name__ == "__main__":
    main()
