---
name: designing-ui
description: >
  Covers this site's design system and how a screen is built from it: which colour,
  shape, size and motion stands for which role, picking a component recipe, adding one,
  drawing a lecture figure, the tokens in apps/web/src/app/globals.css, shadcn/ui
  components under apps/web/src/components/ui/, cn and tailwind-merge, dark mode,
  measuring contrast, and reviewing a screen against the design. Use when building or
  restyling a screen, a component or a figure, choosing a color, type size, radius,
  spacing or motion, adding or renaming a theme token, or running the shadcn CLI.
---

# Designing UI

**Owns:** how a screen is built from the design system, how the system grows, the theme
tokens in `apps/web/src/app/globals.css`, how a shadcn/ui component enters
`apps/web/src/components/`, and the craft rules every screen follows. **Does not own:**
the values and the recipes themselves, which are in the design document, and the
numbered UX rules (AGENTS.md's "Where to write what" says where both are); which zone a
component may import from (`building-app-routes` and AGENTS.md's Architecture); the
TypeScript inside a component (`writing-typescript`); the words on a screen
(`localizing-ui`); the states a screen renders and its accessible names
(`building-screens`).

No gate sees what a screen looks like, and a drifted screen passes all of them. Read the
design document before styling, and compare the rendered screen with it afterwards.

## The system, and where each part is

The direction is settled. The design document opens with the **lock**: the reference,
what is kept from it, what each colour means, the media allowed, what is rejected, and
the one memorable move.

| You are deciding                           | Look it up in                                           |
| ------------------------------------------ | ------------------------------------------------------- |
| A colour                                   | The colour table, by the **Meaning** column, not by hue |
| What a button, test, option or card is     | The component recipes, then `apps/web/src/components/`  |
| A radius, a shadow, a type size            | Shapes and Type, by the role of the element             |
| How strongly something reacts to the input | The size of a response, by the event                    |
| Width, margins, what fits without a scroll | Layout                                                  |
| How a screen behaves and is operated       | The UX rules, cited by ID                               |
| How it looks and moves when put together   | The working mocks, opened in a browser                  |

## Building a screen from it

1. **Name the one thing the screen asks** (NAV-5, NAV-6). A second main button or a
   second question means that it is two screens.
2. **List its parts as recipes.** Every part is a recipe of the document or an ordinary
   control. Use the component when it exists; build it once, in
   `apps/web/src/components/`, when it does not.
3. **Style with tokens by role.** A value that is missing is a missing role: see the
   next section, and never write the raw value in the component.
4. **List what appears later**, such as a button or a result, and reserve its space in
   the first markup (PERF-3). Added afterwards, it moves everything around it.
5. **Review it** as "Reviewing a screen" below says.

Texts, names and results arrive as props. Only a lecture figure belongs to one theme;
every other component serves them all. **BACKGROUND:** `authoring-lessons`.

## Growing the system

Try in this order, and stop at the first that works: a recipe as it is; a recipe with
other content; a variant of a recipe; a new recipe. For a variant or a new recipe:

- Name it for its role ("a failing test"), never for its look ("red row").
- Check it against the lock's role rules and its reject list. A conflict is the owner's
  to settle; do not soften the lock to make room.
- Write the recipe, any new token with both its values and its meaning, and the reason
  into the design document **in the pull request that adds the component**. A component
  that the document does not know is how the next screen drifts.
- Measure every new pair of colours (below), and add it to the document's contrast
  table.

A surface with no precedent, one that no recipe comes close to, is researched and not
invented: [references/design-lock.md](references/design-lock.md).

## Lecture figures

What a figure may be drawn from and what its colours mean are in the lock, its smallest
type in Type, and its motion in the MOT rules. What is left to judge:

- It shows the one thing its slide says. Cover the heading and ask what the figure is
  about; if the answer is not the heading, draw another figure.
- When it does not fit at 320px, show fewer rows, not smaller ones.
- If it moves, its last state carries the meaning alone, because with reduced motion it
  may be all the reader sees.
- It is decoration to a screen reader when the slide's text says the same. When it says
  more, it has a text alternative from the lesson's text files.

A figure is one component under `apps/web/src/components/figures/<theme>/`, made with
`createFigure` and the names of the texts it draws. The `index.ts` of its theme lists it
by slide ID, and `figures/slide-figure.tsx` loads each theme on its own, so that a
reader of one gets the code of no other. A text that is missing, or that no figure
draws, stops the export. A screen renders `SlideFigure` and never names a figure. A
single value that the figure can point at is a `Chip`, so that all figures point the
same way.

A choice that the document does not cover, such as how a lit row differs from the
others, is settled on a real figure and written there with it, as "Growing the system"
says.

## Foundation

Tailwind v4 with no `tailwind.config.js`: `postcss.config.mjs` is the whole of the build
wiring, and the theme is CSS. Tokens are declared once in `globals.css` and consumed as
utilities; a component never carries a raw color, a one-off `px` type size, or an
arbitrary-value color.

- `components.json` points every shadcn alias inside one zone — `@/components`,
  `@/components/ui`, `@/components/lib`, `@/components/lib/utils`, `@/components/hooks`
  — so the CLI writes into `apps/web/src/components/` and nowhere else.
- `pnpm dlx shadcn@latest …` cannot run from the repository root: the CLI's own
  dependency graph reaches a package that `pnpm-workspace.yaml`'s `trustPolicy` refuses.
  Run it from a scratch directory outside the checkout and point it back with
  `-c <path to this checkout>/apps/web`, so the component lands in
  `apps/web/src/components/` while nothing installed into the repository bypasses the
  policy. Any package the component needs is then added with
  `pnpm --filter @gripstack/web add`, under the review `managing-dependencies` owns.
- Rewrite the copy's imports on the way in: `cn` from `@/components/lib/utils`, and
  `Slot` from `@radix-ui/react-slot` rather than the `radix-ui` umbrella, which pulls
  every Radix primitive in for one. Give the props an `interface` and the function an
  explicit return type. `apps/web/src/components/ui/button.tsx` is the worked example.
- A copied component is ordinary source to edit, not a dependency to configure around.
  Restyle each copy to the design document on the way in: an untouched default carries
  the stock palette and radius.
- Prefer a registry component over a hand-rolled one. The lock's reject list still
  applies to a component that ships inside a library.

## Tokens

- The shape is shadcn's: a plain custom property on `:root` per color, mapped onto a
  utility by `@theme inline`. `inline` makes the utility read the property itself, which
  is what lets one media query swap every value.
- Dark mode follows `prefers-color-scheme` and nothing else — Tailwind v4's default
  `dark:` variant is the same media query. shadcn's `.dark` class is not used, because
  nothing sets it; a project that adds a theme toggle moves the dark values under a
  selector and redeclares the variant with `@custom-variant dark`.
- A token declared directly in a plain `@theme` block is emitted only once some utility
  uses it, so `var()` against an unused one from hand-written CSS resolves to nothing.
  Declare such a block `@theme static` when raw CSS reads the tokens too.
- Never give a size token and a color token the same name. With `--color-body` and
  `--text-body` both declared, a bare `text-body` always resolves to the color, and the
  size is reachable only through `text-[length:var(--text-body)]`.
- `twMerge` knows only Tailwind's default theme. A custom `--text-*` size is filed with
  the colors, so `cn("text-figure", "text-muted-foreground")` silently drops the size. A
  new size, radius or shadow is therefore added to the list in
  `apps/web/src/components/lib/utils.ts` too; `apps/web/tests/design-tokens.test.ts`
  fails when it is not.

## Measuring contrast

Measure contrast; never estimate it. For every foreground/background token pair a change
adds or alters — including one it alters by changing only one side — compute the WCAG
2.x ratio in both color schemes, from the values in `globals.css`'s `:root` block and
its `prefers-color-scheme: dark` block. Body text needs 4.5:1; large text and UI parts
(a control's boundary, a focus ring, an icon that carries meaning) need 3:1. Placeholder
and disabled colors never carry a label.

Write every pair into the design document's contrast table, and every color into its
color table: `apps/web/tests/design-tokens.test.ts` compares both with `globals.css`,
and fails on a value that differs or a pair below its need. A pair that is not in the
table is checked by nothing. Compute a new pair with
[references/design-lock.md](references/design-lock.md)'s script.

## Craft rules

- Preflight resets headings, links and margins. `globals.css` restores heading sizes and
  link underlines in `@layer base`, and deliberately does not restore a `<p>` margin: a
  base margin leaks into every caption set beside a button in a flex row. Space with the
  container's `gap-*`, not with margins on the children.
- Tailwind v4's Preflight also gives a button `cursor: default`; the base layer restores
  the pointer for enabled buttons. Keep that rule rather than adding `cursor-pointer`
  per component.
- Focus is visible on every control; never remove a ring to tidy a field.
- Motion, and what remains of it under `prefers-reduced-motion`, follows the MOT rules.
  A wait state is one shared inline status, not a new spinner per screen.
- Mobile is not a later pass: the column is fluid below the first breakpoint, and no
  screen scrolls horizontally.

## Reviewing a screen

No gate sees what a screen looks like. The agent's part comes first:

- `pnpm build && pnpm test:smoke`: the page builds and answers over HTTP.
- A rendered test that finds the screen's controls by role and accessible name, which
  proves structure and labels, not appearance. **REQUIRED:** `writing-tests`.
- The contrast numbers for every pair the change touched.
- The diff read against the design document: tokens only, no raw color or arbitrary
  value, nothing the reject list rules out, and every new part written there as a
  recipe.

The human's part, asked once: in a single message, give the owner the command that
starts a dev server on a free port (`pnpm dev --port <port>`) and the URL to open, and
ask them to view the screen in light and in dark, in both languages (they wrap at
different places), at 320px and on a desktop, with reduced motion on, and by keyboard
alone with the focus ring visible on every control — each compared against the lock.
Asking ends your turn, and a server of yours is stopped before it does, so the owner
starts this one. **REQUIRED:** `running-the-app` for the procedure.

The pull request carries what they saw, item by item, and "not reviewed" for any item
nobody looked at — a green run never stands in for it.
