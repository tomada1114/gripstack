# Requirements

What Gripstack has to do. The screens are in [ux-flows.md](ux-flows.md), the rules every
screen follows in [../design/ux-guidelines.md](../design/ux-guidelines.md), and how each
part is built in the skill that owns the subject.

**The concept: the reader becomes able to decide on a design that withstands change.**
Data and traffic grow, requirements change, someone attacks, data leaks without an
attack, an outside service stops, a person makes a mistake. A reader who has never met
the options cannot think of them, and cannot ask an AI agent for them either.

The reader can already write code and has touched a server: a junior engineer and up,
who builds with AI agents or reviews what they wrote.

## 1. Scope

- Six kinds of change, 28 themes, in Japanese and English. One theme is one lesson.
- **The site opens to the public when the first six themes are ready**, one for each
  kind of change. Until it exists, a theme appears only as one plain line of text
  (`準備中: …`).
- A theme is chosen because an engineer has to decide it at work. How easily it turns
  into an exercise never decides; section 2.3 has a form for those that do not.
- **Display languages can be added** without rewriting a lesson. Code in a lesson is
  TypeScript or SQL, kept in its own files, and is not offered in a second programming
  language.
- **A mobile app must stay possible.** Teaching material is also published as JSON, the
  server is a plain REST API, and the rules of a lesson and of learning progress know no
  screen.

Left out, so no screen, table or endpoint is built for it:

- AI grading and free-text answers.
- Judging a design as "too much". A lecture may mention the cost of a choice; no option
  fails only because it prepares for more than is needed.
- Points, streaks, rankings, lives, time limits and sound.
- Advertising and third-party tracking.
- Running a reader's own code or SQL, and a database inside the browser.
- Offline use through a Service Worker.

## 2. Features

### 2.1 A lesson

- Every lesson runs in the same order: **lecture, quiz, finish**. The finish is a
  challenge (2.2) or, where a challenge does not fit, practice questions (2.3).
- **Lecture:** 3 to 6 slides. One slide says one thing with one figure.
- **Quiz:** 3 to 5 questions, each about one situation with 3 or 4 options and one
  answer. Every option has a one-line reason. A wrong pick shows its reason and the
  reader picks again.
- No typing. Everything is a tap, a click or a key press, and one screen asks one thing.
- All lessons work without logging in, and any part can be opened in any order.

### 2.2 The challenge

- A system has met one change and something no longer works. The reader sees 3 or 4
  **tests**, most of them failing, and makes 2 or 3 **decisions**, each by picking one
  of 2 or 3 options.
- **Run the tests.** Each test passes or fails for that combination. When all pass, the
  challenge is cleared, and the screen says on which run.
- Exactly one combination passes every test. Each wrong option fails because something
  really breaks, and looks like a design an AI agent could well propose.
- **The first run that fails shows only which tests failed.** From the second failed run
  on, each failed test also says why. The reader gets one chance to think first.
- A test is worded as a state (`注文が多い会員の最新の注文もすぐ表示される`), never as a
  measured number. Times and row counts stay in the recording.
- Results come from running every combination for real, not from a guess. What cannot be
  caused for real, such as the loss of a whole region or stolen credentials, is
  re-enacted locally, and the screen says so.

### 2.3 Practice questions

The finish of a theme whose result cannot be recorded, or whose answer depends on
circumstances more than on behaviour. 2 or 3 questions in the quiz's form, one per
screen, each with a longer situation. At least two of them show the same decision with
one fact changed, so that the answer changes too.

### 2.4 Solving without the theme's name

Questions and challenges of every theme, mixed, with the theme's name hidden until each
is solved. With the name in view, half the answer is given away.

### 2.5 Progress (logged in only)

- An **item** is a quiz question, a practice question or a challenge. Kept per person:
  which items are solved and when, and the review list. Nothing else.
- A theme is finished when every item of its finish is solved.
- Progress lives on the server only. Nothing about learning is written to the device,
  and what was solved before logging in is not carried over.
- A question enters the review list when the first pick is not the answer; a challenge,
  when its reasons had to be shown; either, when the reader asks for it. It leaves when
  a later attempt gets there without that.
- A failed save never blocks the reader: three automatic retries, then one line with a
  button.

### 2.6 Account

- Log in with GitHub or Google. No password, no email login.
- One person can connect both, by hand, from the account window.
- Deleting the account removes the account and all progress at once.
- No email address, name, picture, IP address, device information or provider token is
  stored. What is stored is the number the provider gave the user.

