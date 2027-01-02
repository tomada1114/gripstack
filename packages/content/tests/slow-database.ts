import type { ChallengeDraft } from "../src/entities/challenge.ts";
import type { LessonDraft } from "../src/entities/lesson.ts";
import type { QuestionDraft } from "../src/entities/question.ts";
import type { RecordingFile, TestResults } from "../src/entities/recording.ts";
import type { WordingDraft } from "../src/entities/wording.ts";

// The first lesson, with the copy settled in the screen-flow document and the results
// measured on PostgreSQL 16.16. Every test starts from it and breaks one thing.

/** The item at a position that the test knows to be filled. */
export function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new RangeError(`nothing at ${String(index)}`);
  }
  return item;
}

export function wording(ja: string, en: string): WordingDraft {
  return { ja, en };
}

function slide(id: string, heading: WordingDraft, text: WordingDraft) {
  return { id, heading, text, figure: {}, code: null };
}

function sql(name: string, source: string) {
  return { name, source };
}

const fullScan = {
  ...slide(
    "full-scan",
    wording(
      "フルスキャンは行が増えるほど遅くなる",
      "Full scans slow down as rows grow",
    ),
    wording(
      "使えるインデックスがないと、全行を順に読むフルスキャン（実行計画では Seq Scan）になります。行が 10 倍なら読む量も 10 倍です。",
      "Without an index it can use, the database does a full scan: it reads every row (Seq Scan in the plan). Ten times the rows means ten times the reading.",
    ),
  ),
  figure: { rows: wording("読んだ行", "Rows read") },
};

const columnOrder = slide(
  "column-order",
  wording("複合インデックスは列の順で並ぶ", "A composite index sorts in column order"),
  wording(
    "複数の列で作る複合インデックスは、1 列目で並べ、同じ値の中を 2 列目で並べます。電話帳が名字順、同じ名字なら名前順なのと同じです。",
    "An index on several columns sorts by the first, then by the second within equal values, as a phone book sorts first names within a surname.",
  ),
);

const trigram = slide(
  "trigram",
  wording(
    "部分一致の検索には GIN（pg_trgm）",
    "For partial matches, use GIN (pg_trgm)",
  ),
  wording(
    "B-tree は先頭からソートするため `LIKE '%abc%'` に使えません。拡張機能 pg_trgm なら 3 文字ずつ切り出して GIN に登録します。",
    "A B-tree sorts from the first character, so it cannot serve `LIKE '%abc%'`. The pg_trgm extension takes overlapping three-character pieces and a GIN index stores them.",
  ),
);

/** A question with its settled copy, under another ID when one is given. */
export function phoneBook(id = "phone-book"): QuestionDraft {
  return {
    id,
    situation: wording(
      "電話帳は「名字 → 名前」の順に並んでいます。",
      "A phone book is sorted by surname, then first name.",
    ),
    question: wording("すぐに見つからないのは？", "Which is slow to find?"),
    options: [
      {
        id: "surname",
        text: wording("名字が「佐藤」の人", "Everyone named Smith"),
        reason: wording(
          "名字で並んでいるので、1 か所にまとまっています。",
          "Sorted by surname, they are all in one place.",
        ),
        code: null,
      },
      {
        id: "full-name",
        text: wording("「佐藤 花子」さん", "Mary Smith"),
        reason: wording(
          "佐藤の中が名前順なので、すぐ見つかります。",
          "First names are sorted within Smith.",
        ),
        code: null,
      },
      {
        id: "first-name",
        text: wording("名前が「花子」の人", "Everyone called Mary"),
        reason: wording(
          "どの名字の中にもいる可能性があるので、全ページをめくることになります。",
          "They may be under any surname, so you turn every page.",
        ),
        code: null,
      },
    ],
    answer: "first-name",
  };
}

function results(few: boolean, many: boolean, partial: boolean): TestResults {
  return {
    "few-orders": { pass: few, measured: { rowsRead: few ? 20 : 2_000_000 } },
    "many-orders": { pass: many, measured: { rowsRead: many ? 20 : 2_000_000 } },
    "partial-item": { pass: partial, measured: { rowsRead: partial ? 17 : 2_000_000 } },
  };
}

function run(history: string, itemSearch: string, tests: TestResults) {
  return { picks: { history, "item-search": itemSearch }, tests };
}

/** The results measured on PostgreSQL 16.16, as in the requirements. */
export const measured: RecordingFile = {
  source: { kind: "recorded", product: "PostgreSQL 16.16" },
  recordedAt: "2027-01-02",
  before: results(false, false, false),
  runs: [
    run("user", "btree", results(true, false, false)),
    run("user", "trigram", results(true, false, true)),
    run("created", "btree", results(false, true, false)),
    run("created", "trigram", results(false, true, true)),
    run("user-created", "btree", results(true, true, false)),
    run("user-created", "trigram", results(true, true, true)),
  ],
};

