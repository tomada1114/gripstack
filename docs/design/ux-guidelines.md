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
- **NAV-2**: Every published theme and scene opens and can be finished without logging
  in. No login gate or modal covers content.
  - Check: with empty cookies and storage, Playwright walks every public route from the
    cause line to the next scene without meeting an overlay.
- **NAV-3**: A theme that is not ready is one line of plain text per field, never a dead
  card, a lock icon or a disabled link.
  - Check: the list has no theme card with `aria-disabled="true"`, `disabled` or no
    target.
- **NAV-4**: While solving from symptoms, the theme's name and slug appear nowhere until
  step 4: not in `<title>`, headings, breadcrumbs, the URL or visible text.
  - Check: from the start until just before step 4, `document.title`, `location.href`
    and `document.body.innerText` contain no theme name or slug.
- **NAV-5**: While a theme has one programming language, neither a language switch nor
  the language's name is shown.
  - Check: no `<select>` or switch for the programming language in the DOM.
- **NAV-6**: At most one main button (the blue one) and one question per screen. The
  closing band on the top page sits a screen's height away.
  - Check: on every screen and step, at most one main button is in the viewport and a
    scene has exactly one `h1`.

## 2. Feedback

- **FB-1**: Never answer a pick with only a verdict (`不正解`, `間違い`, `Wrong`,
  `Incorrect`). A line that is not the cause answers with a one-line clue (25 Japanese
  characters or 12 English words at most); a fix that fails answers with the number of
  failures and the recording.
  - Check: CI finds no verdict word in the UI catalogs or scene texts, and the scene
    schema requires a clue for every non-cause line and a recording for every fix.
- **FB-2**: In step 3 the heading, the number, the recording and all the fixes fit on
  one screen without scrolling.
  - Check: at `390x844`, right after picking a fix, everything from the top of the `h1`
    to the bottom of the fixes is in view.
- **FB-3**: Step 3 names the product and version that was run, in one line, and "Tell me
  more" adds the date. A simulation says that it is one. The recording is drawn from the
  recording's data.
  - Check: every recording has a source and its element is not empty; no component
    hard-codes an order number or an outcome list.
- **FB-4**: The number of cases decides the shape. With 4 to 12 cases, use large
  labelled cells, not a grid of small ones.
  - Check: for every recording with 4 to 12 cases, each case has a text label and is at
    least `36px` high.

## 3. Motion

- **MOT-1**: The answer to a press starts in the same frame. Ordinary motion ends within
  0.4 s, "sold twice" and "fixed" within 0.9 s, and only the reveal of the name within
  1.2 s. The next input is accepted while something still moves.
  - Check: Playwright sends the next input immediately and the state advances.
- **MOT-2**: Endless motion is allowed only for the background strands and light, the
  arrow on an untouched figure, and the door in step 4, and moves only `transform`,
  `opacity` and the position of a line.
  - Check: `infinite` appears in CSS only on the listed animation names.
- **MOT-3**: With `prefers-reduced-motion: reduce`, flowing light, drifting, particles
  and the door stop; changes of colour and shape remain.
  - Check: with reduced motion emulated, `document.getAnimations()` has nothing running
    0.5 s after opening any screen.
- **MOT-4**: One event moves once. A re-render, or a change of language or colour
  scheme, does not replay it.
  - Check: changing the colour scheme after step 4 opens produces no new particle.
- **MOT-5**: No sound, points, streaks, time limits, lives or ranks.
  - Check: review.

## 4. Wording

- **WRD-1**: No advertising words, no words that hurry the learner, no em dash (U+2014),
  in the UI or in scene texts. `つかむ` and `すき間` are written in kana.
  - Check: CI matches nothing for `革新的`, `シームレス`, `圧倒的`, `次世代`,
    `revolutionary`, `seamless`, `supercharge`, `ストリーク`, `ランキング`, `streak`,
    `leaderboard`, `\u2014`, `隙`, `掴`.
- **WRD-2**: UI labels on `/ja/` pages are Japanese, except proper names and the English
  link. No decorative English and no written step number; the thin bar shows the step
  (read out as `3 / 4`).
  - Check: outside code and proper names, no step number and no all-capitals English
    label under `/ja/`.
- **WRD-3**: Code of every scene and fix is at most 12 lines of at most 40 half-width
  characters, with no comment and only ASCII English identifiers, and is referred to by
  line ID, never by line number.
  - Check: a CI script over all code files, including an exact match of line IDs with
    the scene definition.
