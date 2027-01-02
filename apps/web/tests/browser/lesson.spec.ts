import { AxeBuilder } from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { LOCALES } from "../../src/i18n/locales";
import { MESSAGES } from "./catalogs";
import { lessonAddress, nextButton, plain, publishedLesson, walk } from "./lesson-page";
import { it } from "./site";

/** Every text set in the code font that is on the screen, with its size in pixels. */
function codeSizes(page: Page): Promise<number[]> {
  return page
    .locator("code:visible")
    .evaluateAll((codes) =>
      codes.map((code) => Number.parseFloat(getComputedStyle(code).fontSize)),
    );
}

/**
 * What is wider than its frame: the page itself, or a box in it that scrolls or cuts its
 * content off, which the page's own width does not show. Text for a screen reader
 * alone is 1px wide on purpose.
 */
function tooWide(page: Page): Promise<string[]> {
  return page
    .locator("html, main *:visible")
    .evaluateAll((elements) =>
      elements
        .filter(
          ({ scrollWidth, clientWidth }) =>
            clientWidth > 1 && scrollWidth > clientWidth,
        )
        .map(({ outerHTML }) => outerHTML.slice(0, 200)),
    );
}

it.describe("a lesson, step by step", () => {
  for (const locale of LOCALES) {
    for (const colorScheme of ["light", "dark"] as const) {
      it(`has nothing for axe to find in ${locale}, ${colorScheme}`, async ({
        page,
      }) => {
        // The background and the cards fade in, and a colour half-way is not one.
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });

        await walk(page, locale, async ({ id }) => {
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect(
            violations.map(({ id: rule, nodes }) => [rule, nodes[0]?.html]),
            id,
          ).toEqual([]);
        });
      });
    }

    it(`shows one slide or question at a time in ${locale}`, async ({ page }) => {
      const { lecture, quiz } = publishedLesson(locale);
      const headings = [
        ...lecture.map(({ heading }) => plain(heading)),
        ...quiz.map(({ question }) => plain(question)),
      ];

      await walk(page, locale, async ({ heading }) => {
        const shown = page.locator("h1:visible");
        await expect(shown).toHaveText([heading]);
        for (const other of headings.filter((each) => each !== heading)) {
          await expect(
            page.locator("main").getByText(other, { exact: true }),
          ).toBeHidden();
        }
      });
    });

    for (const width of [320, 375, 390, 1280]) {
      it(`fits ${String(width)}px in ${locale}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 640 });

        await walk(page, locale, async ({ id }) => {
          expect(await tooWide(page), id).toEqual([]);
          for (const size of await codeSizes(page)) {
            expect(size, id).toBeGreaterThanOrEqual(12.5);
          }
        });
      });
    }

    it(`has nothing smaller than a finger to press in ${locale}`, async ({ page }) => {
      // A step moves in, and a box measured on its way is a rounding error off.
      await page.emulateMedia({ reducedMotion: "reduce" });

      await walk(page, locale, async ({ id }) => {
        const controls = page.locator("a:visible, button:visible");
        for (const control of await controls.all()) {
          const box = await control.boundingBox();
          const name = `${id}: ${(await control.textContent()) ?? ""}`;
          expect(box?.width, name).toBeGreaterThanOrEqual(44);
          expect(box?.height, name).toBeGreaterThanOrEqual(44);
        }
      });
    });
  }

  it("has nothing moving half a second after it opened, where that is asked for", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(lessonAddress("en"));
    await page.waitForTimeout(500);

    const running = await page.evaluate(() =>
      document
        .getAnimations()
        .filter(({ playState }) => playState === "running")
        .map((animation) => animation.id),
    );

    expect(running).toEqual([]);
  });
});

it.describe("a question", () => {
  const { quiz } = publishedLesson("en");
  const [question, following] = quiz;
  if (question === undefined || following === undefined) {
    throw new Error("These tests need a lesson with two questions.");
  }
  const options = question.options.map(({ id, text, reason }) => ({
    id,
    text: plain(text),
    reason: plain(reason),
  }));
  const answer = options.findIndex(({ id }) => id === question.answer);
  const wrong = options.findIndex(({ id }) => id !== question.answer);
  const { next, otherReasons } = MESSAGES.en.Lesson;

  it.beforeEach(async ({ page }) => {
    await page.goto(lessonAddress("en", question.itemId));
    await expect(page.getByRole("radio").first()).toBeVisible();
  });

  it("opens the reason of a wrong option right beneath it", async ({ page }) => {
    const radios = page.getByRole("radio");

    await radios.nth(wrong).click();

    const reason = page.getByText(options[wrong]?.reason ?? "", { exact: true });
    await expect(reason).toBeVisible();
    const top = (await reason.boundingBox())?.y ?? 0;
    const picked = await radios.nth(wrong).boundingBox();
    const nextOption = await radios.nth(wrong + 1).boundingBox();
    expect(top).toBeGreaterThanOrEqual((picked?.y ?? 0) + (picked?.height ?? 0) - 1);
    expect(top).toBeLessThan(nextOption?.y ?? 0);
    await expect(nextButton(page, "en")).toBeHidden();

    await radios.nth(answer).click();

    await expect(radios.nth(answer)).toBeChecked();
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    it(`keeps room for the way on, at ${String(viewport.width)}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      const radios = page.getByRole("radio");
      const button = nextButton(page, "en");
      // A reason that opens pushes the options below it and the button alike. So the
      // button came into no new room if it keeps its distance to the options.
      const distance = async (): Promise<number> => {
        const group = await page.getByRole("radiogroup").boundingBox();
        const { y } = (await button.boundingBox()) ?? { y: Number.NaN };
        return y - (group?.y ?? 0) - (group?.height ?? 0);
      };
      /** Where the options down to this one are, which no reason below them may move. */
      const placesTo = (last: number): Promise<unknown[]> =>
        Promise.all(
          options.slice(0, last + 1).map((_, index) => radios.nth(index).boundingBox()),
        );
      await radios.nth(wrong).click();
      await expect(button).toBeHidden();
      const room = await distance();
      const toAnswer = await placesTo(answer);

      await radios.nth(answer).click();

      await expect(button).toBeVisible();
      expect(await distance()).toBeCloseTo(room, 0);
      expect(await placesTo(answer)).toEqual(toAnswer);

      const unopened = options.findIndex((_, i) => i !== wrong && i !== answer);
      const toUnopened = await placesTo(unopened);

      await page.getByRole("button", { name: otherReasons }).click();

      await expect(page.getByText(options[unopened]?.reason ?? "")).toBeVisible();
      expect(await placesTo(unopened)).toEqual(toUnopened);
    });
  }

  it("opens the reasons of the others once it is answered", async ({ page }) => {
    await page.getByRole("radio").nth(answer).click();

    await page.getByRole("button", { name: otherReasons }).click();

    for (const { reason } of options) {
      await expect(page.getByText(reason, { exact: true })).toBeVisible();
    }
  });

  it("is one stop of the Tab key, and the arrow keys only move inside it", async ({
    page,
  }) => {
    const radios = page.getByRole("radio");
    await radios.first().focus();

    await page.keyboard.press("ArrowDown");

    await expect(radios.nth(1)).toBeFocused();
    await expect(radios.nth(1)).not.toBeChecked();

    await page.keyboard.press("Space");

    await expect(radios.nth(1)).toBeChecked();

    await page.keyboard.press("Shift+Tab");

    await expect(page.getByRole("radiogroup").locator(":focus")).toHaveCount(0);
  });

  it("goes on at once, and back with the browser's button", async ({ page }) => {
    const heading = page.getByRole("heading", { level: 1 });
    const way = page.getByRole("button", { name: next, exact: true });
    await page.getByRole("radio").nth(answer).click();
    await way.click();
    await expect(heading).toHaveText(plain(following.question));
    await expect(heading).toBeFocused();

    await page.goBack();

    await expect(heading).toHaveText(plain(question.question));
  });
});

it.describe("the way out of a lesson", () => {
  for (const locale of LOCALES) {
    it(`leads to the top page in ${locale}`, async ({ page }) => {
      await page.goto(lessonAddress(locale));

      await page.getByRole("link", { name: MESSAGES[locale].Lesson.close }).click();

      await expect(page).toHaveURL(`/${locale}/`);
    });
  }
});
