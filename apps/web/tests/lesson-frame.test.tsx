import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import { Backdrop } from "@/components/backdrop";
import { CaseSwitch } from "@/components/figure-panel";
import { LessonHeader } from "@/components/lesson-header";

import { words } from "./lesson-texts";

function header(step: number, cleared = false): void {
  render(
    <NextIntlClientProvider locale="ja">
      <LessonHeader
        closeLabel="トップへ戻る"
        progressLabel="進み具合"
        parts={[5, 3, 1]}
        step={step}
        cleared={cleared}
      />
    </NextIntlClientProvider>,
  );
}

describe("LessonHeader", () => {
  it("leaves for the top page of the reader's language", () => {
    header(1);

    expect(screen.getByRole("link", { name: "トップへ戻る" })).toHaveAttribute(
      "href",
      "/ja",
    );
  });

  it.each([1, 6, 9])("reads step %i out of all the parts together", (step) => {
    header(step);

    const bar = screen.getByRole("progressbar", { name: "進み具合" });
    expect(bar).toHaveAttribute("aria-valuenow", String(step));
    expect(bar).toHaveAttribute("aria-valuetext", `${String(step)} / 9`);
  });

  it("draws one segment per step, grouped by part", () => {
    header(6);

    const groups = [...screen.getByRole("progressbar").children];
    expect(groups.map((group) => group.childElementCount)).toStrictEqual([5, 3, 1]);
  });
});

describe("CaseSwitch", () => {
  const cases = [
    { id: "room", label: words("会議室 A") },
    { id: "date", label: words("4/9 だけ") },
  ] as const;

  it("tells which case is shown, and asks for another", () => {
    const onShow = vi.fn();
    render(<CaseSwitch label="検索" cases={cases} shown="room" onShow={onShow} />);

    expect(screen.getByRole("group", { name: "検索" })).toBeInTheDocument();
    expect(screen.getByRole("button", { pressed: true })).toHaveTextContent("会議室 A");

    fireEvent.click(screen.getByRole("button", { name: "4/9 だけ" }));
    expect(onShow).toHaveBeenCalledExactlyOnceWith("date");
  });
});

describe("Backdrop", () => {
  it.each(["rest", "failed", "cleared"] as const)("lights only %s", (mood) => {
    const { container } = render(<Backdrop mood={mood} />);

    const lit = [...container.querySelectorAll(".opacity-100 > i")];
    expect(lit).toHaveLength(2);
    for (const light of lit) {
      expect(light.className).toContain(`from-glow-${mood}`);
    }
  });

  it("is decoration: nothing in it is read out or focused", () => {
    const { container } = render(<Backdrop mood="failed" />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("a, button, [tabindex]")).toHaveLength(0);
  });
});
