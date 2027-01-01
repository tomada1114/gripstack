# Product

## What it is, and who it is for

Gripstack is a learning site for engineering fundamentals that a reader learns by
breaking and fixing, in the browser, without installing anything. Its reader writes code
by feel, or can stand up a simple local site, and has never been taught why the same
seat sells twice or why a changed URL shows someone else's invoice.

Every lesson is a **scene**: a small system with one symptom. The reader causes the
symptom by hand, finds the line that allows it, picks a fix, and only then learns what
the thing is called. What the screen shows after a fix is a recording of a real run (a
real PostgreSQL, a real HTTP server, a real browser), not an animation of what ought to
happen.

The site covers five fields: databases, security, APIs and the web, system design, and
architecture (how code is organised). It is in Japanese and English from the first day,
and it is meant to become the place people are sent to for these fundamentals.

## The core actions

- Solve a scene: break it, find the line, fix it, learn the name.
- Solve scenes from symptoms alone, with the theme names hidden, and, when logged in,
  come back to the ones that went wrong.

## What holds for every decision

- **A mobile app must stay possible.** Nothing is decided in a way that only works on
  the web: teaching material is also published as JSON, the server is a plain REST API,
  and the rules of a scene and of learning progress know no screen.
- **Programming languages and display languages can be added** without rewriting a
  scene. TypeScript comes first, Python second.
- **No theme is thin.** A theme ships with all of its scenes or not at all, and the site
  opens to the public only when all 26 themes are ready.
- **Reading needs no account.** Logging in adds one thing: progress is remembered.

## Non-goals

Moving one of these into scope is a human's decision.

- AI grading and free-text answers.
- Points, streaks, rankings, lives, time limits and sound.
- Advertising and third-party tracking.
- Running a reader's own code or SQL, and a database inside the browser.
- Lessons on operating a tool (Docker, CI services, a cloud console), on algorithms, or
  on a language's syntax.
- Offline use through a Service Worker.

## Where the detail is

- [product/requirements.md](product/requirements.md): the features, the curriculum, the
  limits and what is still untried.
- [product/ux-flows.md](product/ux-flows.md): every screen, its states and its copy.
