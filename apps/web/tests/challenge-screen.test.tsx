import type { RecordingJson } from "@gripstack/contract";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Lesson } from "@/components/lesson/lesson";
import { LOCALES, type Locale } from "@/i18n/locales";
import { MESSAGES } from "@/i18n/messages";

import { challenge, recording } from "./sample-challenge";
import { sampleLesson } from "./sample-lesson";

const en = MESSAGES.en.Challenge;
const RECORDING_ADDRESS = "/content/v1/recordings/sample-slow.json";

const serve = vi.fn<(address: string, init?: RequestInit) => Promise<Response>>();

function open({
  locale = "en",
  nextTheme,
}: { locale?: Locale; nextTheme?: string } = {}): void {
  render(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      <Lesson
        lesson={sampleLesson({ kind: "challenge", challenge })}
        nextTheme={nextTheme}
      />
    </NextIntlClientProvider>,
  );
}

/** The screen once the recording has arrived: the system as it is now. */
async function openReady(options?: Parameters<typeof open>[0]): Promise<void> {
  open(options);
  await screen.findByText(/PostgreSQL|再現|re-enactment/);
}

function heading(): HTMLElement {
  return screen.getByRole("heading", { level: 1 });
}

function runButton(): HTMLElement {
  return screen.getByRole("button", { name: en.run });
}

function choose(...options: readonly string[]): void {
  for (const option of options) {
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(`^${option}`) }));
  }
}

function press(...options: readonly string[]): void {
  choose(...options);
  fireEvent.click(runButton());
}

/** Let the time of a playback pass. */
async function pass(milliseconds: number): Promise<void> {
  // React starts the next timer as an `act` ends, so the time passes in short steps.
  for (let passed = 0; passed < milliseconds; passed += 100) {
    await act(() => vi.advanceTimersByTimeAsync(100));
  }
}

/** Run the tests and wait for the end of the playback. */
async function run(...options: readonly string[]): Promise<void> {
  press(...options);
  await pass(2500);
}

/** A reader who asked their system for less motion, or who did not. */
function prefersReducedMotion(matches: boolean): void {
  vi.stubGlobal("matchMedia", () => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

/** What the reader sees of each test: its name, the result in a word, the reason. */
function rows(): (string | null)[] {
  // A cleared challenge lists the options that fail as well, and before the tests.
  return screen
    .getAllByRole("listitem")
    .slice(-challenge.tests.length)
    .map((row) => row.textContent);
}

const scrollIntoView = vi.fn();

beforeEach(() => {
  // Time goes on by itself as well, which the queries that wait rely on.
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout"],
    shouldAdvanceTime: true,
  });
  window.history.replaceState(null, "", "/en/themes/slow-database/#sample-slow");
  prefersReducedMotion(false);
  // jsdom computes no layout and has no such method.
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("fetch", serve);
  serve.mockImplementation(() => Promise.resolve(Response.json(recording)));
  return () => {
    vi.useRealTimers();
  };
});

