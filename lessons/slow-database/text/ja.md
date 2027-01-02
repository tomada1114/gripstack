## slide: full-scan

- heading: フルスキャンは行が増えるほど遅くなる
- text: インデックスを使えないと、全行を読むフルスキャン（PostgreSQL の実行計画では `Seq Scan`）になります。行が 10 倍なら読む量も 10 倍です。
- figure table: テーブルの行数
- figure read: 読む行数
- figure rows-10: 10 行
- figure rows-50: 50 行
- figure rows-100: 100 行

## slide: btree

- heading: B-tree は値をソートして持つ
- text: 標準の B-tree インデックスは、値をソートした状態で持ちます。目的の値の位置をすぐ絞り込めるため、行が増えても読む量はほとんど増えません。
- figure switch: 検索する値
- figure index: B-tree インデックス
- figure table: テーブルの行

## slide: column-order

- heading: 複合インデックスは列の順で並ぶ
- text: 複数の列で作る複合インデックスは、1 列目で並べ、同じ値の中を 2 列目で並べます。電話帳が名字順、同じ名字なら名前順なのと同じです。
- figure switch: 検索条件
- figure first-column: 部屋（1 列目）
- figure second-column: 日付（2 列目）
- figure room-a: 会議室 A
- figure room-b: 会議室 B
- figure room-c: 会議室 C
- figure date-1: 4/1
- figure date-3: 4/3
- figure date-9: 4/9
- figure date-18: 4/18
- figure search-room: 会議室 A
- figure search-both: A・4/9
- figure search-date: 4/9 だけ
- figure result-room: インデックスのまとまった範囲を読む
- figure result-both: インデックスで 1 か所に絞る
- figure result-date: 一致する行が散らばり、1 か所に絞れない

## slide: trigram

- heading: 部分一致の検索には GIN（`pg_trgm`）
- text: B-tree は先頭からソートするため `LIKE '%abc%'` に使えません。拡張機能 `pg_trgm` なら連続する 3 文字をすべて GIN に登録します。
- figure switch: 検索する文字
- figure pieces: 拡張機能 `pg_trgm` で GIN に登録する 3 文字
- figure omitted: ※ 前後の空白を含むものは省略

## slide: write-cost

- heading: 付けた分だけ書き込みは遅くなる
- text: 行を追加するたびに、すべてのインデックスにも書き込みます。すべての列には付けず、よく使う検索の条件や並び順に合わせて選びます。
- figure switch: インデックスの数
- figure table: テーブル
- figure indexes: インデックス
- figure writes: 1 行の追加で書き換える場所
- figure indexes-none: 0 個
- figure indexes-two: 2 個
- figure indexes-every: すべての列
- figure writes-none: 1 か所
- figure writes-two: 3 か所
- figure writes-every: 7 か所

## question: reads-all-rows

- situation: `users` テーブルには `(email)` の B-tree インデックスだけがあります。
- question: フルスキャンになるのはどれ？

### option: where-email

- text: `WHERE email = 'a@example.com'`
- reason: B-tree インデックスをたどって該当する行だけを読めます。

### option: where-name

- text: `WHERE name = '佐藤'`
- reason: `name` にインデックスがないため、テーブルをフルスキャンします。

### option: order-by-email

- text: `ORDER BY email LIMIT 10`
- reason: インデックス内で `email` 順に並んでいるため、先頭から 10 件たどるだけで済みます。

## question: phone-book

- situation: 電話帳は「名字 → 名前」の順に並んでいます。
- question: すぐに見つからないのは？

### option: surname

- text: 名字が「佐藤」の人
- reason: 名字で並んでいるので、1 か所にまとまっています。

### option: full-name

- text: 「佐藤 花子」さん
- reason: 佐藤の中が名前順なので、すぐ見つかります。

### option: first-name

- text: 名前が「花子」の人
- reason: どの名字の中にもいる可能性があるので、全ページをめくることになります。

## question: read-the-plan

- situation: 遅い検索の実行計画を PostgreSQL の `EXPLAIN` で見ると、`Seq Scan` と出ました。
- question: 何が起きている？

### option: every-row

- text: テーブルの全行を順番に読んでいる
- reason: フルスキャンのことです。使えるインデックスがないときなどに出るので、検索条件と既存のインデックスを見比べます。

### option: index

- text: インデックスを順に読んでいる
- reason: それは `Index Scan` です。

### option: waiting

- text: ほかの処理が終わるのを待っている
- reason: ほかの処理によるロック待ちなどは実行計画には出ません。

## challenge: orders-slow

- heading: 注文が増えて検索が遅くなった
- task: すべてのテストに合格するように、インデックスを 1 つずつ選んでください。
- pass: 速い
- fail: 遅い
- explanation: インデックスは検索条件と並び順に合わせて選びます。`(user_id, created_at)` は会員ごとに日時順でソートされているため、その会員の最新の注文だけをすぐ取り出せます。注文が少なくても多くても読む量は変わりません。
- explanation: 型番の部分一致検索には、文字列の中の連続する 3 文字をすべて登録する GIN（`pg_trgm`）を使います。

### test: few-orders

- text: 注文が少ない会員の最新の注文がすぐ表示される

### test: many-orders

- text: 注文が多い会員の最新の注文もすぐ表示される

### test: partial-item

- text: 型番の部分一致検索の結果がすぐ表示される

### decision: history

- text: 注文履歴（新しい順）のインデックス

#### option: user

- text: `(user_id)` B-tree
- reason many-orders: その会員の注文を全件読んでから新しい順にソートするため、注文が多い会員ほど遅くなります。

#### option: created

- text: `(created_at)` B-tree
- reason few-orders: 全会員の注文を新しい順にたどり、対象会員の最新分がそろうまで読みます。注文が少ない会員ほど読む行が増えます。

#### option: user-created

- text: `(user_id, created_at)` B-tree

### decision: item-search

- text: 型番検索のインデックス

#### option: btree

- text: `(item)` B-tree
- reason partial-item: B-tree は先頭の文字からソートされているため部分一致には使えず、テーブルをフルスキャンしています。

#### option: trigram

- text: `(item)` GIN（`pg_trgm`）
