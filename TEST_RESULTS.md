# テスト結果（2026-12-08、ローカル環境）

| # | テスト | 方法 | 結果 |
|---|---|---|---|
| 1 | JS構文 | `node --check assets/app.js` | OK（エラーなし） |
| 2 | Python構文 | `python3 -m py_compile scripts/fetch_openbd.py` | OK |
| 3 | JSON妥当性 | python json.load: works.json=0件、demo-works.json=3件、sample-schema.json 読込 | OK |
| 4 | HTTP配信 | `python3 -m http.server` + curl: `/`, `/index.html`, `/404.html`, `/robots.txt`, `/sitemap.xml`, `/assets/app.js`, `/assets/style.css`, `/assets/logo.svg`, `/data/works.json`, `/data/demo-works.json` | 全て HTTP 200 |
| 5 | 年齢確認ゲート | コード確認: localStorage `noctia_age_verified` 未設定時に表示、RTA/ratingメタ配置 | 実装確認済み（ブラウザ実機での目視は未実施） |
| 6 | 検索/カレンダー/管理画面 | SPAルーティング・フィルタ・月表示カレンダー・管理CRUD等のコード実装とデモ3件でのデータ経路確認 | コード確認済み（ブラウザ実機での目視は未実施） |

未実施: 実ブラウザでの目視・タップ操作テスト、openBD実APIへの実リクエスト（外部通信を伴うため本テストでは未実行。管理画面/スクリプトに実装済み）。

---

# テスト結果 追記（2026-12-08、データ補完・昇格／静的詳細ページ／affiliate構造）

| # | テスト | 方法 | 結果 |
|---|---|---|---|
| 7 | JS構文 | `node --check assets/app.js`（pub()の published 対応、affiliate読込、静的ページ優先リンク、storeURL解決を追加後） | OK（エラーなし） |
| 8 | Python構文 | `python3 -m py_compile scripts/gen_pages.py scripts/fetch_openbd.py` | OK |
| 9 | JSON妥当性 | python json.load: works.json=20件、pending.json=0件、affiliate.json 読込、demo-works.json=3件、sample-schema.json 読込 | OK |
| 10 | sitemap妥当性 | XMLパース＋ `<loc>` 件数 | OK（21 URL: トップ＋詳細20件） |
| 11 | 静的ページ生成 | `python3 scripts/gen_pages.py` | 20件生成（works/<isbn>.html）。各ページに固有title/meta/canonical/OGP/JSON-LD（Book＋Product）/成人向け注意＋年齢ゲート導線/「販売元リンク準備中」（stores未設定のため架空URLなし）/ad-slot（非表示）を確認 |
| 12 | HTTP配信 | ローカル http.server で 26パス（トップ、index、sitemap、data 3種、生成ページ20件） | 全て HTTP 200 |
| 13 | データ昇格検証 | works.json 全20件で title/author/publisher/release_date が非空、review_status=published、demo=false を確認 | OK。pending 残留 0件 |

未実施: 実ブラウザでの目視・タップ操作テスト（SPAカードから静的ページへの遷移含む）、公開URLへの再デプロイ（親側で実施）。
| 7 | 夜間バッチ2反映 | works.json=48件・特典2件、gen_pages再生成48ページ、sitemap 49 URL、node --check OK、http.serverで主要5パス HTTP 200 | OK |
| 8 | コミック誌ページ追加 | magazines.json=14誌、magazines.html生成、sitemap 87 URL、node --check OK | OK |
