import { readdirSync } from "node:fs";

import type { TextJson } from "@gripstack/contract";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { figureOf } from "@/components/figures";
import { createFigure, FigureTextsError } from "@/components/figures/figure";
import { LOCALES } from "@/i18n/locales";

import { figureTexts, LESSONS, words } from "./lesson-texts";

const themes = readdirSync(LESSONS, {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name);

const slides = themes.flatMap((theme) =>
  LOCALES.flatMap((language) =>
    figureTexts(theme, language).map((slide) => ({ theme, language, ...slide })),
  ),
);

/** Draw a figure of `slow-database` with the English texts of its slide. */
function draw(slide: string): void {
  const found = figureTexts("slow-database", "en").find((each) => each.slide === slide);
  const Figure = figureOf("slow-database", slide);
  render(<Figure texts={found?.texts ?? {}} />);
}

function press(name: string | RegExp): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

/** What the figure points at, in reading order. */
function lit(): (string | null)[] {
  return [...document.querySelectorAll("mark")].map((mark) => mark.textContent);
}

describe("the figure of a slide", () => {
  it("reads slides to check", () => {
    expect(slides.length).toBeGreaterThanOrEqual(10);
  });

  it.each(slides)(
    "draws $theme/$slide from its texts in $language, and nothing is left over",
    ({ theme, slide, texts }) => {
      const Figure = figureOf(theme, slide);
      const { container } = render(<Figure texts={texts} />);

      expect(container).not.toBeEmptyDOMElement();
    },
  );

  it.each([
    ["slow-database", "no-such-slide"],
    ["no-such-theme", "btree"],
  ])("is refused for %s/%s, which has none", (theme, slide) => {
    expect(() => figureOf(theme, slide)).toThrow(
      expect.objectContaining({ code: "ERR_FIGURE_MISSING" }),
    );
  });

  it.each<[string, Record<string, TextJson>]>([
    ["lacks", {}],
    ["has one too many of", { label: words("Rows"), other: words("Rows") }],
  ])("refuses a slide that %s its texts", (_label, texts) => {
    const Figure = createFigure(["label"], () => <p />);

    expect(() => Figure({ texts })).toThrow(FigureTextsError);
  });
});

describe("the figures of slow-database", () => {
  it("full-scan reads as many rows as the chosen table has", () => {
    draw("full-scan");
    const cells = (): number => document.querySelectorAll(".row-read").length;

    expect(cells()).toBe(100);
    press(/^10 rows/);
    expect(screen.getByRole("button", { pressed: true })).toHaveTextContent("10 rows");
    expect(cells()).toBe(10);
  });

  it("full-scan names both of the numbers a table has", () => {
    draw("full-scan");

    for (const rows of ["10", "50", "100"]) {
      const name = new RegExp(String.raw`^${rows} rows\s*Rows read\s*${rows}$`);
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("btree follows one branch and one leaf to one row", () => {
    draw("btree");

    expect(lit()).toStrictEqual(["30–69", "42", "42"]);
    press("id = 87");
    expect(lit()).toStrictEqual(["> 69", "87", "87"]);
  });

  it("btree keeps the index sorted and the same rows in the table", () => {
    draw("btree");
    const ids = screen
      .getAllByText(/^\d\d$/)
      .map(({ textContent }) => Number(textContent));
    const [index, table] = [ids.slice(0, 9), ids.slice(9)];

    expect(index).toStrictEqual([8, 14, 23, 31, 42, 58, 73, 87, 95]);
    expect(table).not.toStrictEqual(index);
    expect(table.toSorted((a, b) => a - b)).toStrictEqual(index);
  });

  it.each([
    ["Room A", 3],
    ["A, Apr 9", 1],
    ["Only Apr 9", 0],
  ])("column-order reads, for %s, %i entries in one place", (name, count) => {
    draw("column-order");

    press(name);

    const rows = screen.getAllByRole("row").slice(1);
    const read = rows.map((row) => row.className.includes("bg-person-a-soft"));
    expect(read.filter(Boolean)).toHaveLength(count);
    expect(read.lastIndexOf(true) - read.indexOf(true)).toBe(Math.max(count - 1, 0));
  });

  it("column-order says in words how each search reads", () => {
    draw("column-order");
    const results = ["Room A", "A, Apr 9", "Only Apr 9"].map((name) => {
      press(name);
      return screen.getByRole("status").textContent;
    });

    expect(new Set(results).size).toBe(3);
  });

  it("trigram points at the piece in every name that has it", () => {
    draw("trigram");

    expect(lit()).toStrictEqual(["aru", "aru"]);
    press("'%uki%'");
    expect(lit()).toStrictEqual(["uki"]);
  });

  it("trigram cuts each name into its pieces of three characters", () => {
    draw("trigram");

    for (const item of screen.getAllByRole("listitem")) {
      const [name = "", ...pieces] = [
        ...item.querySelectorAll("code, mark, span > span"),
      ].map(({ textContent }) => textContent);
      expect(pieces.map((piece, index) => name.slice(index, index + 3))).toStrictEqual(
        pieces,
      );
      expect(pieces).toHaveLength(name.length - 2);
    }
  });

  it.each([
    ["None", "1 place"],
    ["Two", "3 places"],
    ["Every column", "7 places"],
  ])("write-cost counts, with indexes: %s, %s", (name, count) => {
    draw("write-cost");

    press(name);

    expect(within(screen.getByRole("status")).getByText(count)).toBeInTheDocument();
  });
});
