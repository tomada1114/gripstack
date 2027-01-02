# Design direction

A wide white screen with a large heading and one thing to touch. The lines and light in
the background move with the current state.

Two working references, both opened directly in a browser:
[design/mock/lesson.html](design/mock/lesson.html) for a whole lesson (the layout, the
figures, the quiz, the challenge), and [design/mock/final.html](design/mock/final.html)
with its stylesheet for the background, the type, the colours and the shadows. What
`final.html` teaches, its copy and its four steps belong to an earlier form of the
lesson and are not built. Where a mock and this document disagree, this document wins.
Behaviour is in [design/ux-guidelines.md](design/ux-guidelines.md), content in
[product/ux-flows.md](product/ux-flows.md).

## The lock

A later screen adapts to these; it does not renegotiate them.

| Field             | Value                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary reference | `final.html`: an oversized heavy heading with one vivid blue line, one main button, wide margins, branching lines behind, two blurred lights on a diagonal                                                                                                                                                                                                      |
| Preserve          | White and slate ground; vivid blue only for the main action, the progress bar, and one line of the top page's headline; the margins; the branching lines; light and dark                                                                                                                                                                                        |
| Borrow only       | From Duolingo: one question per screen, and a header of a thin progress bar and `×`. From continuous integration: a list of named tests that turn from a cross to a check                                                                                                                                                                                       |
| Role rules        | Blue fill is the main button and nothing else. A heading inside a lesson has one colour. In a figure, blue marks what the system is reading or writing; with two people, person A is blue and person B is purple throughout. Red is a failing test and nothing else, never an ordinary step in a figure; green is a passing one; each has its own mark and word |
| Media strategy    | Figures drawn from lines, circles and squares (rows, tables, servers, arrows), code, and test lists. No photographs, emoji or mascots                                                                                                                                                                                                                           |
| Reject            | Two main buttons or two questions on a screen; long explanation up front; statistic cards; decorative numbering; points, streaks, time limits, lives, ranks, sound; right and wrong told by colour alone. The look of a textbook, an admin panel or a hacker terminal                                                                                           |
| Memorable move    | Running the tests turns the crosses into checks one after another, and when the last one turns, the light behind goes from red to green and `クリア` arrives                                                                                                                                                                                                    |

## Size of a response

| Size   | Event                                       | Response                                                                                                      |
| ------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Small  | Picking an option, the next slide           | A small pop, within 0.4 s                                                                                     |
| Medium | Running the tests                           | One result after another, about 0.4 s apart; each mark pops as it lands                                       |
| Large  | The challenge is cleared (once per attempt) | All checks stay in view for 0.5 s, then the oversized `クリア`, the light turns green, and 34 small particles |
| Miss   | An option that is not the answer            | Its reason opens under it; no penalty                                                                         |

The background's two lights are sky blue and indigo at rest, red and purple after a
failed run, green and sky blue when cleared. They follow the pointer slightly. Lines are
faint behind the heading and the figure, so they never cross text.

## Shapes

- **Radius:** main button 14px; an option 14px; the test list 18px; a card 22px; the
  code frame 24px; a figure and the cleared panel 28px; the switch over the changes is a
  pill.
- **Shadow:** the figure, the code frame, the cleared panel, and a card only while
  hovered. A card at rest has a 1px line.
- **Reserve the space:** the height of a button that appears later is there from the
  start, so nothing shifts after a press.

## Component recipes

- **Main button:** 54px high, blue fill, a soft shadow of the same blue.
- **Second button:** beside the main one, or for an action that is not the next step.
  White with a 2px line and the link colour. It is 44px high, as is a button in a
  header.
- **Progress bar:** one segment per slide, question and finish, in three groups with a
  wider gap between them. Finished segments are pale, the current one is full. It is not
  operated: nine targets do not fit 320px at 44px each. Below 440px the logo is its
  symbol only.
- **Slide:** the heading, one figure, one short text, the main button.
- **Figure:** one panel, with no second frame inside. It carries one fact and is already
  telling it before anything is pressed. Up to three controls in one row switch the
  case; the chosen one is filled with the foreground colour. Where each case is itself a
  row of the figure, such as a table of 10, 50 or 100 rows, the rows are the controls,
  and the chosen one is lit. What is lit has the `person-a` colour and a second
  difference, a heavier weight or an edge. Labels are two or three words, and no
  sentence repeats the slide's text.
- **Situation of a question:** plain supporting text above the question, without a frame
  or a bar at its side.