### 2.7 Content delivery

- The same lesson files produce the web pages and a JSON form that does not know the
  web.
- Pages are static. When the API is down, every lesson can still be read and solved.

## 3. Curriculum

### 3.1 The 28 themes

Bold marks the first six. A theme sits under the change it mainly prepares for; the URL
does not contain the change, so a theme can move. The site reads this list, with the
English names, from `lessons/themes.yaml`.

| No. | Change                             | Theme (slug)                                                       | Finish    |
| --- | ---------------------------------- | ------------------------------------------------------------------ | --------- |
| 1   | Growth (`growth`)                  | **DB が重いとき、何から手を付けるか** (`slow-database`)            | Challenge |
| 2   |                                    | キャッシュした値をいつ捨てるか (`cache-invalidation`)              | Challenge |
| 3   |                                    | どこで動かし、どう増やすか (`hosting-and-scaling`)                 | Practice  |
| 4   |                                    | 今すぐやるか、後でやるか (`background-jobs`)                       | Challenge |
| 5   |                                    | 同じものを 2 人が同時に変えたら (`concurrent-updates`)             | Challenge |
| 6   |                                    | 費用をどこで抑えるか (`cost-control`)                              | Practice  |
| 7   | New requirements (`requirements`)  | どの種類の DB に置くか (`choosing-a-database`)                     | Practice  |
| 8   |                                    | ほかのテーブルの値を、参照するかコピーするか (`reference-or-copy`) | Challenge |
| 9   |                                    | 進み具合や状態をどう表すか (`modelling-state`)                     | Challenge |
| 10  |                                    | **業務のルールをどこに書くか（DDD）** (`business-rules`)           | Challenge |
| 11  |                                    | 1 つのアプリのままか、分けるか (`splitting-an-app`)                | Practice  |
| 12  |                                    | 使われている API をどう変えるか (`changing-an-api`)                | Challenge |
| 13  |                                    | 動いている DB のテーブルをどう変えるか (`changing-a-table`)        | Challenge |
| 14  | Attacks (`attacks`)                | ログイン中であることを、どこで覚えるか (`sessions`)                | Challenge |
| 15  |                                    | **外からの入口を、どこで絞るか** (`public-entrances`)              | Challenge |
| 16  | Leaks without an attack (`leaks`)  | だれに何を許すか (`authorization`)                                 | Challenge |
| 17  |                                    | **ログインを自分で持つか、任せるか** (`owning-login`)              | Practice  |
| 18  |                                    | 画像やファイルをどこに置き、だれに見せるか (`file-storage`)        | Challenge |
| 19  |                                    | 本番のデータを、開発やログにどこまで渡すか (`production-data`)     | Challenge |
| 20  | Outside events (`outside`)         | 頼っている相手が遅い、落ちている (`slow-dependencies`)             | Challenge |
| 21  |                                    | 外部サービスを直接呼ぶか、間に 1 枚はさむか (`wrapping-services`)  | Challenge |
| 22  |                                    | **「消してほしい」にどう応えるか（退会）** (`account-deletion`)    | Challenge |
| 23  | Failures and mistakes (`failures`) | どこまでを「全部成功か、全部なし」にするか (`transaction-scope`)   | Challenge |
| 24  |                                    | 同じ依頼が 2 回届いたら (`duplicate-requests`)                     | Challenge |
| 25  |                                    | 新しいバージョンをどう出すか (`releasing`)                         | Challenge |
| 26  |                                    | 本番を、だれがどう触れるようにするか (`production-access`)         | Challenge |
| 27  |                                    | 何が起きたら、だれに知らせるか（監視） (`monitoring`)              | Practice  |
| 28  |                                    | **どこまで戻せるようにするか（バックアップ）** (`backups`)         | Challenge |

Mistakes whose fix is always the same, such as SQL injection, XSS or a secret in the
page source, leave nothing to decide and get no theme. A lecture names them where they
belong.

### 3.2 The first six themes

`slow-database` is written in full in [ux-flows.md](ux-flows.md). Each of the others is
written there when its theme is built; its decisions, options and tests are in its
issue.

