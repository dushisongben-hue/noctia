# NOCTIA（ノクティア）— 成人向け漫画情報図鑑

タグライン: 成年コミック・同人の発売日／特典／セール図鑑

成人向け漫画・同人誌・電子書籍の**正規商品情報**（発売日・購入特典・セール）を整理する情報サイト。作品そのものの配信は行いません。既存サイト「コミトク」とは完全に独立した別プロジェクトです。

## 技術構成と理由

| 項目 | 採用 | 理由 |
|---|---|---|
| フロント | HTML/CSS/Vanilla JS（依存ゼロ・ビルド不要） | 無料枠・保守コスト最小。ビルド障害点がない |
| ホスティング想定 | Cloudflare Pages Free（pages.dev サブドメイン） | 静的配信が無料枠内で完結し、独自ドメイン不要で0円 |
| データ | `data/works.json` 等の JSON ファイル | DB費用0円。将来 D1/Supabase へ移行可能なスキーマ（docs/DATABASE.md） |
| ユーザー機能 | localStorage のみ | 認証サービス・サーバー不要 |
| 情報収集 | openBD API（無料・キー不要） | 公式APIのみ使用。無断スクレイピングなし。取得分は `review_status=pending` で自動公開しない |
| 管理画面 | クライアント側パスワードゲート（初回設定式、SHA-256ハッシュをlocalStorage保存） | 静的サイトの制約内での実装。**限界: サーバー側認証ではないため、真のアクセス制御にはならない。** 本格運用時は認証付きバックエンド必須 |

> ⚠️ デプロイ前に Cloudflare の最新の利用規約・Acceptable Use を公式ページで再確認してください（成人向け「情報」サイトで露骨な画像を掲載しない前提でも、規約は変更され得ます）。本リポジトリ作成時点の判断は docs/RESEARCH.md に記録しています。

## 費用0円の根拠

- 初期費用: ドメイン取得なし（pages.dev サブドメイン想定）、有料契約なし → 0円
- 月額: Cloudflare Pages Free / GitHub Free の無料枠内のみ。自動課金が発生する設定は行わない
- 無料枠の上限に達した場合は、課金ではなく更新頻度低下・機能制限で対応する方針

## ローカル起動

```bash
cd noctia && python3 -m http.server 8000
# http://localhost:8000/
```

## データについて（重要）

- `data/works.json` には実在の成年コミック **20件** を登録済み（2026-12-08、出典で発売日・税込価格・レーベルを検証のうえ `review_status: "published"` で昇格。詳細は docs/DATA_STATUS.md、各レコードの `verified_note` 参照）。
- `data/pending.json` は現在 0件（20件全件が昇格条件を満たした）。
- `data/demo-works.json` の3件は**実在しない動作確認用テストデータ**（`demo:true`、画面に DEMO バッジ表示、公開データと分離）。
- スキーマ例は `data/sample-schema.json`。
- 画像は `image_license_confirmed=true` のものだけ表示し、それ以外はプレースホルダ表示です（登録20件は全件 表紙画像なし＝プレースホルダ）。
- 店舗別購入特典・セール・販売元リンクは登録20件すべて未登録（未確認であり「特典なし」と断定したものではない）。

## 静的詳細ページ（SEO）

- `python3 scripts/gen_pages.py` で `works/<isbn>.html`（現在20件）を生成し、`sitemap.xml` を再構築する。各ページに固有 title/meta description/canonical/OGP/JSON-LD（Book/Product）、成人向け注意とトップの年齢ゲートへの導線を配置。
- SPAの作品カードは、公開済み（published）作品について静的詳細ページへ優先リンクする。

## 収益化について（未開始）

- **収益化は未開始**。アフィリエイト契約は一切結んでおらず、`data/affiliate.json` の `affiliate_id` は全店舗 空文字（未設定）。
- 構造のみ用意済み: 作品に販売元URL（stores[].url）がある場合のみ購入リンクを表示し、affiliate_id が空なら通常URL、設定済みなら各店舗の `url_template`（`{url}`/`{affiliate_id}`/`{isbn}` 置換）でリンクを生成する。url_template はプレースホルダ形式で、加入時に各プログラム公式の正式フォーマットへ差し替えること。
- 広告枠はプレースホルダ div（`ad-slot`、初期は非表示・空）をトップと詳細ページに配置したのみで、広告配信は行っていない。

## デプロイ手順（運営者が行う作業）

1. ~~GitHub アカウントで新規リポジトリを作成し、本ディレクトリを push~~ → 実施済み: https://github.com/dushisongben-hue/noctia
2. ~~Cloudflare Pages へ公開~~ → 実施済み: https://noctia-cmk.pages.dev （Freeプラン、Direct Upload、カスタムドメインなし）
3. 更新時: `scripts/gen_pages.py` を実行してから、サイト一式を zip 化し Cloudflare Pages へ再アップロード（または GitHub へ push）
4. Google Search Console へ登録（任意・未実施）

## 残存課題

- 静的詳細ページは生成済み（20件）だが、SPA側ページ（カレンダー等）はハッシュルーティングのまま。詳細ページの本番反映には再デプロイが必要
- 管理画面はブラウザ内ゲートのみで、複数人運用・サーバー側認証なし
- 登録は20件のみ。openBD経由で pending 投入→出典検証→公開の運用を継続する必要あり。特典・セール・販売元リンクは全件未登録
- セール/特典情報の自動取得は未実装（出典の利用許諾が確認できるフィードが限られるため手動登録が前提）
- 収益化は未開始（affiliate構造のみ。契約・ID設定は運営者の判断待ち）
