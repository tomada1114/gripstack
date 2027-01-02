# Screens and flows

What each screen contains, its states and its copy. The look is in
[../design.md](../design.md), the rules every screen follows in
[../design/ux-guidelines.md](../design/ux-guidelines.md), and a working mock of the
challenge in [../design/mock/challenge.html](../design/mock/challenge.html).

Copy is quoted in both languages because its exact wording was decided; the prose around
it is English.

## 1. Map

```mermaid
flowchart LR
  Root["Language choice<br>/"] --> Top["Top<br>/ja/ , /en/"]
  Search["Search result"] --> Lesson["Lesson of one theme<br>/ja/themes/{theme}/"]
  Top --> Lesson
  Top --> Practice["Solve without theme names, also review<br>/ja/practice/"]
  Top --> Privacy["Privacy<br>/ja/privacy/"]
  Lesson --> Lesson
  Lesson --> Practice
  Practice -. "revealed after solving" .-> Lesson
```

| Screen                                 | URL                   | Role                                                         | In the first view                               |
| -------------------------------------- | --------------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| Language choice                        | `/`                   | The reader picks the display language; nothing redirects     | The name, the headline, two language buttons    |
| Top                                    | `/ja/`, `/en/`        | Say what the site is for, then pick a change and a theme     | The headline, the main button, the moving tests |
| Lesson                                 | `/ja/themes/{theme}/` | Lecture, quiz and finish of one theme                        | The first slide of the lecture                  |
| Solve without theme names, also review | `/ja/practice/`       | Questions and challenges of every theme; review happens here | One question                                    |
| Privacy                                | `/ja/privacy/`        | What is stored and how to delete it                          | The heading and what is stored after logging in |

Login has no URL of its own; it opens in a small window from the header (section 4).
Theme slugs are in [requirements.md](requirements.md) section 3.1.

| Change (ja / en)                               | On the switch (ja / en)     | Slug           |
| ---------------------------------------------- | --------------------------- | -------------- |
| データやアクセスの増加 / Growth                | `増加` / `Growth`           | `growth`       |
| 仕様変更 / New requirements                    | `仕様変更` / `Requirements` | `requirements` |
| 外部からの攻撃 / Attacks                       | `攻撃` / `Attacks`          | `attacks`      |
| 意図しないデータ漏洩 / Leaks without an attack | `漏洩` / `Leaks`            | `leaks`        |
| 外の事情 / Outside events                      | `外の事情` / `Outside`      | `outside`      |
| 障害や操作ミス / Failures and mistakes         | `障害とミス` / `Failures`   | `failures`     |

## 2. Screens

### 2.0 Header and footer

- **Ordinary header:** the logo (to the top), the language (`EN` / `日本語`), `ログイン`
  / `Log in`. After logging in, the last one becomes a person icon, because no name is
  stored. Nothing else is added, and there is no light/dark switch: the operating
  system's setting decides.
- **Lesson header:** `×` (to the top) and a thin progress bar in three parts (lecture,
  quiz, finish), only. A part fills slide by slide or question by question.
- **Footer:** `Gripstack`, `このサイトについて` / `About`, `プライバシー` / `Privacy`.

### 2.1 Language choice (`/`)

- Centred: the logo, `変化に強い設計を、自分で決める。` and
  `Designs that withstand change, decided by you.`, and two buttons, `日本語` and
  `English`. Nothing else.
- No redirect by IP or `Accept-Language`, and no cookie.
- A URL in an unsupported language (`/ko/themes/slow-database/`) shows the notice in
  2.6.

### 2.2 Top (`/ja/`, `/en/`)

Four things, in this order.

1. **Headline and the tests**
   - H1: `変化に強い設計を、` and the blue line `自分で決める。` /
     `Designs that withstand change,` and `decided by you.`
   - One line: `データの増加、仕様変更、攻撃。そのとき困らない設計の選び方を学びます。`
     / `More data, new requirements, attacks. Learn to choose designs that hold up.`
   - Main button `やってみる` / `Try one`, to the lesson of `slow-database`.
   - The figure is the test list of that lesson's challenge. It goes from `0 / 3` to
     `3 / 3` once, as in the recording, and stays there. It is not operated.
2. **Continue** (only when logged in with at least one solved item; one line):
   `続きから: {theme}` / `Continue: {theme}`, with `復習 {N}` / `Review {N}` beside it
   when there is something to review. With no progress the line is absent; there is no
   "0 done".
