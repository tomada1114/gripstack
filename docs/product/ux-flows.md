# Screens and flows

What each screen contains, its states and its copy. The look is in
[../design.md](../design.md), the rules every screen follows in
[../design/ux-guidelines.md](../design/ux-guidelines.md), and a working mock in
[../design/mock/final.html](../design/mock/final.html).

Copy is quoted in both languages because its exact wording was decided; the prose around
it is English.

## 1. Map

```mermaid
flowchart LR
  Root["Language choice<br>/"] --> Top["Top<br>/ja/ , /en/"]
  Search["Search result"] --> Theme["Theme, also scene 1<br>/ja/{field}/{theme}/"]
  Top --> Theme
  Top --> Symptoms["Solve from symptoms, also review<br>/ja/symptoms/"]
  Top --> Privacy["Privacy<br>/ja/privacy/"]
  Theme --> Scene2["Scenes 2-6<br>/ja/{field}/{theme}/{scene}/"]
  Scene2 --> Scene2
  Scene2 --> Symptoms
  Symptoms -. "revealed after solving" .-> Theme
```

| Screen                           | URL                            | Role                                                      | In the first view                                        |
| -------------------------------- | ------------------------------ | --------------------------------------------------------- | -------------------------------------------------------- |
| Language choice                  | `/`                            | The reader picks the display language; nothing redirects  | The name, the headline, two language buttons             |
| Top                              | `/ja/`, `/en/`                 | Break something on the spot, then pick a familiar symptom | The headline, the seat figure, (desktop) the main button |
| Theme, also scene 1              | `/ja/{field}/{theme}/`         | Someone arriving from search touches scene 1 at once      | Step 1 of scene 1                                        |
| Scenes 2–6                       | `/ja/{field}/{theme}/{scene}/` | Another symptom of the same theme                         | Step 1 of that scene                                     |
| Solve from symptoms, also review | `/ja/symptoms/`                | Solve with theme names hidden; review happens here too    | Step 1 of the current scene                              |
| Privacy                          | `/ja/privacy/`                 | What is stored and how to delete it                       | The heading and what is stored after logging in          |

Login has no URL of its own; it opens in a small window from the header (section 4).

| Field (ja / en)                 | Slug           | First theme                     | URL                                  |
| ------------------------------- | -------------- | ------------------------------- | ------------------------------------ |
| データベース / Databases        | `db`           | 排他制御 / Locking              | `/ja/db/locking/`                    |
| セキュリティ / Security         | `security`     | 認可 / Authorization            | `/ja/security/authorization/`        |
| 通信 / APIs                     | `web`          | CORS / CORS                     | `/ja/web/cors/`                      |
| システム / Systems              | `system`       | 非同期処理とキュー / Queues     | `/ja/system/queues/`                 |
| コードの組み立て / Architecture | `architecture` | 決まりの重複 / Duplicated rules | `/ja/architecture/duplicated-rules/` |

Slugs of `locking` scenes 2–6: `negative-stock`, `tx-still-sells-twice`,
`table-lock-stalls-others`, `duplicate-from-retry`, `merch-oversell`.

## 2. Screens

### 2.0 Header and footer

- **Ordinary header:** the logo (to the top), the language (`EN` / `日本語`), `ログイン`
  / `Log in`. After logging in, the last one becomes a person icon, because no name is
  stored. Nothing else is added, and there is no light/dark switch: the operating
  system's setting decides.
- **Scene header:** `×` (to the top) and a thin progress bar in four parts, only.
- **Footer:** `Gripstack`, `このサイトについて` / `About`, `プライバシー` / `Privacy`.

### 2.1 Language choice (`/`)

- Centred: the logo, `壊して、直して、つかむ。` and `Break it. Fix it. Get a grip.`, and
  two buttons, `日本語` and `English`. Nothing else.
- No redirect by IP or `Accept-Language`, and no cookie.
- A URL in an unsupported language (`/ko/db/locking/`) shows the notice in 2.7.

### 2.2 Top (`/ja/`, `/en/`)

Four things, in this order.

