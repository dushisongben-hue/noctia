# データベース設計

現行は JSON ファイル（data/works.json）＋ localStorage。以下は将来 Cloudflare D1 / Supabase へ移行する際のテーブル定義。

```sql
CREATE TABLE publishers (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE authors    (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE labels     (id TEXT PRIMARY KEY, name TEXT NOT NULL, publisher_id TEXT REFERENCES publishers(id));
CREATE TABLE stores     (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, url TEXT);
CREATE TABLE works (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, author_id TEXT REFERENCES authors(id),
  publisher_id TEXT REFERENCES publishers(id), label_id TEXT REFERENCES labels(id),
  release_date DATE, price INTEGER, isbn TEXT UNIQUE, format TEXT CHECK(format IN ('paper','ebook','doujin')),
  genres TEXT, cover_url TEXT, image_license_confirmed INTEGER DEFAULT 0,
  review_status TEXT DEFAULT 'pending' CHECK(review_status IN ('pending','approved','rejected')),
  demo INTEGER DEFAULT 0, source TEXT, fetched_at TEXT, created_at TEXT, updated_at TEXT
);
CREATE TABLE bonuses (
  id TEXT PRIMARY KEY, work_id TEXT NOT NULL REFERENCES works(id),
  store_id TEXT REFERENCES stores(id), type TEXT, condition TEXT, period TEXT
);
CREATE TABLE sales (
  id TEXT PRIMARY KEY, work_id TEXT NOT NULL REFERENCES works(id),
  store_id TEXT REFERENCES stores(id), discount_percent INTEGER, ends_at DATE, note TEXT
);
CREATE TABLE work_stores (
  work_id TEXT REFERENCES works(id), store_id TEXT REFERENCES stores(id),
  price INTEGER, url TEXT, PRIMARY KEY (work_id, store_id)
);
CREATE INDEX idx_works_release ON works(release_date);
CREATE INDEX idx_works_status ON works(review_status);
```

移行方針: JSON の各フィールドは上記カラムと1対1対応。review_status=approved のみ公開クエリ対象とする。
