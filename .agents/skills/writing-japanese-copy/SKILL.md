---
name: writing-japanese-copy
description: >
  Covers how every Japanese string a reader sees is worded: sentence ending, full stop
  and required content for each kind of text (slide, question, option, reason, test,
  explanation, button, error, empty state), developer terms kept as developers say them,
  the habits that make a short technical sentence read as machine-written and how to
  rewrite them, and the notation of numbers, spaces, commas and code. Use when writing,
  translating or reviewing Japanese in a lesson's text/ja.md or in
  apps/web/messages/ja.json, or when a text is called unnatural, stiff, hard to follow
  or AI-like.
---

# Writing Japanese Copy

**Owns:** the wording of Japanese text on the site, in lessons and in the UI. **Does not
own:** what a lesson teaches and what makes each part of it good (`authoring-lessons`);
keys, catalogs and ICU arguments (`localizing-ui`); which states need a text
(`building-screens`); the length limits and the banned words, which are the UX rules
FB-1 and WRD-1 to WRD-5; the decided copy of each screen and of the headline, which the
screen-flow document quotes. To change that copy, change it there in the same commit.

The reader is a developer, a junior one included, who often reads on a phone. Copy is
good when that reader understands it the first time and could say it in a code review.

## Form, by kind of text

Text that **explains** is a sentence in です・ます with a full stop. Text that is
**taken in at a glance** is plain form or a noun phrase, without one.

| Text                | Form                   | Has to say                                                   | Example                                                                   |
| ------------------- | ---------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Slide heading       | Plain, no stop         | The conclusion, not the topic                                | `全行を読む検索は行が増えると遅くなる`                                    |
| Slide text          | です・ます             | How it happens, then how to choose; 2 sentences at most      | `使えるインデックスがない検索では、DB は全行を読みます。`                 |
| Situation           | です・ます             | Only the facts the answer depends on; no role for the reader | `users テーブルには (email) のインデックスだけがあります。`               |
| Question            | Plain, ends in `？`    | One thing to choose; no double negative                      | `全行を読むのはどれ？`                                                    |
| Option              | Plain or noun, no stop | The choice itself, in the same form as its neighbours        | `テーブルの全行を順番に読んでいる`                                        |
| Reason of an option | です・ます             | What the system does in that case                            | `name のインデックスがないため、全行を読みます。`                         |
| Challenge heading   | Plain past, no stop    | What changed and what trouble it causes; no solution         | `注文が増えて検索が遅くなった`                                            |
| What to do          | `〜してください。`     | The goal, and what is picked                                 | `すべてのテストに合格するように、インデックスを 1 つずつ選んでください。` |
| Test                | Plain present, no stop | The state, in the words of the user or operator              | `注文が多い会員の履歴もすぐ表示される`                                    |
| Decision            | Noun phrase            | Which part, and what about it                                | `注文履歴のインデックス`                                                  |
| Reason of a failure | です・ます             | What goes wrong with this pick; not which pick is right      | `会員の注文を全件読んでからソートするため、注文が多いほど遅くなります。`  |
| Explanation         | です・ます             | The principle first, then why this design passes; no praise  | `インデックスは検索条件と並び順に合わせて選びます。`                      |
| Button              | Verb or noun, no stop  | What happens on the press; never `はい` or `OK`              | `テストを実行`                                                            |
| Error               | です・ます             | What did not happen; the next step when no button shows it   | `学習状況を記録できませんでした。`                                        |
| Empty state         | です・ます             | That there is nothing, and why; a button carries the action  | `復習する問題はすべて終わりました。`                                      |

## Words

- **Use the word a developer uses** (WRD-5): `ルール`, `エラーにする`, `トークン`,
  `ソート`, `全行`. Replacing it with an everyday word makes the text harder, not
  softer. Not `決まり`, `断る`, `通行証`, `並べて持つ`, `行を全部`.
- **One thing has one name** in a lesson, from the first slide to the explanation.
- Say who it is about when a phrase can be read two ways: `注文が多い会員`, not
  `多い会員`.