3. **`どの変化に備える？`** / `Which change are you designing for?`
   - A switch over the six changes; only the chosen change's themes show. A card is the
     theme's name, which is a question, and opens the lesson.
   - Logged in, the card of a finished theme carries `クリア` / `Cleared`.
   - Under the cards, one link: `テーマ名を隠して解く` /
     `Solve without the theme names`.
   - A theme that does not exist yet is one line, `準備中: …`, never a card.
4. **Closing band:** `まずは、遅い検索を速くしよう。` /
   `Start by making a slow search fast.` and `やってみる`.

### 2.3 Lesson

- Opens on the first slide of the lecture, with no page in between. Section 3 has the
  steps.
- `<title>`: `DB が重いとき、何から手を付けるか | Gripstack` /
  `Where to start when the database is slow | Gripstack`.
- Below the lesson, as static HTML, for a reader who wants to read first and for search
  engines: the whole lecture as text, and the other themes of the same change.
- When not logged in, one line at the very bottom offers login (4.1).

### 2.4 Solve without theme names, also review

- Until an item is solved, the theme's name and slug appear nowhere: not on screen, not
  in `<title>`, not in the URL. The URL stays `/ja/practice/`; a reload uses an opaque
  `?q={hash}`.
- Two tabs: `復習 {N}` / `Review {N}` and `ぜんぶ` / `All`. It starts on review when
  there is any. Review exists only when logged in; otherwise there are no tabs.
- **Enters review:** a question whose first pick was not the answer, a challenge whose
  reasons were shown, and an item the reader added with `あとで復習`. **Leaves:** when a
  later attempt here gets there without that.
- **Order of `All`:** logged in, unsolved items of themes already touched, then every
  theme; otherwise every theme.
- Once solved, the origin is revealed, `増加 / DB が重いとき、何から手を付けるか`, with
  `次の問題` / `Next one` and `このテーマを開く` / `Open this theme`.
- Empty review: `復習はぜんぶ終わり。` / `All caught up.` and `ぜんぶから解く` /
  `Solve from all`.

### 2.5 Privacy

H1 `プライバシー`, two short sections:

1. What is stored after logging in: the user number GitHub or Google issued, solved
   questions and challenges with their time, and the review list. No email address, no
   name. A cookie tells whether you are logged in. Deletion is in the login window;
   after it, backups kept against failure hold the data for at most 7 more days.
2. What is not used: advertising and third-party tracking. For a reader who is not
   logged in, no learning record is kept, on the server or on the device.

### 2.6 States shared by every screen

Headings, slides, questions, options and code are in the static HTML and appear at once.

| State                          | When                                                                                                | Japanese                                                                           | English                                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Recording loading              | The tests are run before the recording arrived; shown in the test list, whose height is reserved    | `結果を読み込んでいます...`                                                        | `Loading the results...`                                                                               |
| Recording failed               | The file could not be fetched. The choices stay; the lecture, the quiz and the next theme stay open | `結果を読み込めませんでした。` `[もう一度]`                                        | `Could not load the results.` `[Try again]`                                                            |
| Login cancelled or failed      | Back from GitHub or Google without a session; one line at the top                                   | `ログインを完了できませんでした。`                                                 | `Sign-in did not complete.`                                                                            |
| Saving failed                  | Logged in, three retries failed; one line under the item, the next one stays open                   | `記録できませんでした。` `[もう一度]`                                              | `Couldn’t save your progress.` `[Try again]`                                                           |
| 404                            | No such path                                                                                        | `ページが見つかりません。` `[トップへ戻る]`                                        | `Page not found.` `[Back to home]`                                                                     |
| Offline, lesson already open   | The connection drops; everything is in memory, so the lesson works to the end. Only saving fails    | (no notice)                                                                        | (no notice)                                                                                            |
| Offline, opening another page  | The page could not be fetched; the current screen stays, with a bar at the bottom                   | `オフラインです。通信が戻ってから次のページを開いてください。` `[再試行]`          | `You are offline. Reconnect to open the next page.` `[Retry]`                                          |
| Display language not available | An unsupported language prefix; no redirect, links to the same path in both languages               | `指定された言語はまだ用意されていません。日本語で同じページを開けます: /ja/{path}` | `This language is not available yet. Open this page in Japanese (/ja/{path}) or English (/en/{path}).` |

## 3. A lesson

### 3.1 The order, always

One thing per screen. When a step ends, the next slides in from the side. The browser's
back button goes back one step; `×` leaves.