| Theme              | What has changed                                                       | What the reader decides                                                                |
| ------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `slow-database`    | Orders grew, and searches are slow                                     | The index for the order history; the index for the item search                         |
| `business-rules`   | The way a cancellation fee is calculated keeps changing                | Where the calculation lives; where "already cancelled" is checked                      |
| `public-entrances` | An image generator that costs money per call is opened to the internet | From where the database is reachable; what a limit counts by; what caps the total cost |
| `owning-login`     | Invoices go out by mail, or no mail is ever sent                       | Practice: what to keep about a person                                                  |
| `account-deletion` | A member asks to be deleted, and the orders have to stay               | What happens to the member's row; how the photos are deleted                           |
| `backups`          | Someone deletes rows by mistake, or a production credential is stolen  | What is kept; where it is kept; how a restore is proven                                |

## 4. Evidence behind the recordings

### 4.1 `slow-database`

PostgreSQL 16.16, 2027-01-02. 2,000,000 orders, 40,000 members, one of whom has 5% of
the orders. "Rows read" is from `EXPLAIN ANALYZE` in the recorder, whose tests expect
exactly these numbers. The time is the average of 50 clients at once, from a separate
run on data of the same shape.

| Query                           | Index                   | Rows read | Time     | Test |
| ------------------------------- | ----------------------- | --------- | -------- | ---- |
| Latest 20 of a member with few  | `(user_id)`             | 52        | 2.6 ms   | Pass |
|                                 | `(created_at)`          | 934,992   | 1,044 ms | Fail |
|                                 | `(user_id, created_at)` | 20        | 1.4 ms   | Pass |
| Latest 20 of a member with many | `(user_id)`             | 100,000   | 1,434 ms | Fail |
|                                 | `(created_at)`          | 381       | 1.4 ms   | Pass |
|                                 | `(user_id, created_at)` | 20        | 0.8 ms   | Pass |
| `item LIKE '%…%'`               | `(item)` B-tree         | 2,000,000 | 2,566 ms | Fail |
|                                 | `(item)` GIN, `pg_trgm` | 17        | 9 ms     | Pass |

With no index at all, every query reads all rows and takes about 3 s. The test is the
number of rows read, because time differs on every run. Nothing sits between 400 and
100,000 rows, so a limit of 1,000 separates pass from fail with room on both sides.

The item search has no `ORDER BY`. With `ORDER BY created_at DESC LIMIT 20`, picking
`(created_at)` for the history lets the planner walk that index in place of a full scan,
and the reason shown for the B-tree on `(item)` would be wrong. Without it, all six
combinations give the scans above.

### 4.2 Measured for later themes

PostgreSQL 14.24, 2026-12-30. Two runs of the same script gave identical recordings.

| Case                      | Fix                      | Possible orders | Orders that go wrong    |
| ------------------------- | ------------------------ | --------------- | ----------------------- |
| One seat, two buyers      | None                     | 20              | 18                      |
|                           | Wrapped in a transaction | 182             | 170                     |
|                           | `SELECT … FOR UPDATE`    | 36              | 0                       |
|                           | Conditional `UPDATE`     | 24              | 0                       |
| One payment, two requests | Wrapped in a transaction | 182             | 170                     |
|                           | `REPEATABLE READ`        | 182             | 0 (one side gets 40001) |
|                           | `SERIALIZABLE`           | 182             | 0 (one side gets 40001) |
|                           | `SELECT … FOR UPDATE`    | 36              | 0                       |
|                           | Conditional `UPDATE`     | 24              | 0                       |
|                           | Unique constraint        | 92              | 0 (one side gets 23505) |

- **Authorization**, on a real HTTP server and PostgreSQL: with UUIDs as IDs another
  user's invoice was still readable and editable; fixing only reading left editing open;
  checking the owner on both gave 404 for both.
- **Order and confirmation mail**, stopped at every point: sending after saving loses
  the mail at one point; sending before saving mails without an order at one point;
  saving the send request in the same transaction loses nothing and mails twice at one
  point.

## 5. Limits

- Designed for 10,000 registered users. For 100,000 only the first bottleneck is written
  down; nothing is built for it in advance.
- Losing up to one day of learning progress in a disaster is acceptable.
- Text, code and touch-target limits are in
  [../design/ux-guidelines.md](../design/ux-guidelines.md).

## 6. Rules for a public repository

- No key or secret in code, in a CI log, in an issue or in a pull request.
- No licence file: reading is welcome, reuse of the material or the code is not granted.
- A pull request from outside gets no preview deployment and no secret.

## 7. Not tried yet

- Recording the challenges of `business-rules`, `public-entrances`, `account-deletion`
  and `backups`. Their tests are so far judged on paper; an option that does not fail
  for real is replaced before the theme is written.
- Better Auth with a placeholder email for every user and with the IP, user-agent and
  token columns empty.