- **Test:** one row with a mark, its name and a word for the result on the right. The
  mark is a filled green circle with a check, or a filled red rounded square with a
  cross, equally heavy. A failed one shows its reason beneath, in the failing colour.
  While it has not run yet the row is dimmed.
- **Option:** a row at least 48px high with a radio mark on the left and a small label
  on the right, outlined in `border-strong` and in blue under the pointer. The picked
  one has a blue edge and a pale blue fill, never a full blue fill. Two short options of
  one decision may share a row.
- **Reason of a question's option:** opens inside the option's frame. The answer turns
  green, with a check. Under the options are the main button and, as a link with `+` or
  `−`, the reasons of the options that were not picked. Both take their room from the
  start and appear with the answer.
- **Cleared panel:** a pale green ground, `クリア` large, the run it passed on, the
  explanation, and the other options' reasons behind a disclosure that starts closed.
- **Code:** rows that read as one sheet.
- **Code inside a sentence:** the code font alone, with the size, weight and colour of
  the sentence. No ground and no frame, which would read as a control.
- **Person in a figure:** a circle with an initial.
- **Card:** the theme's name, and `クリア` small beneath it when finished.
- **Ordinary controls** (button, dialog, menu): shadcn/ui, coloured by these tokens.

## Colour

| Token (name in the mock)              | Light     | Dark      | Meaning                                               |
| ------------------------------------- | --------- | --------- | ----------------------------------------------------- |
| `background` (`--bg`)                 | `#ffffff` | `#0a1020` | Ground                                                |
| `foreground` (`--fg`)                 | `#0f172a` | `#f1f5f9` | Headings and body                                     |
| `muted-foreground` (`--muted`)        | `#475569` | `#a9b6ca` | Supporting text                                       |
| `card` (`--card`)                     | `#ffffff` | `#111a2e` | Cards and figures                                     |
| `muted` (`--soft`)                    | `#f1f5f9` | `#18233a` | Hover, and a control that is off                      |
| `border` (`--line`)                   | `#e2e8f0` | `#223049` | Decorative lines                                      |
| `border-strong` (`--edge`)            | `#7b8aa0` | `#6b7c96` | Outlines of a control and inside a figure             |
| `primary` (`--primary`)               | `#155dfc` | `#2b66f6` | Main button                                           |
| `primary-hover`                       | `#0f4fe0` | `#1f57e0` | Main button, hovered                                  |
| `primary-foreground` (`--on-primary`) | `#ffffff` | `#ffffff` | Text on the main button                               |
| `vivid` (`--vivid`)                   | `#155dfc` | `#3f83ff` | One line of the top page's headline, the progress bar |
| `link` (`--link`)                     | `#155dfc` | `#8ab4ff` | Links and the focus ring                              |
| `person-a` (`--a`)                    | `#0277b6` | `#38bdf8` | Person A; what a figure points at                     |
| `person-b` (`--b`)                    | `#7c3aed` | `#b39bff` | Person B                                              |
| `person-foreground` (`--on-person`)   | `#ffffff` | `#0a1020` | Text on a person                                      |
| `picked` (`--tint`)                   | `#ecf2ff` | `#15254c` | Ground of a picked option                             |
| `person-a-soft` (`--a-tint`)          | `#deedf6` | `#17344e` | Ground of what a figure points at                     |
| `person-b-soft` (`--b-tint`)          | `#f2ebfd` | `#282c4b` | Ground of the second case in a figure                 |
| `success-soft` (`--good-bg`)          | `#edf6f3` | `#152e3a` | Ground of the answer and the cleared panel            |
| `recording-failure` (`--bad`)         | `#d3203a` | `#fb7185` | A failing test                                        |
| `recording-success` (`--good`)        | `#047857` | `#34d399` | A passing test, the answer                            |
| `strand` (`--strand`)                 | `#cbd5e3` | `#2a3a5a` | Background lines (1.5px)                              |
| `code` (`--code-bg`)                  | `#0f172a` | `#0d1526` | The code frame                                        |
| `code-row` (`--code-row`)             | `#18233b` | `#172238` | A row of code                                         |
| `code-foreground` (`--code-fg`)       | `#e2e8f0` | `#e2e8f0` | Code                                                  |
| `code-accent` (`--code-sql`)          | `#7dd3fc` | `#7dd3fc` | The first highlighted part of code                    |
| `code-accent-2` (`--code-key`)        | `#c4b5fd` | `#c4b5fd` | The second highlighted part of code                   |

The ordinary controls of shadcn/ui read its own names (`popover`, `secondary`, `accent`,
`destructive`, `input`, `ring`), which point at the tokens above.

