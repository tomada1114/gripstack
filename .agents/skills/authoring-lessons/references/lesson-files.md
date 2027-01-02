# The files of a lesson

A complete sample that the tests read is in `packages/content/tests/lessons/`. A field,
a heading or a name that is not below is refused, so a slip of the pen is reported and
not ignored.

## `themes.yaml`

```yaml
changes:
  - slug: growth
    themes:
      - slug: slow-database
        ja: DB が重いとき、何から手を付けるか
        en: Where to start when the database is slow
```

The order is the order on the site. A theme moves to another change by moving its lines.

## `lesson.yaml`

```yaml
unfinished: true # left out when the lesson is complete
retired: [old-question] # IDs of items that were published and then removed
lecture:
  - id: full-scan
    code: query.sql # left out when the slide shows no code
quiz:
  - id: phone-book
    options:
      - id: surname # may have `code` too
      - id: first-name
    answer: first-name
challenge:
  id: orders-slow
  tests: [few-orders, many-orders, partial-item]
  decisions:
    - id: history
      options:
        - id: user
          run: user.sql
        - id: user-created
          run: user-created.sql
      answer: user-created
```

- A finish in practice questions has `practice`, a list in the form of `quiz`, in place
  of `challenge`. Such a lesson has no `record.json`.
- `code` and `run` name a file in `code/`. **`code` is shown to the reader** and is
  published. **`run` is executed by the recorder** and never published. An option may
  have either, both, or the same file for both.
- The order of slides, questions, options, tests and decisions is the order on screen.

## `text/ja.md` and `text/en.md`

A heading names a part of the lesson by its ID, and each text below it is one line,
`- name: text`. A line is never wrapped; `.prettierrc.json` keeps Prettier from doing
so.

| Heading                          | Texts                                                                            |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `## slide: full-scan`            | `heading`, `text`, and `figure <name>` for each text the figure draws            |
| `## question: phone-book`        | `situation`, `question`. For the quiz and for practice questions                 |
| `### option: surname`            | `text`, `reason`                                                                 |
| `## challenge: orders-slow`      | `heading`, `task`, `pass`, `fail`, and `explanation` once for each paragraph     |
| `### test: few-orders`           | `text`                                                                           |
| `### decision: history`          | `text`                                                                           |
| `#### option: user` (a decision) | `text`, and `reason <test>` for each test this option fails, in the test's order |

```md
## challenge: orders-slow

- pass: 速い
- fail: 遅い

### decision: history

- text: 注文履歴（新しい順）のインデックス

#### option: user

- text: `(user_id)` B-tree
- reason many-orders: その会員の注文を全件読んでからソートするため、遅くなります。
```

Which figure a slide has is not in these files: the site chooses it by the slide's ID,
and hands it the `figure` texts.
