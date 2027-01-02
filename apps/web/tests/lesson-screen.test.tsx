import type { LessonJson } from "@gripstack/contract";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LectureText } from "@/components/lesson/lecture-text";
import { Lesson } from "@/components/lesson/lesson";
import { OtherThemes } from "@/components/lesson/other-themes";
import { useLesson } from "@/components/lesson/use-lesson";
import { LOCALES, type Locale } from "@/i18n/locales";
import { MESSAGES } from "@/i18n/messages";

import { sampleLesson } from "./sample-lesson";

const en = MESSAGES.en.Lesson;

function open(lesson: LessonJson = sampleLesson(), locale: Locale = "en"): void {
  render(
    <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
      <Lesson lesson={lesson} />
    </NextIntlClientProvider>,
  );
}

/** The one heading the reader has in front of them. Fails on a second one. */
function heading(): HTMLElement {
  return screen.getByRole("heading", { level: 1 });
}

function goOn(): void {
  fireEvent.click(screen.getByRole("button", { name: en.next }));
}

const scrollTo = vi.fn();

beforeEach(() => {
  window.history.replaceState(null, "", "/en/themes/slow-database/");
  vi.stubGlobal("scrollTo", scrollTo);
});

describe("a lesson", () => {
  it("opens on the first slide and leaves the focus alone", () => {
    open();

    expect(heading()).toHaveTextContent("The heading of full-scan");
    expect(heading()).not.toHaveFocus();
    expect(window.location.hash).toBe("");
  });

  it("holds every slide from the start and shows one", () => {
    open();

    expect(screen.getByText("The heading of btree")).not.toBeVisible();
    expect(screen.getByText("The heading of full-scan")).toBeVisible();
  });

  it("goes on to the next slide: its heading has the focus, at the top", () => {
    open();

    goOn();

    expect(heading()).toHaveTextContent("The heading of btree");
    expect(heading()).toHaveFocus();
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0 });
    expect(window.location.hash).toBe("#btree");
  });

  it("goes back with the browser's back button", async () => {
    open();
    goOn();

    act(() => {
      window.history.back();
    });

    await waitFor(() => {
      expect(heading()).toHaveTextContent("The heading of full-scan");
    });
    expect(heading()).toHaveFocus();
  });

  it("opens at the step its address names", () => {
    window.history.replaceState(null, "", "#btree");

    open();

    expect(heading()).toHaveTextContent("The heading of btree");
  });

  it("stays on a question nobody has answered, and adds nothing to the history", () => {
    window.history.replaceState(null, "", "#quiz-1");
    const { result } = renderHook(() => useLesson(sampleLesson()));
    const before = window.history.length;

    act(() => {
      result.current.goOn();
    });

    expect(window.location.hash).toBe("#quiz-1");
    expect(window.history.length).toBe(before);
    expect(result.current.moves).toBe(0);
  });

  it("gives the browser its scrolling back when the reader leaves", () => {
    window.history.scrollRestoration = "auto";
    const { unmount } = render(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <Lesson lesson={sampleLesson()} />
      </NextIntlClientProvider>,
    );
    expect(window.history.scrollRestoration).toBe("manual");

    unmount();

    expect(window.history.scrollRestoration).toBe("auto");
  });

  it.each(LOCALES)("names its progress bar and its way out in %s", (locale) => {
    open(sampleLesson(), locale);
    const { progress, close } = MESSAGES[locale].Lesson;

    const bar = screen.getByRole("progressbar", { name: progress });
    expect(bar).toHaveAttribute("aria-valuetext", "1 / 6");
    expect(screen.getByRole("link", { name: close })).toHaveAttribute(
      "href",
      `/${locale}`,
    );
  });

  it("moves its progress bar with the steps", () => {
    open();

    goOn();

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
  });
});

describe("what stands below a lesson", () => {
  it("is the whole lecture as text", () => {
    const { lecture } = sampleLesson();
    render(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <LectureText slides={lecture} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole("region", { name: en.lectureText })).toHaveTextContent(
      "The heading of full-scanThe text of full-scan.The heading of btreeThe text of btree.",
    );
  });

  it("is a link to a theme that is ready, and a line for one that is not", () => {
    render(
      <NextIntlClientProvider locale="en" messages={MESSAGES.en}>
        <OtherThemes
          change="growth"
          themes={[
            { status: "ready", slug: "ready-theme", title: "A ready theme" },
            { status: "preparing", title: "A later theme" },
          ]}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole("region", { name: /Growth/ })).toBeVisible();
    expect(screen.getByRole("link")).toHaveAccessibleName("A ready theme");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/en/themes/ready-theme");
    expect(screen.getByText("In preparation: A later theme")).toBeVisible();
  });
});
