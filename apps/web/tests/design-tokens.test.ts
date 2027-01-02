import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { cn } from "@/components/lib/utils";

// The design document holds the decided values and `globals.css` holds the ones
// the site is drawn with. Nothing else compares them, and a screen in a colour
// nobody chose passes every other gate.

const repoFile = (path: string): string =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

const document = repoFile("docs/design.md");
const stylesheet = repoFile("apps/web/src/app/globals.css").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

const HEX = /^#[0-9a-f]{6}$/;

/** The cells of every row of the table under `heading`, without its header. */
function tableUnder(heading: string): string[][] {
  const section = document.split(`${heading}\n`)[1]?.split(/^#/m)[0] ?? "";
  return section
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2)
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
}

/** The custom properties of a `:root` block, by name without the dashes. */
function properties(block: string | undefined): Map<string, string> {
  return new Map(
    [...(block ?? "").matchAll(/--([\w-]+):\s*([^;]+);/g)].map((match) => [
      match[1] ?? "",
      match[2] ?? "",
    ]),
  );
}

const light = properties(/^:root \{([^}]*)\}/m.exec(stylesheet)?.[1]);
const dark = properties(
  /@media \(prefers-color-scheme: dark\) \{\s*:root \{([^}]*)\}/.exec(stylesheet)?.[1],
);

const colours = tableUnder("## Colour").map(
  ([name = "", lightHex = "", darkHex = ""]) => {
    const token = /^`([\w-]+)`/.exec(name)?.[1] ?? "";
    return { token, light: lightHex.slice(1, -1), dark: darkHex.slice(1, -1) };
  },
);

function luminance(hex: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The WCAG 2.x contrast ratio of two `#rrggbb` colours. */
function contrast(one: string, other: string): number {
  const [lighter = 0, darker = 0] = [luminance(one), luminance(other)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/** The value the stylesheet gives a token that the contrast table names. */
function drawn(token: string, scheme: ReadonlyMap<string, string>): string {
  const value = scheme.get(token);
  if (value === undefined || !HEX.test(value)) {
    throw new Error(`${token} has no #rrggbb value in globals.css`);
  }
  return value;
}

describe("the colours of globals.css", () => {
  it("reads a table of colours to compare with", () => {
    expect(colours.length).toBeGreaterThan(20);
    expect(colours.every((row) => HEX.test(row.light) && HEX.test(row.dark))).toBe(
      true,
    );
  });

  it.each(colours)("draws $token in the decided values", (row) => {
    expect(light.get(row.token)).toBe(row.light);
    expect(dark.get(row.token)).toBe(row.dark);
  });

  it.each(colours)("has a utility for $token", ({ token }) => {
    expect(stylesheet).toContain(`--color-${token}: var(--${token});`);
  });
});

const pairs = tableUnder("### Measured contrast").map(
  ([pair = "", needs = "", inLight = "", inDark = ""]) => {
    const [text = "", ground = ""] = [...pair.matchAll(/`([\w-]+)`/g)].map(
      (match) => match[1] ?? "",
    );
    return { text, ground, needs: Number(needs), inLight, inDark };
  },
);

describe("the contrast of globals.css", () => {
  it("self-checks the formula against black on white", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });

  it("reads a table of pairs to measure", () => {
    expect(pairs.length).toBeGreaterThan(20);
    expect(pairs.every(({ needs }) => needs >= 3)).toBe(true);
  });

  it.each(pairs)(
    "keeps $text on $ground at the written ratios, $needs or more",
    ({ text, ground, needs, inLight, inDark }) => {
      const ratios = [light, dark].map((scheme) =>
        contrast(drawn(text, scheme), drawn(ground, scheme)),
      );

      expect(ratios.map((ratio) => ratio.toFixed(2))).toEqual([inLight, inDark]);
      expect(Math.min(...ratios)).toBeGreaterThanOrEqual(needs);
    },
  );
});

describe("the lights of globals.css", () => {
  const lights = tableUnder("### The lights behind").map((cells) =>
    cells.map((cell) => /^`(.*?)`/.exec(cell)?.[1] ?? ""),
  );

  it("reads a table of lights to compare with", () => {
    expect(lights).toHaveLength(6);
  });

  it.each(lights)("draws %s in the decided values", (token, inLight, inDark) => {
    expect(light.get(token)).toBe(inLight);
    expect(dark.get(token)).toBe(inDark);
  });
});

// `twMerge` files a token it was not told about with the colors, and the element then
// loses its size without a word.
describe("cn with the roles of globals.css", () => {
  it("keeps every size of the design beside a color, and lets a later size win", () => {
    const sizes = [...stylesheet.matchAll(/--text-([a-z]+):/g)].map(
      (match) => `text-${match[1] ?? ""}`,
    );

    expect(sizes.length).toBeGreaterThan(5);
    for (const size of sizes) {
      expect(cn(size, "text-muted-foreground")).toBe(`${size} text-muted-foreground`);
      expect(cn("text-sm", size)).toBe(size);
    }
  });

  it("lets a later radius or shadow of the design win", () => {
    const roles = [...stylesheet.matchAll(/--radius-([a-z]{3,}):/g)].map(
      (match) => `rounded-${match[1] ?? ""}`,
    );

    expect(roles.length).toBeGreaterThan(3);
    for (const role of roles) {
      expect(cn("rounded-md", role)).toBe(role);
    }
    expect(cn("shadow-xs", "shadow-raised")).toBe("shadow-raised");
  });
});

// A declaration that reads a name nobody defines is dropped whole, without a warning:
// a focus ring written that way is never drawn.
describe("the variables of globals.css", () => {
  it("defines every one it reads without a fallback", () => {
    const defined = new Set(
      [...stylesheet.matchAll(/(--[\w-]+)\s*:/g)].map((match) => match[1]),
    );
    const read = [...stylesheet.matchAll(/var\((--[\w-]+)\)/g)].map(
      (match) => match[1],
    );

    expect(read.length).toBeGreaterThan(0);
    expect(read.filter((name) => !defined.has(name))).toEqual([]);
  });
});

describe("the colour scheme", () => {
  it("follows the operating system, with nothing a switch could set", () => {
    expect(light.get("background")).not.toBe(dark.get("background"));
    expect(stylesheet).not.toMatch(/data-theme|\.dark\b/);
  });
});

describe("reduced motion", () => {
  it("takes the wait before an animation away too, or a sweep still runs", () => {
    const reduced = stylesheet.split("prefers-reduced-motion: reduce")[1];

    expect(reduced).toMatch(/animation-delay: 0s !important/);
  });
});
