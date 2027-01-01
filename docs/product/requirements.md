# Requirements

What Gripstack has to do. The purpose and the non-goals are in
[../product.md](../product.md), the screens in [ux-flows.md](ux-flows.md), the rules
every screen follows in [../design/ux-guidelines.md](../design/ux-guidelines.md), and
how each part is built in the skill that owns the subject.

## 1. Scope

| Stage          | What is in it                                                                       |
| -------------- | ----------------------------------------------------------------------------------- |
| First build    | 5 themes, one per field, 6 scenes each (30 scenes), in TypeScript, Japanese/English |
| Second check   | One of those themes also in Python, to prove that a language can be added           |
| Public release | All 26 themes, 159 scenes                                                           |
| Later          | A mobile app, more programming languages, more display languages                    |

The five first themes are locking, authorization, CORS, queues and duplicated rules.
They are first because each needs a different kind of recording and a different figure,
so the shape of a scene is proven on all five before 21 more themes copy it.

Until all 26 themes are ready the site is not announced, and an unfinished theme appears
only as one plain line of text (`準備中: …`).

## 2. Features

### 2.1 Solving a scene

- Every scene runs the same four steps: break it, find the line, fix it, learn the name.
- No typing. Everything is a tap, a click or a key press.
- A wrong pick never stops the reader. A line that is not the cause answers with a
  one-line clue; a fix that does not work answers with the number of recorded runs that
  still fail.
- All scenes work without logging in.

### 2.2 Themes and symptoms

- A theme page opens directly on its first scene, with a short explanation and the list
  of its scenes below.
- "Solve from symptoms" shows scenes without naming the theme until the last step. With
  the title of a theme in view, the answer to its scenes is given away.

### 2.3 Progress (logged in only)

- Kept per person: which scenes are solved and when, and the review list. Nothing else.
- Progress lives on the server only. Nothing about learning is written to the device,
  and what was solved before logging in is not carried over.
- A scene enters the review list when the first fix picked does not work, or when the
  reader asks for it. It leaves when a later attempt gets the first pick right.
- A failed save never blocks the reader: three automatic retries, then one line with a
  button.

### 2.4 Account

- Log in with GitHub or Google. No password, no email login.
- One person can connect both, by hand, from the account window.
- Deleting the account removes the account and all progress at once.
- No email address, name, picture, IP address, device information or provider token is
  stored. What is stored is the number the provider gave the user.

### 2.5 Content delivery

- The same scene files produce the web pages and a JSON form that does not know the web.
- Pages are static. When the API is down, every scene can still be read and solved.

## 3. Curriculum

### 3.1 The six roles of a theme's scenes

| Scene                       | Role                                                                              |
| --------------------------- | --------------------------------------------------------------------------------- |
| 1. The basic case           | Find and fix the cause of the most common symptom                                 |
| 2. A different look         | The same cause, a different symptom on screen                                     |
| 3. The fix that fails       | A plausible fix does not work, and the recording shows it                         |
| 4. The side effect          | The fix works and makes something else slow, blocked or awkward; choose a balance |
| 5. The confusing neighbour  | A similar symptom whose cause belongs to a neighbouring theme                     |
| 6. The diagnosis at the end | No theme name and no hint, from cause to fix                                      |

### 3.2 The 26 themes

Each theme has its own small system, partly built already, that contains only what the
theme needs. XSS has nine scenes; every other theme has six.

| Field (slug)                  | Theme                      | System                       | First symptom                                               | Evidence                           |
| ----------------------------- | -------------------------- | ---------------------------- | ----------------------------------------------------------- | ---------------------------------- |
| Databases (`db`)              | Transactions               | Sending points               | The sender's points drop, the receiver gets nothing         | Every stopping point               |
|                               | **Locking**                | Seat booking                 | The same seat was sold to two people                        | Every interleaving                 |
|                               | N+1 queries                | Company message board        | Only the list gets slow as posts grow                       | Number of SQL statements issued    |
|                               | Indexes and query plans    | Parcel tracking              | Search is slow at production size                           | Pages read                         |
|                               | Table design               | Class enrolment              | The address was corrected and the old one is still there    | Rows before and after an update    |
| Security (`security`)         | Login and sessions         | Members' video site          | Logged out, still in                                        | Requests and responses             |
|                               | **Authorization**          | Invoices                     | Changing the number in the URL shows someone else's invoice | Every user × every operation       |
|                               | SQL injection              | Property search              | One search input returned every row                         | The SQL received and its result    |
|                               | XSS (9 scenes)             | Recipe reviews               | Opening a review rewrites the reader's page                 | A real browser                     |
|                               | CSRF and cookies           | Member settings              | Visiting another site changed the settings                  | A real browser                     |
|                               | Secrets and public config  | A diary app                  | The key is in the page source and the database is readable  | Requests and responses             |
| APIs and the web (`web`)      | Methods and status codes   | Stock registration API       | It failed and the screen says it worked                     | Requests and responses             |
|                               | **CORS**                   | Admin screen on another host | It works locally and is blocked once published              | A real browser                     |
|                               | Pagination                 | Job listings                 | The same job appears on the next page                       | Every result with inserts, deletes |
|                               | Compatibility              | An API used by an app        | Changing the API crashed the old app                        | Old and new × old and new          |
|                               | Webhooks                   | Payment notifications        | A forged notification confirmed the order                   | Requests and responses             |
| System design (`system`)      | Caching                    | Product page                 | The price changed and the old one is shown                  | Every interleaving                 |
|                               | Idempotency                | Donation payment             | Two presses, two charges                                    | Interleavings and stopping points  |
|                               | Timeouts and retries       | Shipping quotes              | One slow external API stops the whole site                  | Simulation                         |
|                               | **Queues**                 | Order confirmation mail      | The order exists and the mail never came                    | Every stopping point               |
|                               | Adding servers             | Booking site                 | With two servers the login sometimes drops                  | Every routing                      |
| Architecture (`architecture`) | **Duplicated rules**       | Quote and invoice            | The screen and the invoice differ by one yen                | Every screen after a change        |
|                               | Splitting responsibilities | Timesheets                   | Fixing the screen broke the totals                          | Behaviour and places changed       |
|                               | Direction of dependencies  | Sending notifications        | Replacing the mail service means editing everything         | Behaviour and places changed       |
|                               | Module boundaries          | Orders and stock             | Every stock change breaks orders                            | Behaviour and places changed       |
|                               | Representing state         | Delivery status              | "Cancelled" and "out for delivery" at once                  | Every combination of states        |

