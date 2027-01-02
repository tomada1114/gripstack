# Design direction

A wide white screen with a large heading and one thing to touch. The lines and light in
the background move with the current state.

Two working references, both opened directly in a browser:
[design/mock/challenge.html](design/mock/challenge.html) for the challenge, and
[design/mock/final.html](design/mock/final.html) with its stylesheet for the background,
the type, the colours and the shadows. What `final.html` teaches, its copy and its four
steps belong to an earlier form of the lesson and are not built. Where a mock and this
document disagree, this document wins. Behaviour is in
[design/ux-guidelines.md](design/ux-guidelines.md), content in
[product/ux-flows.md](product/ux-flows.md).

`apps/web/src/app/globals.css` still carries the stock tokens; the values below replace
them before the first real screen is built.

## The lock

A later screen adapts to these; it does not renegotiate them.

| Field             | Value                                                                                                                                                                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary reference | `final.html`: an oversized heavy heading with one vivid blue line, one main button, wide margins, branching lines behind, two blurred lights on a diagonal                                                                                                            |
| Preserve          | White and slate ground; vivid blue only for the main action and one line of a heading; the margins; the branching lines; light and dark                                                                                                                               |
| Borrow only       | From Duolingo: one question per screen, and a header of a thin progress bar and `×`. From continuous integration: a list of named tests that turn from a cross to a check                                                                                             |
| Role rules        | Blue fill is the main button and nothing else. In a figure with two people, person A is blue and person B is purple throughout. Red is a failing test, green a passing one, always with a different mark and word                                                     |
| Media strategy    | Figures drawn from lines, circles and squares (rows, tables, servers, arrows), code, and test lists. No photographs, emoji or mascots                                                                                                                                 |
| Reject            | Two main buttons or two questions on a screen; long explanation up front; statistic cards; decorative numbering; points, streaks, time limits, lives, ranks, sound; right and wrong told by colour alone. The look of a textbook, an admin panel or a hacker terminal |
| Memorable move    | Running the tests turns the crosses into checks one after another, and when the last one turns, the light behind goes from red to green and `クリア` arrives                                                                                                          |

## Size of a response

| Size   | Event                                       | Response                                                              |
| ------ | ------------------------------------------- | --------------------------------------------------------------------- |
| Small  | Picking an option, the next slide           | A small pop, within 0.4 s                                             |
| Medium | Running the tests                           | One result after another, 0.45 s apart; each mark pops as it lands    |
| Large  | The challenge is cleared (once per attempt) | The oversized `クリア`, the light turns green, and 34 small particles |
| Miss   | An option that is not the answer            | Its reason opens under it; no penalty                                 |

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
- **Slide:** the heading, one figure, one short text, the main button.
- **Test:** one row with a mark, its name and a word for the result on the right. A
  failed one shows its reason beneath, in the failing colour. While it has not run yet
  the row is dimmed.
- **Option:** a row at least 48px high with a radio mark on the left and a small label
  on the right. The picked one has a blue edge and a pale blue fill, never a full blue
  fill.
- **Reason of a question's option:** opens inside the option's frame. The answer turns
  green, with a check.
- **Cleared panel:** a pale green ground, `クリア` large, the run it passed on, and the
  explanation.
- **Code:** rows that read as one sheet.
- **Person in a figure:** a circle with an initial.
- **Card:** the theme's name, and `クリア` small beneath it when finished.
- **Ordinary controls** (button, dialog, menu): shadcn/ui, coloured by these tokens.

## Colour

| Token (name in the mock)              | Light     | Dark      | Meaning                                 |
| ------------------------------------- | --------- | --------- | --------------------------------------- |
| `background` (`--bg`)                 | `#ffffff` | `#0a1020` | Ground                                  |
| `foreground` (`--fg`)                 | `#0f172a` | `#f1f5f9` | Headings and body                       |
| `muted-foreground` (`--muted`)        | `#475569` | `#a9b6ca` | Supporting text                         |
| `card` (`--card`)                     | `#ffffff` | `#111a2e` | Cards and figures                       |
| `muted` (`--soft`)                    | `#f1f5f9` | `#18233a` | Hover, and a control that is off        |
| `border` (`--line`)                   | `#e2e8f0` | `#223049` | Decorative lines                        |
| `border-strong` (`--edge`)            | `#7b8aa0` | `#6b7c96` | Outlines inside a figure                |
| `primary` (`--primary`)               | `#155dfc` | `#2b66f6` | Main button                             |
| `primary-hover`                       | `#0f4fe0` | `#3d74fb` | Main button, hovered                    |
| `primary-foreground` (`--on-primary`) | `#ffffff` | `#ffffff` | Text on the main button                 |
| `vivid` (`--vivid`)                   | `#155dfc` | `#3f83ff` | One line of a heading, the progress bar |
| `link` (`--link`)                     | `#155dfc` | `#8ab4ff` | Links and the focus ring                |
| `person-a` (`--a`)                    | `#0277b6` | `#38bdf8` | Person A                                |
| `person-b` (`--b`)                    | `#7c3aed` | `#b39bff` | Person B                                |
| `person-foreground` (`--on-person`)   | `#ffffff` | `#0a1020` | Text on a person                        |
| `recording-failure` (`--bad`)         | `#d3203a` | `#fb7185` | A failing test                          |
| `recording-success` (`--good`)        | `#047857` | `#34d399` | A passing test, the answer              |
| `strand` (`--strand`)                 | `#cbd5e3` | `#2a3a5a` | Background lines (1.5px)                |
| `code` (`--code-bg`)                  | `#0f172a` | `#0d1526` | The code frame                          |
| `code-row` (`--code-row`)             | `#18233b` | `#172238` | A row of code                           |