1. **Headline and the figure that moves**
   - H1: `壊して、直して、` and the blue line `つかむ。` / `Break it. Fix it.` and
     `Get a grip.`
   - One line: `手を動かして身につける、エンジニアの基礎。` /
     `Engineering fundamentals you learn by doing.`
   - Main button `やってみる` / `Try one`. Not shown on a phone, where the figure sits
     right under the headline.
   - The figure is step 1 of the first scene. Once the seat is sold twice, `なぜ？`
     continues to step 2 of that scene.
2. **Continue** (only when logged in with at least one solved scene; one line):
   `続きから: {symptom}` / `Continue: {symptom}`, with `復習 {N}` / `Review {N}` beside
   it when there is something to review. With no progress the line is absent; there is
   no "0 done".
3. **`こんなこと、なかった？`** / `Ever seen one of these?`
   - A switch over the five fields; only the chosen field's symptom cards show. A card
     is the symptom with the theme name small beneath it, and opens the theme.
   - Logged in, a card carries progress such as `3/6`.
   - Under the cards, one link: `テーマ名を隠して解く` /
     `Solve without the theme names`.
   - A theme that does not exist yet is one line, `準備中: …`, never a card.
4. **Closing band:** `まずは、同じ席を2回売ろう。` / `Start by selling one seat twice.`
   and `やってみる`.

### 2.3 Theme, also scene 1

- Opens on step 1 of scene 1, with no page in between.
- `<title>`: `排他制御: 同じ席が 2 人に売れるのはなぜか | Gripstack` /
  `Locking: why the same seat sells to two people | Gripstack`.
- Below the scene, as static HTML, for a reader who wants to read first and for search
  engines:
  - H2 `排他制御とは`, the one-sentence meaning, and the text of "Tell me more".
  - The list of the theme's scenes, any of which can be opened. Solved ones are marked
    when logged in.

### 2.4 Scenes 2–6

- Same steps as scene 1. The heading is the symptom and never names the theme.
- The main button of step 4 is `次の問題` / `Next one`; after scene 6 it is
  `テーマ名を隠して解く`.
- When not logged in, one line at the very bottom of the scene offers login (4.1). Scene
  1 has it too.

### 2.5 Solve from symptoms, also review

- Until step 4, the theme name and slug appear nowhere: not on screen, not in `<title>`,
  not in the URL. The URL stays `/ja/symptoms/`; a reload uses an opaque `?q={hash}`.
- Two tabs: `復習 {N}` / `Review {N}` and `ぜんぶ` / `All`. It starts on review when
  there is any. Review exists only when logged in; otherwise there are no tabs.
- **Enters review:** a scene whose first picked fix did not work, and one the reader
  added with `あとで復習`. **Leaves:** when the first pick here is right.
- **Order of `All`:** logged in, unsolved scenes of themes already touched, then every
  theme; otherwise every theme.
- Step 4 reveals the origin, `データベース / 排他制御`, with `次の問題` and
  `このテーマを開く`.
- Empty review: `復習はぜんぶ終わり。` / `All caught up.` and `ぜんぶから解く` /
  `Solve from all`.

### 2.6 Privacy

H1 `プライバシー`, two short sections:

1. What is stored after logging in: the user number GitHub or Google issued, solved
   scenes with their time, and the review list. No email address, no name. A cookie
   tells whether you are logged in. Deletion is in the login window; after it, backups
   kept against failure hold the data for at most 7 more days.
2. What is not used: advertising and third-party tracking. For a reader who is not
   logged in, no learning record is kept, on the server or on the device.

### 2.7 States shared by every screen

Headings, symptoms and code are in the static HTML and appear at once.