| Step              | The reader                      | On screen                                                       | Ends when                            |
| ----------------- | ------------------------------- | --------------------------------------------------------------- | ------------------------------------ |
| Lecture           | Reads one slide at a time       | A heading, one figure, one short text, `次へ` / `Next`          | The last slide                       |
| Quiz              | Picks one option                | The situation, one question, 3 or 4 options                     | The answer is picked; `次へ` appears |
| Finish: challenge | Makes decisions, runs the tests | One line of situation, the tests, the decisions, `テストを実行` | Every test passes; `クリア` appears  |
| Finish: practice  | Picks one option                | As the quiz, with a longer situation                            | The last question is answered        |

- A miss never stops the flow, and the word "wrong" is never used.
- **Question:** the picked option opens its reason under it. If it is not the answer,
  the other options stay pickable. When the answer is picked, the reasons of all options
  can be opened.
- The last screen's main button is `次のテーマ` / `Next theme`, and beside it, as a
  link, `あとで復習` / `Review later` when logged in. After the last ready theme it is
  `テーマ名を隠して解く`.

### 3.2 The challenge

From top to bottom: the heading (what happened), one line of what to do, the tests, the
decisions, the main button, the source line.

| Element                     | Japanese                                                           | English                                                         |
| --------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------- |
| Heading of the tests, count | `テスト` `{n} / {m} 合格`                                          | `Tests` `{n} / {m} passing`                                     |
| While running               | `実行中`                                                           | `Running`                                                       |
| Main button                 | `テストを実行`                                                     | `Run the tests`                                                 |
| After the first failed run  | `落ちた理由は、次の実行から出ます。まず自分で考えてみてください。` | `The reasons appear from the next run. Think it through first.` |
| Cleared                     | `クリア` `{n} 回目の実行で合格`                                    | `Cleared` `Passed on run {n}`                                   |
| Again                       | `もう一度解く`                                                     | `Solve it again`                                                |
| Source, recorded            | `結果は {product} で実際に動かして確かめました。`                  | `These results come from real runs on {product}.`               |
| Source, re-enacted          | `結果は手元で再現した環境で確かめました。`                         | `These results come from a local re-enactment.`                 |

- **Before the first run** the tests show the state the system is in now, without
  reasons.
- The main button is off until every decision has a pick.
- **Running** shows the results one test after another, about 0.45 s apart. With reduced
  motion they appear together.
- **From the second failed run on**, each failed test shows its reason under its name.
  Changing a pick keeps the last result until the next run.
- **Cleared** replaces the decisions with the explanation of why the design works.
- Opening the challenge again starts from run 1.

### 3.3 Lesson `slow-database` in full

Names: JA `DB が重いとき、何から手を付けるか`, EN
`Where to start when the database is slow`.

**Lecture**

| Slide          | Heading (ja / en)                                                    | Text, Japanese                                                                                                                    | Text, English                                                                                                                                                      | Figure                                                 |
| -------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| `full-scan`    | `行が増えると、検索は遅くなる` / `More rows, slower searches`        | `使えるインデックスがない検索では、DB はテーブルの行を全部読みます。行が 10 倍になれば、読む量も 10 倍です。`                     | `Without an index it can use, the database reads every row of the table. Ten times the rows means ten times the reading.`                                          | A column of rows, all lit; the column grows            |
| `btree`        | `B-tree は値を並べて持つ` / `A B-tree keeps values in order`         | `B-tree のインデックスは、値を並べ替えた状態で持ちます。探す値の場所へすぐ行けるので、行が増えても読む量はほとんど変わりません。` | `A B-tree index keeps the values sorted. The database goes straight to the right place, so more rows hardly mean more reading.`                                    | Sorted values; one short path lit                      |
| `column-order` | `列の順番で、並び方が決まる` / `Column order decides the sorting`    | `2 つの列で作ると、1 つ目の列で並べ、同じ値の中を 2 つ目の列で並べます。電話帳が、名字の中を名前で並べるのと同じです。`           | `With two columns, entries are sorted by the first, then by the second within equal values, as a phone book sorts first names within a surname.`                   | A phone book: surname groups, first names inside       |
| `trigram`      | `途中の文字で探すなら GIN` / `Use GIN for text in the middle`        | `B-tree は先頭の文字から探すので、%abc% には使えません。pg_trgm を使えば、3 文字ずつに分けて GIN に登録できます。`                | `A B-tree searches from the first character, so it cannot serve %abc%. In PostgreSQL, pg_trgm splits text into three-character pieces and a GIN index holds them.` | One word split into overlapping three-character pieces |
| `write-cost`   | `付けた分だけ、書き込みは遅くなる` / `Every index slows down writes` | `インデックスは、行が増えるたびに更新されます。だから全部の列に付けるのではなく、よく使う検索に合わせて選びます。`                | `Every new row updates every index. So do not index every column; choose for the searches you run often.`                                                          | One row arriving, three indexes updating               |