The lights (`--glow-*`) and the syntax colours (`--code-*`) are at the top of the mock's
stylesheet.

### Measured contrast

WCAG 2.x formula, on the values above.

| Pair                     | Needs | Light | Dark  |
| ------------------------ | ----- | ----- | ----- |
| `fg` / `bg`              | 4.5   | 17.85 | 17.30 |
| `fg` / `card`            | 4.5   | 17.85 | 15.83 |
| `muted` / `bg`           | 4.5   | 7.58  | 9.23  |
| `muted` / `card`         | 4.5   | 7.58  | 8.45  |
| `muted` / `soft`         | 4.5   | 6.92  | 7.63  |
| `on-primary` / `primary` | 4.5   | 5.25  | 4.85  |
| `link` / `bg`            | 4.5   | 5.25  | 9.07  |
| `link` / `card`          | 4.5   | 5.25  | 8.30  |
| `on-person` / `a`        | 4.5   | 4.86  | 8.85  |
| `on-person` / `b`        | 4.5   | 5.70  | 8.17  |
| `bad` / `bg`             | 3     | 5.20  | 7.04  |
| `good` / `bg`            | 3     | 5.48  | 9.86  |
| `bg` / `bad`             | 4.5   | 5.20  | 7.04  |
| `vivid` / `bg`           | 3     | 5.25  | 5.33  |
| `a` / `card`             | 4.5   | 4.86  | 8.09  |
| `b` / `card`             | 4.5   | 5.70  | 7.47  |
| `edge` / `card`          | 3     | 3.51  | 4.09  |
| `code-fg` / `code-row`   | 4.5   | 12.69 | 12.88 |
| `code-sql` / `code-row`  | 4.5   | 9.38  | 9.52  |
| `code-key` / `code-row`  | 4.5   | 8.47  | 8.60  |

## Type

Latin: Lexend (400, 600, 700, 800). Japanese: LINE Seed JP (400, 700, 800). Code:
JetBrains Mono (500, 600, ligatures off). The mock loads them from Google Fonts; the
site serves them itself.

| Element                                       | Phone                  | Desktop    | Weight  |
| --------------------------------------------- | ---------------------- | ---------- | ------- |
| Headline of the top page                      | from 43px              | up to 84px | 800     |
| Heading of a slide, a question or a challenge | from 25px              | up to 40px | 800     |
| `クリア`                                      | from 34px              | up to 72px | 800     |
| Section heading                               | from 28px              | up to 46px | 800     |
| Buttons, options and tests                    | 16–17px                | 17px       | 700–800 |
| Body of a slide, a reason, an explanation     | 16px (line height 1.7) | 17px       | 400     |
| Code                                          | 12.5px                 | up to 16px | 500     |
| Smallest (the source line)                    | 13px                   | 13px       | 400     |

## Layout

- At most 1180px wide, with 16px at the sides.
- Top page, desktop: heading and main button on the left, the test list on the right. On
  a phone the heading, the button, then the test list.
- Lesson: one thing per screen, centred, at most 620px wide. A slide and a question fit
  without scrolling. A challenge may scroll on a phone; pressing the main button brings
  the tests back into view.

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

| Decision                                      | Source (product, URL, date viewed)                                | Why                                                                     |
| --------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------- |
| One question per screen, a bar and `×`        | Duolingo's lesson screen, <https://www.duolingo.com/>, 2026-12-30 | The reader always knows the one thing to do, and how to leave           |
| A list of tests as the goal                   | The test output of CI, 2027-01-01                                 | The reader knows the finish line before choosing, and sees it reached   |
| One choice per decision, not a free selection | A rejected option, 2027-01-02                                     | With a free selection, picking everything passes                        |
| No bordered grid of cards as the frame        | A rejected option, 2026-12-31                                     | It read as an information panel                                         |
| No nested workbench panels                    | A rejected option, 2026-12-31                                     | Boxes inside boxes, and too long on a phone                             |
| No open page of prose and figures             | A rejected option, 2026-12-31                                     | Too many elements and too much text                                     |
| Tailwind v4 kept                              | The scaffold, 2026-12-31                                          | Tokens already live in one place, and nothing is gained by replacing it |

## Opening the mocks

- `challenge.html` follows the scheme of the operating system. Solved with
  `(user_id, created_at)` and GIN.
- `final.html` reads `final.css` beside it. Screens `#top` and `#scene`, scheme
  `?theme=dark`, language `?lang=en`.
