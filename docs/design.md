# Design direction

A wide white screen with a large heading and one thing to touch. The lines and light in
the background move with the current state.

The working reference is [design/mock/final.html](design/mock/final.html) with its
stylesheet; "Opening the mock" below says how to reach each state. Where the mock and
this document disagree, this document wins. Behaviour is in
[design/ux-guidelines.md](design/ux-guidelines.md), content in
[product/ux-flows.md](product/ux-flows.md).

`src/app/globals.css` still carries the stock tokens; the values below replace them
before the first real screen is built.

## The lock

A later screen adapts to these; it does not renegotiate them.

| Field             | Value                                                                                                                                                                                                                                                                 |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary reference | The mock itself: an oversized heavy heading with one vivid blue line, one main button, wide margins, branching lines behind, two blurred lights on a diagonal                                                                                                         |
| Preserve          | White and slate ground; vivid blue only for the main action and one line of a heading; the margins; the branching lines; light and dark                                                                                                                               |
| Borrow only       | From Duolingo: one question per screen, and a header of a thin progress bar and `×`. From samwho.dev: a figure that moves before anything is read, and characters that keep their colour to the end                                                                   |
| Role rules        | Blue fill is the main button and nothing else. Person A is blue, person B is purple, in rails, tickets, seats and orders alike. Red is broken or a failed run, green is fixed or a safe run, always with a difference in shape                                        |
| Media strategy    | Figures drawn from lines, circles and squares (seat, ticket, door, field icons), code, and recorded runs. No photographs, emoji or mascots                                                                                                                            |
| Reject            | Two main buttons or two questions on a screen; long explanation up front; statistic cards; decorative numbering; points, streaks, time limits, lives, ranks, sound; right and wrong told by colour alone. The look of a textbook, an admin panel or a hacker terminal |
| Memorable move    | Picking a fix turns 182 red squares into 36 green rings, and the light behind turns from red to green. "Fixed" is seen before it is read                                                                                                                              |

## Size of a response

| Size   | Event                                               | Response                                                                                                    |
| ------ | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Small  | Advancing a person, pressing a line, choosing a dot | A small bounce or pop, within 0.4 s                                                                         |
| Medium | Sold twice, fixed                                   | The seat splits into two colours with `×2`, the ticket jumps, the light changes, the number and dots change |
| Large  | The name is revealed (once per scene)               | The oversized name, and 34 small particles                                                                  |
| Miss   | A line that is not the cause                        | A small shake and a one-line clue; no penalty                                                               |

The background's two lights are sky blue and indigo at rest, red and purple when broken,
green and sky blue when fixed. They follow the pointer slightly. Lines are faint behind
the heading and the figure, so they never cross text.

## Shapes

- **Radius:** main button 14px; a line of code 12px; the button that advances a person
  16px; a fix 18px; a card 22px; the code frame 24px; the figure and "Tell me more"
  28px; the field switch is a pill.
- **Shadow:** the figure, the code frame, the fixes, "Tell me more", and a card only
  while hovered. A card at rest has a 1px line.
- **Reserve the space:** the height of a button that appears later is there from the
  start, so nothing shifts after a press.

## Component recipes

- **Main button:** 54px high, blue fill, a soft shadow of the same blue.
- **Button that advances a person:** white, text and edge in the person's colour, 5px
  thick at the bottom; pressing it sinks by that thickness.
- **Code:** rows that read as one sheet. Pressing a cause line parts the rows and shows
  a dark gap.
- **Fix:** the chosen one turns green or red in both its edge and its fill.
- **Person:** a circle with an initial. Someone waiting is a ring without fill.
- **Dot of a recording:** a filled square is a failure, a hollow ring is safe. The
  chosen one has a 2px ring outside a gap in the ground colour.
- **Card:** the symptom, and the theme's name small beneath it.
- **Ordinary controls** (button, dialog, menu): shadcn/ui, coloured by these tokens.

## Colour