**Quiz**

| ID               | Situation and question                                                                                                                                             | Options (the answer in bold) and their reasons                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reads-all-rows` | `users テーブルには、(email) の B-tree だけがあります。` `全部の行を読むのはどれ？` / `The users table has only a B-tree on (email).` `Which one reads every row?` | `WHERE email = 'a@example.com'`: `値が決まっているので、B-tree で場所が分かります。` / `The value is known, so the B-tree finds its place.` **`WHERE name = '佐藤'`** (en `'Smith'`): `name のインデックスがないので、全部の行を読みます。` / `No index covers name, so every row is read.` `ORDER BY email LIMIT 10`: `もう並んでいるので、先頭から 10 行読むだけです。` / `They are already sorted, so it reads the first 10.`                                                                                       |
| `phone-book`     | `電話帳は、名字、名前の順に並んでいます。` `すぐに見つからないのは？` / `A phone book is sorted by surname, then first name.` `Which is slow to find?`             | `名字が「佐藤」の人` / `Everyone named Smith`: `名字で並んでいるので、1 か所にまとまっています。` / `Sorted by surname, they are all in one place.` `「佐藤 花子」さん` / `Mary Smith`: `佐藤の中が名前順なので、すぐ見つかります。` / `First names are sorted within Smith.` **`名前が「花子」の人`** / **`Everyone called Mary`**: `どの名字の中にもいるかもしれないので、全部めくることになります。` / `They may be under any surname, so you turn every page.`                                                     |
| `read-the-plan`  | `検索が遅いので EXPLAIN を見ると、Seq Scan と出ました。` `何が起きている？` / `A search is slow, and EXPLAIN says Seq Scan.` `What is happening?`                  | **`テーブルの行を順に全部読んでいる`** / **`It reads every row in turn`**: `使えるインデックスがないときなどに出ます。検索の条件と、あるインデックスを見比べます。` / `Common when no index fits. Compare the condition with the indexes you have.` `インデックスを順に読んでいる` / `It walks an index`: `それは Index Scan です。` / `That is an Index Scan.` `ほかの処理が終わるのを待っている` / `It waits for another query`: `待っているかどうかは、実行計画には出ません。` / `Waiting does not show in a plan.` |

**Challenge** (`orders-slow`)

| Element    | Japanese                                                                    | English                                                  |
| ---------- | --------------------------------------------------------------------------- | -------------------------------------------------------- |
| Heading    | `注文が増えて、検索が遅くなりました`                                        | `Orders grew, and searches became slow`                  |
| What to do | `3 つのテストに全部合格するように、インデックスを 1 つずつ選んでください。` | `Pick one index for each, so that all three tests pass.` |
| Results    | `速い` `遅い`                                                               | `Fast` `Slow`                                            |

| Test           | Japanese                                 | English                                             |
| -------------- | ---------------------------------------- | --------------------------------------------------- |
| `few-orders`   | `注文の少ない会員の履歴がすぐ表示される` | `A member with few orders sees the history at once` |
| `many-orders`  | `注文の多い会員の履歴もすぐ表示される`   | `So does a member with many orders`                 |
| `partial-item` | `型番の一部で検索してもすぐ表示される`   | `Searching by part of an item code is instant`      |

| Decision (ja / en)                                                    | Option                                              | Fails          | Reason                                                                                                                                                                                                                          |
| --------------------------------------------------------------------- | --------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `history`: `注文履歴のインデックス` / `Index for the order history`   | `user`: `(user_id)`, B-tree                         | `many-orders`  | `会員の注文を全部読んでから、新しい順に並べ替えています。多い会員ほど遅くなります。` / `It reads all of the member's orders and then sorts them. The more orders, the slower.`                                                  |
|                                                                       | `created`: `(created_at)`, B-tree                   | `few-orders`   | `新しい順に全会員の注文を見ていき、この会員の注文を探しています。少ない会員ほど、なかなか見つかりません。` / `It walks everyone's orders from the newest, looking for this member's. The fewer there are, the longer it takes.` |
|                                                                       | **`user-created`**: `(user_id, created_at)`, B-tree | none           | (explained when cleared)                                                                                                                                                                                                        |
| `item-search`: `型番検索のインデックス` / `Index for the item search` | `btree`: `(item)`, B-tree                           | `partial-item` | `B-tree は先頭の文字から探すので、途中の文字での検索には使えません。注文を全部調べています。` / `A B-tree searches from the first character, so it cannot serve text in the middle. Every order is read.`                       |
|                                                                       | **`trigram`**: `(item)`, GIN (`pg_trgm`)            | none           | (explained when cleared)                                                                                                                                                                                                        |