- A comparison to daily life gets one sentence of its own. What the system does is then
  said with rows, requests and files, never with the picture.

## What makes a short sentence read as machine-written

| Habit                                             | Instead of                                         | Write                                                          |
| ------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------- |
| A thing or an event acts on something             | `新しい行の追加が、インデックスを更新します。`     | `行が追加されるたびに、DB はインデックスを更新します。`        |
| A system with a will or a feeling                 | `古い画面は、キャンセル済みだと知りません。`       | `古い画面にはキャンセル前の状態が残っています。`               |
| `〜ことが可能`, `〜ことができる`                  | `負荷を分散することが可能になります。`             | `負荷を分散できます。`                                         |
| `〜することで、` joining means and result         | `期限を設定することで、悪用を防ぎます。`           | `期限を設定すると、漏れたトークンを使える時間が短くなります。` |
| `において`, `における`, `に関して`                | `外部 API との連携においては`                      | `外部 API を呼ぶときは`                                        |
| `適切な`, `効率的`, `必要に応じて`                | `適切な間隔でリトライします。`                     | `待ち時間を 2 倍ずつ延ばしてリトライします。`                  |
| A denial nobody asked for                         | `単なるコピーではなく、復元できる状態が大切です。` | `バックアップから復元できるか、定期的に試します。`             |
| `という`, `となります`, `が存在します` as padding | `被害が拡大するというリスクが存在します。`         | `被害が広がるおそれがあります。`                               |
| Three nouns or more chained with `の`             | `本番 DB のバックアップの復元の手順`               | `本番 DB をバックアップから復元する手順`                       |
| A heading that hints instead of telling           | `消したはずの写真`                                 | `削除が途中で止まると写真が残る`                               |
| A label put on what was just said                 | `これが重要なポイントです。`                       | (nothing)                                                      |

`ではなく` stays where two designs are really compared, or where it corrects what the
reader believed a moment ago.

Do not overcorrect. Sentences cut to the same short length read as a machine too, and a
missing subject or condition is worse than a long sentence.

## Notation

- **Spaces:** one half-width space between Japanese and half-width letters, digits or
  code; none beside `、` `。` `「」` `（）`.
- **Numbers:** half-width, `10,000` with a comma. A unit in letters is attached
  (`10GB`), a Japanese counter is not (`3 文字`). Words keep their kanji: `二重`,
  `一時的`.
- **Comma:** to avoid a misreading, after a long condition, between three or more items.
  Not after a short subject or adverb: `電話帳は名字の順に`, not `電話帳は、名字の順に`.
- **`！`, `…` and `...`** are not used. **`？`** ends a question to the reader, never a
  slide heading.
- **`「」`** quotes a value or a label on the screen. It does not stress a word or
  excuse a metaphor.
- **Kana:** `こと`, `とき`, `ため`, `すべて`, `すでに`, `わかる`, `できる`. `すべて` or
  a compound (`全行`, `全件`), not `全部` or `ぜんぶ`.
- **Code:** a table, a column, SQL, an extension or a plan node is written exactly as in
  the code and marked as code where the format allows it. `DB`, `B-tree` and product
  names are ordinary words.

## Before it is done

1. **Search for the habits.** Every hit is a question, not an error:

   ```bash
   grep -nE 'ことが可能|ことができ|することで|することにより|において|における|に関して|適切|効率的|最適|必要に応じて|という|となります|が存在|ではなく|全部|ぜんぶ|全て|既に|出来|分か|！|…|\.\.\.' <file>
   ```

2. **Read each text alone**, in the order of the screen, without the source open. Who
   does what has to be clear from that text and the ones before it.
3. **Ask of each sentence: would a developer say this to a colleague?** The writer is a
   poor judge of their own phrases, so have it read by somebody, or a fresh session,
   that gets only the finished text and lists every phrase it would not say.
4. **Compare with the facts again.** A smoother sentence must not claim more, or less,
   than the recording or the source does.
