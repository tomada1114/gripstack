import { contentPaths } from "@gripstack/contract";
import { expect, type Page } from "@playwright/test";

import { LOCALES, type Locale } from "../../src/i18n/locales";
import { MESSAGES } from "./catalogs";
import {
  countOf,
  decide,
  lessonAddress,
  plain,
  publishedChallenge,
  recordedRuns,
  runButton,
  runTests,
  steps,
  testList,
  walk,
} from "./lesson-page";
import { it } from "./site";

const challenge = publishedChallenge("en");
const { all, worst, clearing } = recordedRuns();
const { cleared, retry, running } = MESSAGES.en.Challenge;

/** The names of the tests that are off the screen or under the header. */
function namesOutOfView(page: Page, locale: Locale): Promise<string[]> {
  return testList(page, locale)
    .getByRole("listitem")
    .evaluateAll((rows) => {
      const header = document.querySelector("header")?.getBoundingClientRect();
      return rows
        .map(({ children: [, name] }) => ({
          text: name?.textContent ?? "",
          box: name?.getBoundingClientRect(),
        }))
        .filter(
          ({ box }) =>
            box === undefined ||
            box.top < (header?.bottom ?? 0) ||
            box.bottom > window.innerHeight,
        )
        .map(({ text }) => text);
    });
}

/**
 * Write down what the tests go through from now on: how many were still running after
 * each change on the screen, and every line a screen reader was given.
 */
async function watchRun(
  page: Page,
): Promise<() => Promise<{ left: number[]; read: string[] }>> {
  const tests = testList(page, "en");
  // Until the recording is there, a run would begin with a wait for it.
  await expect(tests.locator("li strong").first()).not.toBeEmpty();
  const watched = await tests.evaluateHandle((list, word) => {
    const seen: { left: number[]; read: string[] } = { left: [], read: [] };
    const status = list.querySelector("[role=status]");
    let last = status?.textContent ?? "";
    new MutationObserver(() => {
      const words = [...list.querySelectorAll("li strong")];
      const left = words.filter(({ textContent }) => textContent === word).length;
      if (left !== seen.left.at(-1)) seen.left.push(left);
      const line = status?.textContent ?? "";
      if (line !== last && line !== "") seen.read.push(line);
      last = line;
    }).observe(list, { subtree: true, childList: true, characterData: true });
    return seen;
  }, running);
  return () => watched.jsonValue();
}

it.describe("a challenge", () => {
  it.beforeEach(async ({ page }) => {
    await page.goto(lessonAddress("en", challenge.itemId));
  });

  it("shows for every combination what was recorded", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const run of all) {
      await runTests(page, "en", run);

      await expect(testList(page, "en").locator("li strong")).toHaveText(
        challenge.tests.map(({ id }) =>
          plain(run.tests[id]?.pass === true ? challenge.pass : challenge.fail),
        ),
      );
    }

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(cleared);
  });

  it("shows one result after another, and reads out the count once", async ({
    page,
  }) => {
    const seen = await watchRun(page);

    await runTests(page, "en", worst);

    const { length } = challenge.tests;
    expect(await seen()).toEqual({
      left: Array.from({ length: length + 1 }, (_, landed) => length - landed),
      read: [countOf("en", worst)],
    });
  });

  it("shows every result at once where less motion is asked for", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const seen = await watchRun(page);

    await runTests(page, "en", worst);

    expect(await seen()).toEqual({
      left: [0],
      read: [countOf("en", worst)],
    });
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    it(`never moves its button, at ${String(viewport.width)}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const button = runButton(page, "en");
      // On the page, not on the screen: the screen may scroll to the tests.
      const place = (): Promise<number[]> =>
        button.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return [x, y + window.scrollY, width, height].map(Math.round);
        });
      await decide(page, "en", worst);
      const before = await place();

      for (const run of ["first", "second"]) {
        await button.click();
        await expect(button).toHaveText(running);
        expect(await place(), `${run}, running`).toEqual(before);
        await expect(button).not.toHaveText(running);
        expect(await place(), `${run}, over`).toEqual(before);
      }
    });
  }

  it("can be cleared with the keyboard alone", async ({ page }) => {
    const heading = page.getByRole("heading", { level: 1 });
    await page.getByRole("radio").first().focus();
    for (const { id, options } of challenge.decisions) {
      for (const option of options) {
        if (option.id === clearing.picks[id]) break;
        await page.keyboard.press("ArrowDown");
      }
      await page.keyboard.press("Space");
      await page.keyboard.press("Tab");
    }
    await expect(runButton(page, "en")).toBeFocused();

    await page.keyboard.press("Enter");

    await expect(heading).toHaveText(cleared);
    await expect(heading).toBeFocused();
  });
});

it.describe("the tests of a challenge", () => {
  for (const locale of LOCALES) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 320, height: 640 },
    ]) {
      it(`come into view at ${String(viewport.width)}px in ${locale}`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.goto(lessonAddress(locale, challenge.itemId));
        await runTests(page, locale, worst);
        const button = runButton(page, locale);

        // The second run is the one that opens the reasons and makes the list longer.
        await button.click();

        await expect(button).toHaveText(MESSAGES[locale].Challenge.running);
        expect(await namesOutOfView(page, locale)).toEqual([]);
        await expect(testList(page, locale).locator("li p").first()).toBeVisible();
        // The page scrolls a moment after the reasons are in the document.
        await expect.poll(() => namesOutOfView(page, locale)).toEqual([]);
      });
    }
  }
});

it.describe("a challenge, when something comes between", () => {
  it("fetches its recording again, and clears with the picks it had", async ({
    page,
  }) => {
    const recording = `**${contentPaths.recording(challenge.itemId)}`;
    let refused = 0;
    await page.route(recording, (route) => {
      refused += 1;
      return route.abort();
    });
    await page.goto(lessonAddress("en", challenge.itemId));
    await decide(page, "en", clearing);
    await expect(page.getByRole("button", { name: retry })).toBeVisible();
    await runButton(page, "en").click();
    await expect.poll(() => refused).toBe(2);
    await page.unroute(recording);

    await page.getByRole("button", { name: retry }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(cleared);
  });

  it("goes on for a reader who left in the middle of a run", async ({ page }) => {
    const question = steps("en").at(-1);
    await page.goto(lessonAddress("en", question?.id));
    await page
      .getByRole("radio", { name: question?.answer ?? "", exact: true })
      .click();
    await page
      .getByRole("button", { name: MESSAGES.en.Lesson.next, exact: true })
      .click();
    await decide(page, "en", worst);
    await runButton(page, "en").click();
    await expect(runButton(page, "en")).toHaveText(running);

    await page.goBack();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      question?.heading ?? "",
    );
    await page.goForward();

    await runTests(page, "en", clearing);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(cleared);
  });

  it("clears without a connection once it is open, and leaves nothing behind", async ({
    page,
    context,
  }) => {
    await walk(page, "en", async ({ id }) => {
      if (id === steps("en")[0]?.id) {
        await page.waitForLoadState("networkidle");
        await context.setOffline(true);
      }
    });

    expect(await context.storageState({ indexedDB: true })).toEqual({
      cookies: [],
      origins: [],
    });
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  });
});