Explanation when cleared:

- JA:
  `インデックスは、検索のしかたに合わせて選びます。(user_id, created_at) なら、その会員の注文だけを新しい順に取り出せるので、注文が少なくても多くても速いままです。`
  `途中の文字で探すなら、文字列を 3 文字ずつに分けて登録する pg_trgm の GIN が使えます。`
- EN:
  `Choose an index for the way you search. With (user_id, created_at) the database takes just that member's orders, newest first, so it stays fast for few orders and for many.`
  `For text in the middle, use a GIN index with pg_trgm, which stores the text in three-character pieces.`

## 4. Login, progress, logout, deletion

```mermaid
sequenceDiagram
  participant U as Reader (browser)
  participant A as API, same origin
  participant O as GitHub / Google
  participant D as Database

  Note over U: Every lesson works without login and leaves no record
  U->>A: Log in (the current path is the return target)
  A->>O: OAuth authorization
  O->>A: Callback (only the user number is used)
  A->>D: Create or find the account
  A->>U: Back to the same path, with the login cookie
  U->>A: Fetch my progress
  A->>U: Solved items and review list
  Note over U: After each question or challenge
  U->>A: Send that item's result
  A->>D: One row per person and item
```

### 4.1 Not logged in

- The header button and the person icon open the same popover:

```text
+-------------------------------------+
| ログイン                       [閉] |
+-------------------------------------+
| ログインすると学習状況を            |
| 記録できます。                      |
| [GitHub でログイン]                 |
| [Google でログイン]                 |
| 保存する内容: プライバシー          |
+-------------------------------------+
```

- JA: `ログインすると学習状況を記録できます。` `[GitHub でログイン]`
  `[Google でログイン]`, and the link `保存する内容` to `/ja/privacy/`.
- EN: `Log in to save your progress.` `[Continue with GitHub]` `[Continue with Google]`,
  and the link `What we store` to `/en/privacy/`.
- **In a lesson:** one line at the very bottom, `ログインすると学習状況を記録できます。`
  / `Log in to save your progress.`, which opens the popover. It covers nothing, has no
  close button and is not rationed.

### 4.2 Right after logging in

- What was solved before is not carried over; progress starts with the next question.
- The reader returns to the page they were on, and progress is fetched and shown. There
  is no "you are logged in" message.

### 4.3 Logged in

```text
+-------------------------------------+
| アカウント                     [閉] |
+-------------------------------------+
| GitHub  つながっています            |
| Google  [つなぐ]                    |
| 記録: 12 問、復習 2                 |
| [ログアウト]                        |
| [アカウントと記録を削除]            |
+-------------------------------------+
```

- **Connected logins:** `つながっています` / `Connected`, and `[つなぐ]` / `[Connect]`
  for the other. With both connected each has `[外す]` / `[Disconnect]`; the last one
  cannot be removed.
- **The other login already has its own progress:** the two are never merged.
  - JA:
    `この Google アカウントには別の記録があります。先にそちらでログインし、アカウントを削除してからつないでください。`
  - EN:
    `This Google account already has its own progress. Log in with it and delete that account first, then connect it here.`
- **No progress yet:** one extra line for someone who used the other login before. JA
  `前に別の方法でログインしていたら、そちらで入り直してください。` / EN
  `Used a different login before? Log in with that one.`
- **Count:** `記録: {N} 問、復習 {M}` / `Saved: {N} solved, {M} to review`.
- **Log out:** `[ログアウト]` / `[Log out]`. Ends the session on the server; progress
  stays and returns at the next login.
- **Delete:** `[アカウントと記録を削除]` / `[Delete account and progress]`, confirmed in
  place.
  - JA: `アカウントと学習の記録を削除します。元に戻せません。削除しますか？`
    `[削除する]` `[キャンセル]`
  - EN: `Delete your account and progress? This cannot be undone.` `[Delete]` `[Cancel]`
  - Afterwards the header returns to `ログイン` and shows `削除しました。` / `Deleted.`
