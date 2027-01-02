# UX guidelines

Rules that hold on every screen, each with the check that proves it. A screen's content
and copy are in [../product/ux-flows.md](../product/ux-flows.md). An issue cites a rule
by its ID.

## 1. Navigation

- **NAV-1**: No URL redirects by IP address or `Accept-Language`. The language link
  points at the same path with only the language prefix replaced.
  - Check: requests for `/`, `/ja/` and `/en/` with `Accept-Language: en-US` all answer
    `200`, never `3xx`; on every page the language link's `href` equals the current path
    with its first segment replaced.
- **NAV-2**: Every published lesson opens and can be finished without logging in, and
  its parts can be opened in any order. No login gate or modal covers content.
  - Check: with empty cookies and storage, Playwright walks every public lesson from the
    first slide to the cleared finish without meeting an overlay.
- **NAV-3**: A theme that is not ready is one line of plain text per field, never a dead
  card, a lock icon or a disabled link.
  - Check: the list has no theme card with `aria-disabled="true"`, `disabled` or no
    target.
- **NAV-4**: While solving without theme names, the theme's name and slug appear nowhere
  until the item is solved: not in `<title>`, headings, breadcrumbs, the URL or visible
  text.
  - Check: from the start until just before solving, `document.title`, `location.href`
    and `document.body.innerText` contain no theme name or slug.
- **NAV-5**: One screen holds one thing: one slide, one question or one challenge. Two
  items never share a screen.
  - Check: on every step of every lesson, exactly one item or slide is in the DOM's
    visible part.
- **NAV-6**: At most one main button (the blue one) and one question per screen. The
  closing band on the top page sits a screen's height away.
  - Check: on every screen and step, at most one main button is in the viewport, and
    there is exactly one `h1`.

## 2. Feedback

- **FB-1**: Never answer a pick with only a verdict (`不正解`, `間違い`, `Wrong`,
  `Incorrect`). A picked option of a question answers with its one-line reason.
  - Check: CI finds no verdict word in the UI catalogs or lesson texts, and the lesson
    schema requires a reason for every option of a question and for every failing option
    of a challenge.
- **FB-2**: In a challenge, the first failed run shows which tests failed and one line
  saying that the reasons come next. Every later failed run also shows the reason under
  each failed test.
  - Check: after one failed run no reason is in the DOM; after the second, each failed
    test has exactly one.
- **FB-3**: A challenge names the product and version that was run, in one line. One
  that was re-enacted or simulated says so. Pass and fail are read from the recording,
  and measured values are not shown.
  - Check: every recording has a source and its element is not empty; no component
    hard-codes an outcome; no test's text contains a time or a row count.
- **FB-4**: After `テストを実行` every test's name is in view. Where the picks and the
  tests do not fit together, the page scrolls the tests up as the run starts, and once
  more when the reasons push a name out of view.
  - Check: at `390x844` and at `320x640`, after a run with reasons, every test's name is
    in the viewport.

## 3. Motion

- **MOT-1**: The answer to a press starts in the same frame. Ordinary motion ends within
  0.4 s, the results of a run within 1.8 s, and "cleared" within 1.2 s. Outside a run
  the next input is accepted while something still moves.
  - Check: Playwright sends the next input immediately and the state advances.
- **MOT-2**: Endless motion is allowed only for the background strands and light, and
  moves only `transform`, `opacity` and the position of a line.
  - Check: `infinite` appears in CSS only on the listed animation names.
- **MOT-3**: With `prefers-reduced-motion: reduce`, flowing light, drifting and
  particles stop, and the results of a run appear together; changes of colour and shape
  remain.
  - Check: with reduced motion emulated, `document.getAnimations()` has nothing running
    0.5 s after opening any screen.
- **MOT-4**: One event moves once. A re-render, or a change of language or colour
  scheme, does not replay it.
  - Check: changing the colour scheme after a challenge is cleared produces no new
    particle.
- **MOT-5**: No sound, points, streaks, time limits, lives or ranks.
  - Check: review.

## 4. Wording

- **WRD-1**: No advertising words, no words that hurry the learner, no em dash (U+2014),
  in the UI or in lesson texts.
  - Check: CI matches nothing for `革新的`, `シームレス`, `圧倒的`, `次世代`,
    `revolutionary`, `seamless`, `supercharge`, `ストリーク`, `ランキング`, `streak`,
    `leaderboard`, `\u2014`.
- **WRD-2**: UI labels on `/ja/` pages are Japanese, except proper names and the English
  link. No decorative English and no written step number; the thin bar shows the step
  (read out as `2 / 9`).
  - Check: outside code and proper names, no step number and no all-capitals English
    label under `/ja/`.
- **WRD-3**: Code in a lesson is at most 12 lines of at most 40 half-width characters,
  with no comment and only ASCII English identifiers.
  - Check: a CI script over all code files.