export const ordersSlow: ChallengeDraft = {
  id: "orders-slow",
  heading: wording(
    "注文が増えて検索が遅くなった",
    "Orders grew, and searches became slow",
  ),
  task: wording(
    "すべてのテストに合格するように、インデックスを 1 つずつ選んでください。",
    "Pick one index for each, so that all three tests pass.",
  ),
  pass: wording("速い", "Fast"),
  fail: wording("遅い", "Slow"),
  tests: [
    {
      id: "few-orders",
      text: wording(
        "注文が少ない会員の最新の注文がすぐ表示される",
        "A member with few orders sees the latest ones at once",
      ),
    },
    {
      id: "many-orders",
      text: wording(
        "注文が多い会員の最新の注文もすぐ表示される",
        "So does a member with many orders",
      ),
    },
    {
      id: "partial-item",
      text: wording(
        "型番の部分一致検索がすぐ表示される",
        "Searching by part of an item code is instant",
      ),
    },
  ],
  decisions: [
    {
      id: "history",
      text: wording(
        "注文履歴（新しい順）のインデックス",
        "Index for the order history, newest first",
      ),
      options: [
        {
          id: "user",
          text: wording("`(user_id)` B-tree", "`(user_id)` B-tree"),
          code: null,
          run: sql("user.sql", "CREATE INDEX ON orders (user_id);\n"),
          reasons: {
            "many-orders": wording(
              "その会員の注文を全件読んでから新しい順にソートするため、注文が多い会員ほど遅くなります。",
              "It reads all of that member's orders, then sorts them by date. The more orders, the slower.",
            ),
          },
        },
        {
          id: "created",
          text: wording("`(created_at)` B-tree", "`(created_at)` B-tree"),
          code: null,
          run: sql("created.sql", "CREATE INDEX ON orders (created_at);\n"),
          reasons: {
            "few-orders": wording(
              "全会員の注文を新しい順にたどり、対象会員の最新分がそろうまで読みます。注文が少ない会員ほど読む行が増えます。",
              "It walks everyone's orders from the newest until it has enough of this member's. The fewer they have, the more rows it reads.",
            ),
          },
        },
        {
          id: "user-created",
          text: wording(
            "`(user_id, created_at)` B-tree",
            "`(user_id, created_at)` B-tree",
          ),
          code: null,
          run: sql(
            "user-created.sql",
            "CREATE INDEX ON orders\n  (user_id, created_at);\n",
          ),
          reasons: {},
        },
      ],
      answer: "user-created",
    },
    {
      id: "item-search",
      text: wording("型番検索のインデックス", "Index for the item search"),
      options: [
        {
          id: "btree",
          text: wording("`(item)` B-tree", "`(item)` B-tree"),
          code: null,
          run: sql("btree.sql", "CREATE INDEX ON orders (item);\n"),
          reasons: {
            "partial-item": wording(
              "B-tree は先頭の文字からソートされているため部分一致には使えず、テーブルをフルスキャンしています。",
              "A B-tree sorts from the first character, so it cannot serve a partial match. The whole table is scanned.",
            ),
          },
        },
        {
          id: "trigram",
          text: wording("`(item)` GIN（pg_trgm）", "`(item)` GIN (pg_trgm)"),
          code: null,
          run: sql(
            "trigram.sql",
            "CREATE INDEX ON orders\n  USING gin (item gin_trgm_ops);\n",
          ),
          reasons: {},
        },
      ],
      answer: "trigram",
    },
  ],
  explanation: [
    wording(
      "インデックスは検索条件と並び順に合わせて選びます。`(user_id, created_at)` は会員ごとに日時順でソートされているため、その会員の最新の注文だけをすぐ取り出せます。注文が少なくても多くても読む量は変わりません。",
      "Choose an index by the conditions and the sort order of your queries. `(user_id, created_at)` is sorted by date within each member, so the database goes straight to that member's latest orders. It reads the same amount for few orders and for many.",
    ),
    wording(
      "型番の部分一致検索には、文字列を 3 文字ずつ切り出して登録する GIN（pg_trgm）を使います。",
      "For partial matches on the item code, use GIN with pg_trgm, which stores three-character pieces of the text.",
    ),
  ],
  recording: measured,
};

export function lessonDraft(overrides: Partial<LessonDraft> = {}): LessonDraft {
  return {
    slug: "slow-database",
    lecture: [fullScan, columnOrder, trigram],
    quiz: [phoneBook("phone-book"), phoneBook("second"), phoneBook("third")],
    finish: { kind: "challenge", challenge: ordersSlow },
    retired: [],
    ...overrides,
  };
}

/** The lesson with its challenge changed. */
export function withChallenge(overrides: Partial<ChallengeDraft>): LessonDraft {
  return lessonDraft({
    finish: { kind: "challenge", challenge: { ...ordersSlow, ...overrides } },
  });
}