- **WRD-4**: Text has a ceiling. Outside code and buttons, one step shows at most 80
  Japanese characters or 40 English words; a question is at most 20 characters or 9
  words. Long explanation lives only in "Tell me more", at most 260 characters or 110
  words. There is exactly one question about the reader's own code.
  - Check: the content build counts every scene's texts and fails over the limit.

## 5. Touch and keyboard

- **INP-1**: No horizontal scrolling at any width from `320px` to `1280px`, in any
  state. Code is split into pressable statements that wrap inside their frame, at
  `12.5px` or larger.
  - Check: at `320`, `375`, `390` and `1280px`, on every screen and step,
    `scrollWidth <= clientWidth` for the document and for code, and code is at least
    `12.5px`.
- **INP-2**: Everything pressed individually is at least `44px` in both directions
  (footer links: `32px` high). A grid of many orders is one drag surface with
  `touch-action: pan-y` and `44px` previous/next buttons.
  - Check: `getBoundingClientRect()` of every control except footer and inline links at
    phone width, and the grid's `touchAction`.
- **INP-3**: No single-character shortcuts. Arrow keys act only while the focus is
  inside the figure of step 1 or on the recording's dots.
  - Check: no global listener reacts to an alphanumeric key; with the focus elsewhere,
    arrows, `Home`, `End` and letters change nothing.

## 6. Accessibility

- **A11Y-1**: In both colour schemes, contrast is at least `4.5:1` for body and source
  text and `3.0:1` for text of 24px or more, control outlines and focus rings.
  - Check: axe-core's contrast rule has no violation on any screen and state.
- **A11Y-2**: Success and failure in a recording differ in shape as well as colour:
  filled against hollow, or different marks and labels.
  - Check: the two are distinguishable with saturation at 0.
- **A11Y-3**: A grid of many orders is one focusable element with `role="slider"`, whose
  `aria-valuetext` gives the chosen order and its result.
  - Check: `aria-valuemin`, `-max`, `-now` and a non-empty `-valuetext` exist and follow
    the arrow keys.
- **A11Y-4**: Never `outline: none` alone. Every control shows a visible focus ring, and
  closing a popover with `Esc` returns the focus to the button that opened it.
  - Check: a ring is drawn on every control, and `document.activeElement` is the trigger
    after `Esc`.

## 7. Loading and errors

- **ERR-1**: A scene that is open works to its end after the connection drops, without a
  warning.
  - Check: after `context.setOffline(true)`, not logged in, every line, fix and recorded
    run still works.
- **ERR-2**: A recording that cannot be fetched does not stop the scene. The totals and
  one sample run in the HTML carry it to the explanation; a reload button appears only
  inside the recording's frame.
  - Check: abort the recording request, pick a fix, and reach the explanation and the
    next scene.
- **ERR-3**: A failed save does not stop learning: three retries, then one line with a
  button under the scene.
  - Check: with the API answering `500`, the line appears after the retries, the next
    scene opens, and the button saves once the API recovers.

## 8. Data

- **DAT-1**: Neither learning progress nor display settings are stored on the device.
  The only cookies are the ones login needs. No advertising or tracking script.
  - Check: after finishing a scene without login, `localStorage`, `sessionStorage`,
    IndexedDB and cookies are empty, and nothing went to a third-party domain.
- **DAT-2**: Only when not logged in, one line at the bottom of a scene offers login. It
  covers nothing.
  - Check: exactly one per scene when logged out, none when logged in.
- **DAT-3**: Only scenes solved after logging in are recorded, on the server, and every
  device shows the same progress.
  - Check: solve A logged out, log in, solve B; another browser shows exactly `{B}`.

## 9. Performance

- **PERF-1**: The heading, the figure and the code are in the static HTML. Step 1 waits
  for no API call and no in-browser database.
  - Check: no blocking `/api/*` request and no `.wasm` before step 1 is drawn.
- **PERF-2**: No Service Worker. Each scene's recording is one static file (the seat
  scene is about 3.3 KB gzipped).
  - Check: `navigator.serviceWorker.getRegistrations()` is empty, and the build has one
    recording file per scene.
- **PERF-3**: The fix buttons never move, while a recording loads or when the fix
  changes. Room for a button that appears later is reserved from the start.
  - Check: the buttons' coordinates are equal before and after, on a slow connection.
- **PERF-4**: Choosing a dot and showing its order happen in the same frame as the
  `pointermove` or `keydown`.
  - Check: a test reads the order in the same frame.
- **PERF-5**: The background is one SVG and CSS. No `canvas` and no motion library.
  - Check: the build contains no motion library.