### 3.3 The scenes of the first five themes

Drafts. The symptom in the `Locking` column's first row is written in full in
[ux-flows.md](ux-flows.md); the others are written when their theme is built.

| Scene | Locking                                                    | Authorization                                                              | CORS                                                                | Queues                                           | Duplicated rules                                                |
| ----- | ---------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| 1     | The same seat was sold to two people                       | Changing the number in the URL shows someone else's invoice                | The admin screen cannot reach the API once published                | The order exists and the mail never came         | The screen and the invoice differ by one yen                    |
| 2     | Stock goes to −1                                           | The list is right, and the CSV export contains another company's rows      | GET works and only saving fails                                     | The mail came and there is no order              | The discount rule differs between the screen and the admin side |
| 3     | Wrapped in a transaction, and it still sells twice         | IDs were made hard to guess; anyone who has the URL still sees the invoice | Only the screen's request settings were changed, not the server     | Sending was moved before saving                  | Only the tax rate became a shared constant                      |
| 4     | Locking the whole table makes bookings of other seats wait | Restricted to the owner, and now accounting cannot see it either           | Every origin is allowed, and requests with credentials now fail     | With resending, the same mail arrives twice      | Shared, and a request to change only one side cannot be met     |
| 5     | Sold twice, and the cause is a resend (idempotency)        | Someone else's data is visible, and the cause is a cache                   | It looks like a network error, and the cause is a 500 on the server | The mail never comes, and the cause is a timeout | The amounts differ, and the cause is a stale cache              |
| 6     | Overselling in a live sale                                 | Grades at a tutoring school                                                | An embedded booking page                                            | The welcome mail after signing up                | Calculating shipping                                            |

### 3.4 Order of the work

1. The five first themes, end to end, in TypeScript and both display languages.
2. One theme in Python as well, to check that scene, recording, code and text really
   separate.
3. The other 21 themes, moving round the fields so that none falls behind.
4. Public release.

## 4. Evidence behind the recordings

Measured on PostgreSQL 14.24, 2026-12-30. Two runs of the same script gave identical
recordings.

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
- **Duplicated rules**, arithmetic only: 3 items at 333 yen with 8% tax give 1,077 yen
  when each line is rounded down and 1,078 yen when the total is. Sharing the tax rate
  changes nothing; sharing the calculation makes them agree.

How sure each kind of evidence is:

| Strength | Themes                                           | Treatment                                                                                     |
| -------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Strong   | Interleavings and stopping points, authorization | Every possible case is executed                                                               |
| Medium   | CORS, XSS, CSRF                                  | Needs a real browser and has not been tried yet; the screen names the browser version         |
| Weak     | Timeouts and retries                             | Time and load differ on every run; a simulation with fixed conditions, labelled as one        |
| Weakest  | Architecture                                     | Judge only "what breaks and how many places change for this request", never a matter of taste |

## 5. Limits

- Designed for 10,000 registered users. For 100,000 only the first bottleneck is written
  down; nothing is built for it in advance.
- Losing up to one day of learning progress in a disaster is acceptable.
- Hosting starts on the free plan.
- Text, code and touch-target limits are in
  [../design/ux-guidelines.md](../design/ux-guidelines.md).

## 6. Rules for a public repository

- No key or secret in code, in a CI log, in an issue or in a pull request.
- No licence file: reading is welcome, reuse of the material or the code is not granted.
- A pull request from outside gets no preview deployment and no secret.

## 7. Not tried yet

- Recordings from a real browser (CORS, XSS, CSRF), the load simulation, and N+1 through
  an ORM.
- Python code against a real PostgreSQL. The SQL order matched on a fake database.
- Better Auth with a placeholder email for every user and with the IP, user-agent and
  token columns empty.
- An exported Next.js site and the API served by one Worker.
- Whether the target reader recognises the symptoms as their own. Every scene text is a
  draft until someone has tried it.