Text on a soft ground is the foreground or the supporting colour: person A's blue on its
own soft ground is 4.07 in light.

### The lights behind

| Token (name in the mock)          | Light                   | Dark                    | Meaning                    |
| --------------------------------- | ----------------------- | ----------------------- | -------------------------- |
| `glow-rest` (`--glow-a`)          | `rgb(6 182 212 / 30%)`  | `rgb(6 182 212 / 24%)`  | Sky blue, at rest          |
| `glow-rest-2` (`--glow-b`)        | `rgb(99 102 241 / 28%)` | `rgb(124 92 246 / 28%)` | Indigo, at rest            |
| `glow-failed` (`--glow-bad`)      | `rgb(244 63 94 / 30%)`  | `rgb(244 63 94 / 26%)`  | Red, after a failed run    |
| `glow-failed-2` (`--glow-bad2`)   | `rgb(124 58 237 / 22%)` | `rgb(124 92 246 / 24%)` | Purple, after a failed run |
| `glow-cleared` (`--glow-good`)    | `rgb(16 185 129 / 32%)` | `rgb(16 185 129 / 26%)` | Green, when cleared        |
| `glow-cleared-2` (`--glow-good2`) | `rgb(14 165 233 / 26%)` | `rgb(14 165 233 / 22%)` | Sky blue, when cleared     |

### Measured contrast

WCAG 2.x formula, on the values above. A pair is named by its tokens.

| Pair                                   | Needs | Light | Dark  |
| -------------------------------------- | ----- | ----- | ----- |
| `foreground` / `background`            | 4.5   | 17.85 | 17.30 |
| `foreground` / `card`                  | 4.5   | 17.85 | 15.83 |
| `muted-foreground` / `background`      | 4.5   | 7.58  | 9.23  |
| `muted-foreground` / `card`            | 4.5   | 7.58  | 8.45  |
| `muted-foreground` / `muted`           | 4.5   | 6.92  | 7.63  |
| `primary-foreground` / `primary`       | 4.5   | 5.25  | 4.85  |
| `primary-foreground` / `primary-hover` | 4.5   | 6.53  | 6.00  |
| `link` / `background`                  | 4.5   | 5.25  | 9.07  |
| `link` / `card`                        | 4.5   | 5.25  | 8.30  |
| `person-foreground` / `person-a`       | 4.5   | 4.86  | 8.85  |
| `person-foreground` / `person-b`       | 4.5   | 5.70  | 8.17  |
| `recording-failure` / `background`     | 3     | 5.20  | 7.04  |
| `recording-success` / `background`     | 3     | 5.48  | 9.86  |
| `background` / `recording-failure`     | 4.5   | 5.20  | 7.04  |
| `vivid` / `background`                 | 3     | 5.25  | 5.33  |
| `person-a` / `card`                    | 4.5   | 4.86  | 8.09  |
| `person-b` / `card`                    | 4.5   | 5.70  | 7.47  |
| `border-strong` / `card`               | 3     | 3.51  | 4.09  |
| `border-strong` / `muted`              | 3     | 3.20  | 3.69  |
| `link` / `muted`                       | 4.5   | 4.79  | 7.50  |
| `foreground` / `muted`                 | 4.5   | 16.30 | 14.30 |
| `recording-failure` / `card`           | 4.5   | 5.20  | 6.44  |
| `recording-success` / `card`           | 4.5   | 5.48  | 9.02  |
| `recording-success` / `success-soft`   | 4.5   | 4.98  | 7.36  |
| `background` / `recording-success`     | 4.5   | 5.48  | 9.86  |
| `foreground` / `picked`                | 4.5   | 15.91 | 13.68 |
| `muted-foreground` / `picked`          | 4.5   | 6.75  | 7.30  |
| `link` / `picked`                      | 3     | 4.67  | 7.18  |
| `link` / `success-soft`                | 4.5   | 4.77  | 6.78  |
| `border-strong` / `success-soft`       | 3     | 3.19  | 3.34  |
| `foreground` / `success-soft`          | 4.5   | 16.22 | 12.92 |
| `muted-foreground` / `success-soft`    | 4.5   | 6.88  | 6.90  |
| `foreground` / `person-a-soft`         | 4.5   | 14.92 | 11.71 |
| `foreground` / `person-b-soft`         | 4.5   | 15.37 | 12.35 |
| `code-foreground` / `code-row`         | 4.5   | 12.69 | 12.88 |
| `code-accent` / `code-row`             | 4.5   | 9.38  | 9.52  |
| `code-accent-2` / `code-row`           | 4.5   | 8.47  | 8.60  |

