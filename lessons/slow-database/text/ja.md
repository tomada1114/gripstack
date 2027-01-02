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