| State                                  | When                                                                                            | Japanese                                                                                      | English                                                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Recording loading                      | A fix is picked before the recording arrived; shown inside its frame, whose height is reserved  | `記録データを読み込んでいます...`                                                             | `Loading recorded run...`                                                                              |
| Recording failed                       | The file could not be fetched. The totals and one sample run in the HTML keep the scene going   | `全順序の記録データを読み込めませんでした（代表例のみ表示しています）。` `[記録を再読み込み]` | `Could not load the full recording data (showing one sample run).` `[Reload recording]`                |
| Login cancelled or failed              | Back from GitHub or Google without a session; one line at the top                               | `ログインを完了できませんでした。`                                                            | `Sign-in did not complete.`                                                                            |
| Saving failed                          | Logged in, three retries failed; one line under the scene, the next scene stays open            | `記録できませんでした。` `[もう一度]`                                                         | `Couldn’t save your progress.` `[Try again]`                                                           |
| 404                                    | No such path                                                                                    | `ページが見つかりません。` `[トップへ戻る]`                                                   | `Page not found.` `[Back to home]`                                                                     |
| Offline, scene already open            | The connection drops; everything is in memory, so the scene works to the end. Only saving fails | (no notice)                                                                                   | (no notice)                                                                                            |
| Offline, opening another page          | The page could not be fetched; the current screen stays, with a bar at the bottom               | `オフラインです。通信が戻ってから次のページを開いてください。` `[再試行]`                     | `You are offline. Reconnect to open the next page.` `[Retry]`                                          |
| Display language not available         | An unsupported language prefix; no redirect, links to the same path in both languages           | `指定された言語はまだ用意されていません。日本語で同じページを開けます: /ja/{path}`            | `This language is not available yet. Open this page in Japanese (/ja/{path}) or English (/en/{path}).` |
| Programming language not in this theme | Later, when a theme lacks the reader's language; shown in TypeScript                            | `このテーマは TypeScript のみ公開中です。`                                                    | `This theme is currently available in TypeScript only.`                                                |

## 3. A scene

### 3.1 Four steps, always

One question per screen, without scrolling. When a step ends, the next slides in from
the side. The browser's back button goes back; `×` leaves.

| Step              | The reader                         | On screen                                                        | Ends when                                                                      |
| ----------------- | ---------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1. Break it       | Causes the symptom by hand         | One line of request, the figure, things to press                 | The symptom happened; `なぜ？` appears                                         |
| 2. Find it        | Presses the line that is the cause | One line of question, the code split by statement                | A cause line is pressed; what happened there opens between the lines           |
| 3. Fix it         | Picks a fix                        | A large number, the recorded runs, three fixes                   | A fix that works; `名前を知る` appears, and the other fixes can still be tried |
| 4. Learn the name | Sees what was learned              | The name, one line of meaning, one question about their own code | `次の問題`, or `くわしく`                                                      |

- A miss never stops the flow, and the word "wrong" is never used.
- **Long explanation lives only in `くわしく` / `Tell me more`:** why it worked, the
  fixed code, why the failing fix fails, when and on what it was recorded, and
  `あとで復習` / `Review later` when logged in.
- Progress is judged by the first fix picked, never by motion or speed.

**What moves in scene 1 of the first five themes**

| Theme            | Step 1                                                                      | Shape of the recording in step 3                      |
| ---------------- | --------------------------------------------------------------------------- | ----------------------------------------------------- |
| Locking          | Advance two people in turn and sell one seat twice                          | One dot per possible order                            |
| Authorization    | Change one digit in the URL of your invoice and open someone else's         | A person × operation table, allowed or refused        |
| CORS             | Press send on the published site; the answer is stopped before your eyes    | The three stations of a request, and where it stopped |
| Queues           | Pull the plug anywhere during an order; the order is there, the mail is not | One large card per stopping point (4–12)              |
| Duplicated rules | Change the quantity until the screen and the invoice differ by one yen      | Large cards with each screen's amount                 |

The number of cases decides the shape: 4 to 12 are labelled cards, dozens are dots.

### 3.2 Scene `The same seat was sold to two people` in full

The people are 佐藤 (blue) and 鈴木 (purple) in Japanese, Ann (blue) and Ben (purple) in
English.

**Step 1. Break it**

| Element                           | Japanese                                   | English                                      |
| --------------------------------- | ------------------------------------------ | -------------------------------------------- |
| Request                           | `同じ席を、2人に売ってみて。`              | `Sell the same seat to both of them.`        |
| The three stations                | `空いてる？` `チケットを出す` `席を埋める` | `Is it free?` `Print ticket` `Take the seat` |
| What the seat check shows         | `空席` `売切`                              | `Free` `Sold`                                |
| Buttons                           | `佐藤` `鈴木`                              | `Ann` `Ben`                                  |
| Sold twice (replaces the request) | `2人に売れた！` → `なぜ？`                 | `Sold twice!` → `Why?`                       |
| Sold once                         | `1人だけ。交互に押すと…？` → `もう一回`    | `Only once. Try taking turns…` → `Again`     |

- Each press advances that person one station. All 20 orders end exactly as recorded on
  the real PostgreSQL. Someone who looks after the seat is sold stops there.