| Token (name in the mock)              | Light     | Dark      | Meaning                                 |
| ------------------------------------- | --------- | --------- | --------------------------------------- |
| `background` (`--bg`)                 | `#ffffff` | `#0a1020` | Ground                                  |
| `foreground` (`--fg`)                 | `#0f172a` | `#f1f5f9` | Headings and body                       |
| `muted-foreground` (`--muted`)        | `#475569` | `#a9b6ca` | Supporting text                         |
| `card` (`--card`)                     | `#ffffff` | `#111a2e` | Cards and the figure                    |
| `muted` (`--soft`)                    | `#f1f5f9` | `#18233a` | Hover, and a control that is off        |
| `border` (`--line`)                   | `#e2e8f0` | `#223049` | Decorative lines                        |
| `border-strong` (`--edge`)            | `#7b8aa0` | `#6b7c96` | The outline of the seat                 |
| `primary` (`--primary`)               | `#155dfc` | `#2b66f6` | Main button                             |
| `primary-hover`                       | `#0f4fe0` | `#3d74fb` | Main button, hovered                    |
| `primary-foreground` (`--on-primary`) | `#ffffff` | `#ffffff` | Text on the main button                 |
| `vivid` (`--vivid`)                   | `#155dfc` | `#3f83ff` | One line of a heading, the progress bar |
| `link` (`--link`)                     | `#155dfc` | `#8ab4ff` | Links and the focus ring                |
| `person-a` (`--a`)                    | `#0277b6` | `#38bdf8` | Person A                                |
| `person-b` (`--b`)                    | `#7c3aed` | `#b39bff` | Person B                                |
| `person-foreground` (`--on-person`)   | `#ffffff` | `#0a1020` | Text on a person                        |
| `recording-failure` (`--bad`)         | `#d3203a` | `#fb7185` | Broken, a run that failed               |
| `recording-success` (`--good`)        | `#047857` | `#34d399` | Fixed, a run that is safe               |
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

| Element                    | Phone                   | Desktop     | Weight  |
| -------------------------- | ----------------------- | ----------- | ------- |
| Headline of the top page   | from 43px               | up to 84px  | 800     |
| Question of a scene        | from 27px               | up to 48px  | 800     |
| Number of a recording      | 62px                    | up to 116px | 800     |
| The name (`排他制御`)      | from 60px               | up to 138px | 800     |
| Section heading            | from 28px               | up to 46px  | 800     |
| Buttons and fixes          | 16–17px                 | 17px        | 700–800 |
| Body of "Tell me more"     | 16px (line height 1.85) | 16px        | 400     |
| Code                       | 12.5px                  | up to 16px  | 500     |
| Smallest (the source line) | 13px                    | 13px        | 400     |

Only the initials shown for a chosen dot are 11.5–12px.

## Layout

- At most 1180px wide, with 16px at the sides.
- Top page, desktop: heading and main button on the left, the figure on the right. On a
  phone the figure is right under the heading and there is no main button.
- Scene: one per screen, centred, from top to bottom the question, the thing to touch,
  the buttons, without scrolling.

## How it is built

- Colours, radii, shadows and type sizes are tokens in `src/app/globals.css` and nowhere
  else. A component carries no raw colour and no arbitrary value such as `[13px]`.
- What moves (the background, the seat, the dots, the door) is plain CSS `@keyframes`,
  with no motion library, starting from the mock's stylesheet.
- Tokens read only from plain CSS go in `@theme static`, so that Tailwind does not drop
  them as unused.
- Light and dark follow the operating system. The mock's switch is for checking only.

## The ledger

| Decision                               | Source (product, URL, date viewed)                                | Why                                                                     |
| -------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------- |
| One question per screen, a bar and `×` | Duolingo's lesson screen, <https://www.duolingo.com/>, 2026-12-30 | The reader always knows the one thing to do, and how to leave           |
| A figure that moves before any text    | samwho.dev, <https://samwho.dev/load-balancing/>, 2026-12-30      | The symptom is felt before it is explained                              |
| No bordered grid of cards as the frame | A rejected option, 2026-12-31                                     | It read as an information panel                                         |
| No nested workbench panels             | A rejected option, 2026-12-31                                     | Boxes inside boxes, and too long on a phone                             |
| No open page of prose and figures      | A rejected option, 2026-12-31                                     | Too many elements and too much text                                     |
| Tailwind v4 kept                       | The scaffold, 2026-12-31                                          | Tokens already live in one place, and nothing is gained by replacing it |

## Opening the mock

Open `final.html` directly in a browser; it reads `final.css` beside it and web fonts.

- Screens: `#top`, `#scene`. Steps: `?step=1` to `?step=4`.
- With a fix picked: `?step=3&fix=transaction`, or `for_update`, `conditional_update`.
- Scheme and language: `?theme=dark`, `?lang=en`. Example:
  `final.html?step=3&fix=for_update&theme=dark#scene`.

The mock's top page shows the site with all 26 themes; only the seat scene works. It was
checked in both languages and schemes at 320, 390 and 1440px for overflow, contrast,
touch size, text size, operation and agreement with the recording.
