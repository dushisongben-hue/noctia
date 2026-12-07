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
