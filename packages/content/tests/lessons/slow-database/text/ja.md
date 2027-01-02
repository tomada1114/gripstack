## slide: full-scan

- heading: フルスキャンは行が増えるほど遅くなる
- text: 使えるインデックスがないと、全行を順に読むフルスキャン（実行計画では Seq Scan）になります。行が 10 倍なら読む量も 10 倍です。
- figure rows: 読んだ行

## slide: column-order

- heading: 複合インデックスは列の順で並ぶ
- text: 複数の列で作る複合インデックスは、1 列目で並べ、同じ値の中を 2 列目で並べます。電話帳が名字順、同じ名字なら名前順なのと同じです。

## slide: trigram

- heading: 部分一致の検索には GIN（pg_trgm）
- text: B-tree は先頭からソートするため `LIKE '%abc%'` に使えません。拡張機能 pg_trgm なら 3 文字ずつ切り出して GIN に登録します。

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

## question: second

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

## question: third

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

## challenge: orders-slow

- heading: 注文が増えて検索が遅くなった
- task: すべてのテストに合格するように、インデックスを 1 つずつ選んでください。
- pass: 速い
- fail: 遅い
- explanation: インデックスは検索条件と並び順に合わせて選びます。`(user_id, created_at)` は会員ごとに日時順でソートされているため、その会員の最新の注文だけをすぐ取り出せます。注文が少なくても多くても読む量は変わりません。
- explanation: 型番の部分一致検索には、文字列を 3 文字ずつ切り出して登録する GIN（pg_trgm）を使います。

### test: few-orders

- text: 注文が少ない会員の最新の注文がすぐ表示される

### test: many-orders

- text: 注文が多い会員の最新の注文もすぐ表示される

### test: partial-item

- text: 型番の部分一致検索がすぐ表示される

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

- text: `(item)` GIN（pg_trgm）