- **WRD-4**: Text has a ceiling, in Japanese characters or English words: a slide 80 or
  40; a heading 24 or 12; a situation 80 or 40, and 160 or 80 in a practice question; a
  question 20 or 9; an option or a test 30 or 14; a reason 70 or 35; the explanation of
  a cleared challenge 260 or 110.
  - Check: the content build counts every lesson's texts and fails over the limit.
- **WRD-5**: Developer terms stay as developers say them (`テーブル`, `インデックス`,
  `トランザクション`). A term that a junior may not know is explained beside it, not
  replaced.
  - Check: review.

## 5. Touch and keyboard

- **INP-1**: No horizontal scrolling at any width from `320px` to `1280px`, in any
  state. Code wraps inside its frame, at `12.5px` or larger.
  - Check: at `320`, `375`, `390` and `1280px`, on every screen and step,
    `scrollWidth <= clientWidth` for the document and for code, and code is at least
    `12.5px`.
- **INP-2**: Everything pressed individually is at least `44px` in both directions
  (footer links: `32px` high).
  - Check: `getBoundingClientRect()` of every control except footer and inline links at
    phone width.
- **INP-3**: No single-character shortcuts. The options of one question or decision are
  one radio group: one `Tab` enters it and the next leaves it, arrow keys move inside
  it. In a decision an arrow key picks as it moves. In a question it only moves, and
  `Space` or `Enter` picks: a pick there is an answer, and passing an option is not
  answering with it.
  - Check: no global listener reacts to an alphanumeric key; with the focus elsewhere,
    arrows, `Home`, `End` and letters change nothing.

## 6. Accessibility

- **A11Y-1**: In both colour schemes, contrast is at least `4.5:1` for body and source
  text and `3.0:1` for text of 24px or more, control outlines and focus rings.
  - Check: axe-core's contrast rule has no violation on any screen and state.
- **A11Y-2**: Pass and fail differ in shape and words as well as colour: a check against
  a cross, each with a label.
  - Check: the two are distinguishable with saturation at 0.
- **A11Y-3**: The result of a run is announced once, as a count (`2 / 3 合格`), in a
  polite live region, not test by test.
  - Check: the live region changes once at the end of a run.
- **A11Y-4**: Never `outline: none` alone. Every control shows a visible focus ring, and
  closing a popover with `Esc` returns the focus to the button that opened it.
  - Check: a ring is drawn on every control, and `document.activeElement` is the trigger
    after `Esc`.

## 7. Loading and errors

- **ERR-1**: A lesson that is open works to its end after the connection drops, without
  a warning.
  - Check: after `context.setOffline(true)`, not logged in, every slide, question and
    combination of the challenge still works.
- **ERR-2**: A recording that cannot be fetched does not stop the lesson. The line and
  the button appear only inside the test list, the picks stay, and the next theme stays
  reachable.
  - Check: abort the recording request, run the tests, retry, and clear the challenge.
- **ERR-3**: A failed save does not stop learning: three retries, then one line with a
  button under the item.
  - Check: with the API answering `500`, the line appears after the retries, the next
    item opens, and the button saves once the API recovers.

## 8. Data

- **DAT-1**: Neither learning progress nor display settings are stored on the device.
  The only cookies are the ones login needs. No advertising or tracking script.
  - Check: after finishing a lesson without login, `localStorage`, `sessionStorage`,
    IndexedDB and cookies are empty, and nothing went to a third-party domain.
- **DAT-2**: Only when not logged in, one line at the bottom of a lesson offers login.
  It covers nothing.
  - Check: exactly one per lesson when logged out, none when logged in.
- **DAT-3**: Only items solved after logging in are recorded, on the server, and every
  device shows the same progress.
  - Check: solve A logged out, log in, solve B; another browser shows exactly `{B}`.

## 9. Performance

- **PERF-1**: The heading, the slides, the questions and the options are in the static
  HTML. The first slide waits for no API call and no in-browser database.
  - Check: no blocking `/api/*` request and no `.wasm` before the first slide is drawn.
- **PERF-2**: No Service Worker. Each challenge's recording is one static file, fetched
  when its lesson opens.
  - Check: `navigator.serviceWorker.getRegistrations()` is empty, and the build has one
    recording file per challenge.
- **PERF-3**: The main button never moves under a finger. Room for the results is
  reserved while the tests run, and a reason that opens pushes only what is below it,
  after the press ended. The scroll of FB-4 is the one exception.
  - Check: at `390x844` and `1440x900`, from `pointerdown` until the last result
    appears, the button's coordinates are equal.
- **PERF-5**: The background is one SVG and CSS. No `canvas` and no motion library.
  - Check: the build contains no motion library.