- The left and right arrow keys work too, only while the focus is inside the figure.

**Step 2. Find it**

| Element                   | Japanese                                                                                                                      | English                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Question                  | `割り込まれたのは、どの行のせい？`                                                                                            | `Which line let Ben slip in?`                                              |
| Lines 1 and 2 (the cause) | The heading becomes `見てから埋めるまでに、すき間がある。`; 鈴木 slides in between the lines with `お、まだ空席だ！` → `直す` | `There’s a gap between looking and taking.` / `Oh, still free!` → `Fix it` |
| Line 3 (`INSERT`)         | `ここは、空席だと信じて出しただけ。`                                                                                          | `This one just trusted that the seat was free.`                            |
| Line 4 (`UPDATE`)         | `もう遅い。空席だと決めたのは、もっと前。`                                                                                    | `Too late. That was decided earlier.`                                      |

```ts
const [s] = await sql`SELECT owner FROM seats WHERE id = ${id}`;
if (s.owner !== null) return false;
await sql`INSERT INTO bookings VALUES (${id}, ${user})`;
await sql`UPDATE seats SET owner = ${user} WHERE id = ${id}`;
```

Line IDs in order: `read-seat`, `check-free`, `insert-booking`, `write-seat`. The first
two are the cause.

**Step 3. Fix it**

| Element                          | Japanese                                                           | English                                                    |
| -------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| Question → does not work → works | `どう直す？` → `まだ、割り込める。` → `直った。`                   | `How would you fix it?` → `Ben still slips in.` → `Fixed.` |
| Under the number                 | `{orders}通り中、2人に売れた数`                                    | `of {orders} orders sold it twice`                         |
| Under the dots, at first         | `点にさわると、その順番が見える`                                   | `Touch a dot to see its order`                             |
| With a dot chosen                | The row of initials and `2人に売れた` / `鈴木は待った` / `1人だけ` | `Sold twice` / `Ben waited` / `Sold once`                  |
| Source                           | `PostgreSQL 14.24 で全部の順番を実行`                              | `Every order, run on PostgreSQL 14.24`                     |
| Next                             | `名前を知る`                                                       | `What’s it called?`                                        |

| Fix                  | Japanese            | English                    | Code beside it        | Sold twice / orders |
| -------------------- | ------------------- | -------------------------- | --------------------- | ------------------- |
| (before)             |                     |                            |                       | 18 / 20             |
| `transaction`        | `まとめて実行する`  | `Wrap it in a transaction` | `BEGIN … COMMIT`      | 170 / 182           |
| `for_update`         | `先に席を押さえる`  | `Hold the seat first`      | `FOR UPDATE`          | 0 / 36              |
| `conditional_update` | `確認と更新を1文で` | `Check and take at once`   | `WHERE owner IS NULL` | 0 / 24              |

- The number moves from its previous value and stops; the dots change over from one end.
- Dots are drawn from the recording's runs. Of the 182 orders, the 12 safe ones are
  numbers 1, 2, 6, 17, 42, 91, 92, 141, 166, 177, 181 and 182.
- The dots act as one slider: drag sideways, arrow keys, or the ‹ › buttons. Dragging
  vertically scrolls the page.
- The row of initials follows `log`. A step that waited is drawn as a ring. A step that
  did nothing (`skip`) and the end of a wait (`resumed`) are not drawn.

**Step 4. Learn the name**

| Element                       | Japanese                                                  | English                                         |
| ----------------------------- | --------------------------------------------------------- | ----------------------------------------------- |
| Name                          | `排他制御`                                                | `Locking`                                       |
| Meaning                       | `1人が終わるまで、次の人を入れない。`                     | `Nobody else gets in until you’re done.`        |
| Question about their own code | `あなたのコードに、SELECT してから UPDATE する所、ない？` | `Does your code SELECT first and UPDATE later?` |
| Buttons                       | `次の問題` `くわしく`                                     | `Next one` `Tell me more`                       |

**Tell me more** (a sheet from the bottom, with the code of the working fix picked last)