describe("a challenge", () => {
  it("opens with the system as it is now, and no reason", async () => {
    await openReady();

    expect(heading()).toHaveTextContent("Searches became slow");
    expect(screen.getByText("Pick one index for each.")).toBeVisible();
    expect(rows()).toStrictEqual([
      "A member with few ordersSlow",
      "A member with many ordersSlow",
      "Part of an item codeSlow",
    ]);
    expect(screen.getByText("0 / 3 passing")).toBeVisible();
    expect(screen.queryByText(en.reasonsNext)).toBeNull();
  });

  it("fetches its recording when the lesson opens, whichever step is open", async () => {
    window.history.replaceState(null, "", "#full-scan");

    open();

    await waitFor(() => {
      expect(serve.mock.calls.map(([address]) => address)).toStrictEqual([
        RECORDING_ADDRESS,
      ]);
    });
  });

  it("runs the tests only once every decision has a pick", async () => {
    await openReady();
    expect(runButton()).toBeDisabled();

    choose("member");
    expect(runButton()).toBeDisabled();

    choose("sorted");
    expect(runButton()).toBeEnabled();
  });

  it.each([
    ["member", "sorted", "1 / 3 passing", ["Fast", "Slow", "Slow"]],
    ["member", "pieces", "2 / 3 passing", ["Fast", "Slow", "Fast"]],
    ["date", "sorted", "1 / 3 passing", ["Slow", "Fast", "Slow"]],
    ["date", "pieces", "2 / 3 passing", ["Slow", "Fast", "Fast"]],
    ["both", "sorted", "2 / 3 passing", ["Fast", "Fast", "Slow"]],
    ["both", "pieces", "3 / 3 passing", ["Fast", "Fast", "Fast"]],
  ])("shows what %s and %s were recorded with", async (history, search, count, all) => {
    await openReady();

    await run(history, search);

    expect(rows()).toStrictEqual(
      challenge.tests.map(
        ({ text }, index) => `${text[0]?.value ?? ""}${all[index] ?? ""}`,
      ),
    );
    expect(screen.getByRole("status")).toHaveTextContent(count);
  });

  it("says after the first failed run only that the reasons come next", async () => {
    await openReady();

    await run("member", "sorted");

    expect(screen.getByText(en.reasonsNext)).toBeVisible();
    expect(screen.queryByText(/It sorts/)).toBeNull();
  });

  it("puts a reason under each failed test from the second failed run on", async () => {
    await openReady();
    await run("member", "sorted");

    await run("both");

    expect(rows()).toStrictEqual([
      "A member with few ordersFast",
      "A member with many ordersFast",
      "Part of an item codeSlowIt sorts from the first character.",
    ]);
    expect(screen.queryByText(en.reasonsNext)).toBeNull();
  });

  it("keeps the last result when the reader picks something else", async () => {
    await openReady();
    await run("member", "sorted");
    const before = rows();

    choose("both", "pieces");

    expect(rows()).toStrictEqual(before);
  });

  it.each(LOCALES)("names what was run, with its version, in %s", async (locale) => {
    await openReady({ locale });

    const sentence = MESSAGES[locale].Challenge.recorded;
    expect(
      screen.getByText(sentence.replace("{product}", "PostgreSQL 16.16")),
    ).toBeVisible();
  });

  it.each(LOCALES)("says in %s that a result was re-enacted", async (locale) => {
    const reenacted: RecordingJson = {
      ...recording,
      source: { kind: "re-enacted", product: "A stand-in" },
    };
    serve.mockResolvedValue(Response.json(reenacted));

    await openReady({ locale });

    expect(screen.getByText(MESSAGES[locale].Challenge.reenacted)).toBeVisible();
    expect(screen.queryByText(/A stand-in/)).toBeNull();
  });
});

describe("a cleared challenge", () => {
  async function clear(options?: Parameters<typeof open>[0]): Promise<void> {
    await openReady(options);
    await run("member", "sorted");
    await run("both", "pieces");
  }

  it("has the explanation where the decisions were, and its tests beside it", async () => {
    await clear();

    expect(heading()).toHaveTextContent(en.cleared);
    expect(screen.getByText("Passed on run 2")).toBeVisible();
    expect(screen.getByText("Choose by the conditions.")).toBeVisible();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("button", { name: en.run })).toBeNull();
    expect(screen.getByText("3 / 3 passing", { selector: "span" })).toBeVisible();
  });

  it("gives its heading the focus, for the pressed button is gone", async () => {
    await clear();

    expect(heading()).toHaveFocus();
  });

  it("keeps the reasons of the options that fail behind a closed line", async () => {
    await clear();

    expect(screen.getByText("It sorts all of that member's orders.")).not.toBeVisible();

    fireEvent.click(
      screen.getByText(MESSAGES.en.Lesson.otherReasons, { selector: "summary" }),
    );

    for (const { options } of challenge.decisions) {
      for (const [reason] of options.flatMap(({ reasons }) => Object.values(reasons))) {
        expect(screen.getByText(reason?.value ?? "")).toBeVisible();
      }
    }
  });

  it("starts from nothing when it is solved again", async () => {
    await clear();

    fireEvent.click(screen.getByRole("button", { name: en.solveAgain }));

    expect(heading()).toHaveTextContent("Searches became slow");
    expect(heading()).toHaveFocus();
    expect(screen.queryByRole("radio", { checked: true })).toBeNull();
    expect(screen.getByText("0 / 3 passing")).toBeVisible();
    await run("date", "sorted");
    expect(screen.getByText(en.reasonsNext)).toBeVisible();
  });

  it("leads to the top after the last theme", async () => {
    await clear();

    expect(
      within(screen.getByRole("main")).getByRole("link", {
        name: MESSAGES.en.Lesson.close,
      }),
    ).toHaveAttribute("href", "/en");
  });

  it("leads on to the next theme", async () => {
    await clear({ nextTheme: "cache-invalidation" });

    expect(
      screen.getByRole("link", { name: MESSAGES.en.Lesson.nextTheme }),
    ).toHaveAttribute("href", "/en/themes/cache-invalidation");
  });

  it("is still cleared when the reader went back a step and returns", async () => {
    window.history.replaceState(null, "", "#quiz-2");
    window.history.pushState(null, "", "#sample-slow");
    await clear();

    act(() => {
      window.history.back();
    });
    await waitFor(() => {
      expect(heading()).toHaveTextContent("The question of quiz-2?");
    });
    act(() => {
      window.history.forward();
    });

    await waitFor(() => {
      expect(heading()).toHaveTextContent(en.cleared);
    });
  });
});