## Type

Latin: Lexend (400, 600, 700, 800). Japanese: LINE Seed JP (400 and 800; 700 is drawn as
800). Code: JetBrains Mono (500, 600, 800, ligatures off). The mock loads them from
Google Fonts; the site serves them itself.

| Element                                                             | Phone                  | Desktop    | Weight  |
| ------------------------------------------------------------------- | ---------------------- | ---------- | ------- |
| Headline of the top page                                            | from 43px              | up to 84px | 800     |
| Heading of a slide, a question or a challenge, and below the lesson | from 25px              | up to 40px | 800     |
| `クリア`                                                            | from 34px              | up to 60px | 800     |
| Section heading                                                     | from 28px              | up to 46px | 800     |
| Buttons, options and tests                                          | 16–17px                | 17px       | 700–800 |
| Body of a slide, a reason of a question, an explanation             | 16px (line height 1.7) | 17px       | 400     |
| A test's reason, a secondary link, a hint                           | 15px                   | 15px       | 400–700 |
| Text in a figure                                                    | 14px                   | 14px       | 400–700 |
| Code                                                                | 12.5px                 | up to 16px | 500     |
| Smallest (the source line, a label in a figure)                     | 13px                   | 13px       | 400–700 |

## Layout

- At most 1180px wide, with 16px at the sides.
- Top page, desktop: heading and main button on the left, the test list on the right. On
  a phone the heading, the button, then the test list.
- Lesson, wider than 920px: two columns. A slide has the heading, the text and the main
  button on the left and the figure on the right. A question has the situation and the
  question on the left and the options on the right. A challenge has the decisions and
  the main button on the left and the tests on the right, where they stay while the left
  scrolls.
- Lesson, 920px or narrower: one column. A slide is the heading, the figure, the text,
  the main button; a challenge is the decisions, the main button, the tests.
- A slide and a question fit in `390x844` without scrolling. A challenge may scroll.
- A question's columns hang from a fixed distance below the header, not from the middle
  of the screen, so a reason that opens moves only what is below it.

## How it is built

- Colours, radii, shadows and type sizes are tokens in `apps/web/src/app/globals.css`
  and nowhere else. A component carries no raw colour and no arbitrary value such as
  `[13px]`.
- What moves (the background, the test marks, the cleared panel) is plain CSS
  `@keyframes`, with no motion library, starting from the mock's stylesheet.
- Tokens read only from plain CSS go in `@theme static`, so that Tailwind does not drop
  them as unused.
- Light and dark follow the operating system. `final.html`'s switch is for checking
  only.

## The ledger

| Decision                                      | Source (product, URL, date viewed)                                | Why                                                                               |
| --------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| One question per screen, a bar and `×`        | Duolingo's lesson screen, <https://www.duolingo.com/>, 2026-12-30 | The reader always knows the one thing to do, and how to leave                     |
| A list of tests as the goal                   | The test output of CI, 2027-01-01                                 | The reader knows the finish line before choosing, and sees it reached             |
| One choice per decision, not a free selection | A rejected option, 2027-01-02                                     | With a free selection, picking everything passes                                  |
| Two columns on a wide screen                  | A rejected option, 2027-01-02                                     | One 620px column left half the screen empty, and put the figure far from its text |
| The main button above the tests on a phone    | A rejected option, 2027-01-02                                     | With the tests first, each run meant scrolling down to press and up to read       |
| Tests not pinned to the top on a phone        | A rejected option, 2027-01-02                                     | They took a third of the screen, and grew when the reasons opened                 |
| No bordered grid of cards as the frame        | A rejected option, 2026-12-31                                     | It read as an information panel                                                   |
| No nested workbench panels                    | A rejected option, 2026-12-31                                     | Boxes inside boxes, and too long on a phone                                       |
| No open page of prose and figures             | A rejected option, 2026-12-31                                     | Too many elements and too much text                                               |
| Tailwind v4 kept                              | The scaffold, 2026-12-31                                          | Tokens already live in one place, and nothing is gained by replacing it           |

## Opening the mocks

- `lesson.html` is one file, in Japanese, and follows the scheme of the operating
  system. Screens `#slide-1` to `#slide-5`, `#quiz-1` to `#quiz-3`, `#challenge`. Solved
  with `(user_id, created_at)` and GIN.
- `final.html` reads `final.css` beside it. Screens `#top` and `#scene`, scheme
  `?theme=dark`, language `?lang=en`.