| Element              | Japanese                                                                                                                                                    | English                                                                                                                                                       |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heading              | `なぜ直った？`                                                                                                                                              | `Why did that work?`                                                                                                                                          |
| Cause                | `見てから埋めるまでの間に、もう1人が割り込めるのが原因でした。こういう不具合を競合状態（race condition）と呼びます。`                                       | `Someone else could slip in between looking and taking. That kind of bug is called a race condition.`                                                         |
| `for_update`         | `FOR UPDATE を付けて読むと、その席の行に鍵がかかります。鈴木は佐藤が終わるまで待ち、待ったあとに「売切」を読みます。`                                       | `Reading with FOR UPDATE locks that seat’s row. Ben waits until Ann is done, and then reads that the seat is sold.`                                           |
| `conditional_update` | `確認と更新を1つの UPDATE にすると、間がなくなります。あとから来た人は更新が0件になり、売切だとわかります。`                                                | `With the check and the update in one UPDATE, there is no gap. Whoever comes second updates 0 rows and knows the seat is sold.`                               |
| The fix that fails   | `BEGIN と COMMIT で囲むだけでは、ふつうの SELECT は待ちません（PostgreSQL の初期設定 READ COMMITTED）。だから182通りのうち170通りで、まだ2人に売れました。` | `Wrapping the code in BEGIN and COMMIT does not make a plain SELECT wait (READ COMMITTED, the PostgreSQL default). So 170 of 182 orders still sold it twice.` |
| Source               | `PostgreSQL 14.24 で 2026-12-30 に実行`                                                                                                                     | `Run on PostgreSQL 14.24, 2026-12-30`                                                                                                                         |

The fixed code, shown shortened on screen:

```ts
// for_update
const book = (id: ID, u: ID) =>
  sql.begin(async (tx) => {
    const [s] = await tx`
      SELECT owner FROM seats
      WHERE id = ${id} FOR UPDATE`;
    if (s.owner !== null) return false;
    await tx`INSERT INTO bookings
      VALUES (${id}, ${u})`;
    await tx`UPDATE seats
      SET owner = ${u} WHERE id = ${id}`;
    return true;
  });
```

```ts
// conditional_update
const book = (id: ID, u: ID) =>
  sql.begin(async (tx) => {
    const r = await tx`UPDATE seats
      SET owner = ${u} WHERE id = ${id}
      AND owner IS NULL`;
    if (r.count === 0) return false;
    await tx`INSERT INTO bookings
      VALUES (${id}, ${u})`;
    return true;
  });
```

`transaction` is the original four statements wrapped in `sql.begin`.

## 4. Login, progress, logout, deletion

```mermaid
sequenceDiagram
  participant U as Reader (browser)
  participant A as API, same origin
  participant O as GitHub / Google
  participant D as Database

  Note over U: Every scene works without login and leaves no record
  U->>A: Log in (the current path is the return target)
  A->>O: OAuth authorization
  O->>A: Callback (only the user number is used)
  A->>D: Create or find the account
  A->>U: Back to the same path, with the login cookie
  U->>A: Fetch my progress
  A->>U: Solved scenes and review list
  Note over U: After each scene
  U->>A: Send that scene's result
  A->>D: One row per person and scene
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
- **In a scene:** one line at the very bottom, `ログインすると学習状況を記録できます。`
  / `Log in to save your progress.`, which opens the popover. It covers nothing, has no
  close button and is not rationed.

### 4.2 Right after logging in

- What was solved before is not carried over; progress starts with the next scene.
- The reader returns to the page they were on, and progress is fetched and shown. There
  is no "you are logged in" message.

### 4.3 Logged in

```text
+-------------------------------------+
| アカウント                     [閉] |
+-------------------------------------+
| GitHub  つながっています            |
| Google  [つなぐ]                    |
| 記録: 12 場面、復習 2               |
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
- **Count:** `記録: {N} 場面、復習 {M}` / `Saved: {N} scenes, {M} to review`.
- **Log out:** `[ログアウト]` / `[Log out]`. Ends the session on the server; progress
  stays and returns at the next login.
- **Delete:** `[アカウントと記録を削除]` / `[Delete account and progress]`, confirmed in
  place.
  - JA: `アカウントと学習の記録を削除します。元に戻せません。削除しますか？`
    `[削除する]` `[キャンセル]`
  - EN: `Delete your account and progress? This cannot be undone.` `[Delete]` `[Cancel]`
  - Afterwards the header returns to `ログイン` and shows `削除しました。` / `Deleted.`