describe("a run of the tests", () => {
  const words = (): string[] =>
    rows().map((row) => /(Running|Fast|Slow)/.exec(row ?? "")?.[0] ?? "");

  function mood(): string | undefined {
    return document.querySelector<HTMLElement>("[data-mood]")?.dataset["mood"];
  }

  function leave(): void {
    act(() => {
      window.history.replaceState(null, "", "#quiz-2");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
  }

  function comeBack(): void {
    act(() => {
      window.history.replaceState(null, "", "#sample-slow");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
  }

  /** From here on time stands still between two calls of `pass`. */
  async function openStill(): Promise<void> {
    await openReady();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  }

  it("shows one result after another, with every name in place", async () => {
    await openStill();

    press("member", "pieces");

    expect(words()).toStrictEqual(["Running", "Running", "Running"]);
    expect(screen.getByText(en.running, { selector: "section span" })).toBeVisible();
    await pass(400);
    expect(words()).toStrictEqual(["Fast", "Running", "Running"]);
    await pass(400);
    expect(words()).toStrictEqual(["Fast", "Slow", "Running"]);
    await pass(400);
    expect(words()).toStrictEqual(["Fast", "Slow", "Fast"]);
  });

  it("takes no pick and no second press until it ends, and keeps the focus", async () => {
    await openStill();
    choose("member", "sorted");
    runButton().focus();

    press();

    const button = screen.getByRole("button", { name: en.running });
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getAllByRole("radio").every((radio) => radio.matches(":disabled")),
    ).toBe(true);
    fireEvent.click(button);
    await pass(1200);

    expect(runButton()).toHaveFocus();
    expect(screen.getByText(en.reasonsNext)).toBeVisible();
    choose("both");
    expect(screen.getByRole("radio", { name: /^both/ })).toBeChecked();
  });

  it("is read out once as it ends, the same count twice in a row as well", async () => {
    await openStill();
    const status = screen.getByRole("status");
    const heard: (string | null)[] = [];
    const observer = new MutationObserver(() => heard.push(status.textContent));
    observer.observe(status, { childList: true, characterData: true, subtree: true });

    await run("member", "sorted");
    await run("date");
    observer.disconnect();

    expect(heard).toStrictEqual(["1 / 3 passing", "", "1 / 3 passing"]);
  });

  it("opens the reasons together once every result is there", async () => {
    await openStill();
    await run("member", "sorted");

    press();
    await pass(1100);
    expect(screen.queryByText(/It sorts/)).toBeNull();
    await pass(100);

    expect(screen.getAllByText(/It sorts/)).toHaveLength(2);
  });

  it("brings the tests into view as it starts and as it ends, and not later", async () => {
    await openStill();
    expect(scrollIntoView).not.toHaveBeenCalled();

    press("member", "sorted");
    expect(scrollIntoView.mock.calls).toStrictEqual([[{ block: "nearest" }]]);

    await pass(2500);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    choose("both");
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it("turns the light as the last result lands", async () => {
    await openStill();
    press("member", "sorted");
    expect(mood()).toBe("rest");
    await pass(1200);
    expect(mood()).toBe("failed");

    await pass(400);
    press("both", "pieces");
    await pass(800);
    expect(mood()).toBe("failed");
    await pass(400);
    expect(mood()).toBe("cleared");
  });

  it("leaves the checks in view for a moment, then celebrates once", async () => {
    await openStill();
    press("both", "pieces");
    await pass(1600);
    expect(words()).toStrictEqual(["Fast", "Fast", "Fast"]);
    expect(heading()).toHaveTextContent("Searches became slow");

    await pass(100);
    expect(heading()).toHaveTextContent(en.cleared);
    expect(document.querySelector(".burst")).not.toBeNull();

    await pass(1000);
    leave();
    expect(mood()).toBe("rest");
    comeBack();
    expect(heading()).toHaveTextContent(en.cleared);
    expect(document.querySelector(".burst, .cleared-rises, .mark-lands")).toBeNull();
  });

  it.each([
    ["fails", "sorted", "Searches became slow"],
    ["passes", "pieces", en.cleared],
  ])(
    "comes to its end for a reader who leaves half way, when it %s",
    async (_, search, title) => {
      await openStill();
      press("both", search);
      await pass(500);

      leave();
      expect(screen.getByText("The question of quiz-2?")).toHaveFocus();
      await pass(2500);
      expect(screen.getByText("The question of quiz-2?")).toHaveFocus();
      comeBack();

      expect(heading()).toHaveTextContent(title);
      expect(heading()).toHaveFocus();
      expect(screen.queryByText(en.running)).toBeNull();
    },
  );

  it("shows every result at once to a reader who wants less motion", async () => {
    prefersReducedMotion(true);
    await openStill();

    press("member", "pieces");

    expect(words()).toStrictEqual(["Fast", "Slow", "Fast"]);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await pass(100);
    expect(screen.getByRole("status")).toHaveTextContent("2 / 3 passing");
    expect(runButton()).toHaveAttribute("aria-disabled", "false");
  });
});

describe("the recording of a challenge", () => {
  it("is waited for when the tests are run before it is there", async () => {
    let arrive: (answer: Response) => void = () => undefined;
    serve.mockReturnValue(
      new Promise((resolve) => {
        arrive = resolve;
      }),
    );
    open();
    expect(rows()).toStrictEqual(challenge.tests.map(({ text }) => text[0]?.value));

    press("both", "sorted");

    expect(screen.getByText(en.loading, { selector: "p:not(.sr-only)" })).toBeVisible();
    // The run takes what is picked when the recording arrives, so that is held still.
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeDisabled();
    }
    arrive(Response.json(recording));
    await pass(2500);
    expect(screen.getByText(en.reasonsNext)).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("2 / 3 passing");
  });

  it.each([
    ["the connection drops", () => Promise.reject(new TypeError("offline"))],
    [
      "the file is not there",
      () => Promise.resolve(new Response("{}", { status: 404 })),
    ],
    ["it is no JSON", () => Promise.resolve(new Response("<html>"))],
    [
      "it has another shape",
      () => Promise.resolve(Response.json({ itemId: "sample-slow" })),
    ],
    [
      "it is that of another challenge",
      () => Promise.resolve(Response.json({ ...recording, itemId: "another" })),
    ],
  ])("can be fetched again after %s, with the picks kept", async (_, answer) => {
    serve.mockImplementationOnce(answer);
    open();
    await screen.findByText(en.loadFailed, { selector: "p:not(.sr-only)" });
    choose("both", "sorted");

    const list = screen.getByRole("list");
    fireEvent.click(screen.getByRole("button", { name: en.retry }));

    await screen.findByText(/PostgreSQL/);
    expect(list).toBeVisible();
    expect(screen.queryByText(en.loadFailed)).toBeNull();
    expect(screen.getAllByRole("radio", { checked: true })).toHaveLength(2);
    await run();
    expect(screen.getByRole("status")).toHaveTextContent("2 / 3 passing");
  });

  it("is fetched again by running the tests, which then run", async () => {
    serve.mockRejectedValueOnce(new TypeError("offline"));
    open();
    await screen.findByRole("button", { name: en.retry });

    await run("member", "sorted");

    expect(await screen.findByText(en.reasonsNext)).toBeVisible();
  });

  it("leaves the focus on the tests when its button to try again goes away", async () => {
    serve.mockRejectedValueOnce(new TypeError("offline"));
    open();

    fireEvent.click(await screen.findByRole("button", { name: en.retry }));

    expect(screen.getByRole("heading", { name: en.tests })).toHaveFocus();
    await screen.findByText(/PostgreSQL/);
  });

  it("can be fetched again when a run waits for a connection that hangs", async () => {
    const signals: (AbortSignal | null | undefined)[] = [];
    serve.mockImplementationOnce((_, init) => {
      signals.push(init?.signal);
      return new Promise(() => undefined);
    });
    open();
    press("member", "sorted");
    expect(screen.queryByRole("button", { name: en.retry })).toBeNull();

    await pass(10_000);

    expect(screen.getByRole("radio", { name: /^both/ })).toBeEnabled();
    expect(signals.map((signal) => signal?.aborted)).toStrictEqual([true]);
    fireEvent.click(screen.getByRole("button", { name: en.retry }));
    await pass(2500);
    expect(screen.getByText(en.reasonsNext)).toBeVisible();
  });

  it("is given up when the reader leaves the lesson", () => {
    const signals: (AbortSignal | null | undefined)[] = [];
    vi.stubGlobal("fetch", (_: string, init?: RequestInit) => {
      signals.push(init?.signal);
      return new Promise(() => undefined);
    });
    const { unmount } = render(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <Lesson lesson={sampleLesson({ kind: "challenge", challenge })} />
      </NextIntlClientProvider>,
    );

    unmount();

    expect(signals.map((signal) => signal?.aborted)).toStrictEqual([true]);
  });
});
