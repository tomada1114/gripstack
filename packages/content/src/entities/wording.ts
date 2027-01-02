import {
  alsoCheck,
  type Branded,
  type Checked,
  checked,
  checkedList,
  type Violation,
} from "./checked.ts";

/** The languages every lesson is shown in. */
export const DISPLAY_LANGUAGES = ["ja", "en"] as const;
export type DisplayLanguage = (typeof DISPLAY_LANGUAGES)[number];

/** A text as written, with nothing known about it yet. */
export type WordingDraft = Readonly<Partial<Record<DisplayLanguage, string>>>;

/** One text in every display language, within its ceiling. Code is between backticks. */
export type Wording = Branded<Readonly<Record<DisplayLanguage, string>>, "Wording">;

/**
 * The ceiling of each kind of text, in the unit of the language: characters in
 * Japanese, words in English. `null` leaves the length to the place that shows it.
 */
const CEILINGS = {
  slide: { ja: 80, en: 40 },
  heading: { ja: 24, en: 12 },
  situation: { ja: 80, en: 40 },
  "practice-situation": { ja: 160, en: 80 },
  question: { ja: 20, en: 9 },
  /** An option, a test, or the name of a decision. */
  label: { ja: 30, en: 14 },
  reason: { ja: 70, en: 35 },
  explanation: { ja: 260, en: 110 },
  figure: null,
  title: null,
} as const satisfies Record<string, Readonly<Record<DisplayLanguage, number>> | null>;
export type TextKind = keyof typeof CEILINGS;

const UNITS = { ja: "characters", en: "words" } as const;

/** Verdicts, advertising, hurry, and the em dash, as the UX rules list them. */
const BANNED = [
  ...["不正解", "間違い", "wrong", "incorrect"],
  ...["革新的", "シームレス", "圧倒的", "次世代"],
  ...["revolutionary", "seamless", "supercharge"],
  ...["ストリーク", "ランキング", "streak", "leaderboard", "\u2014"],
];

/** Counts an emoji of several code points as the one character a reader sees. */
const CHARACTERS = new Intl.Segmenter("ja", { granularity: "grapheme" });

function lengthOf(text: string, language: DisplayLanguage): number {
  const shown = text.replaceAll("`", "");
  return language === "ja"
    ? Array.from(CHARACTERS.segment(shown)).length
    : shown.split(/\s+/).filter((word) => word !== "").length;
}

function tooLong(
  texts: readonly string[],
  language: DisplayLanguage,
  kind: TextKind,
  at: string,
): readonly Violation[] {
  const ceiling = CEILINGS[kind]?.[language];
  const length = texts.reduce((sum, text) => sum + lengthOf(text, language), 0);
  return ceiling === undefined || length <= ceiling
    ? []
    : [
        {
          rule: "text-too-long",
          at: `${at} (${language})`,
          found: `${String(length)} ${UNITS[language]}, more than ${String(ceiling)}`,
        },
      ];
}

function missingOrBanned(draft: WordingDraft, at: string): readonly Violation[] {
  return DISPLAY_LANGUAGES.flatMap((language): readonly Violation[] => {
    const text = draft[language]?.trim() ?? "";
    const where = `${at} (${language})`;
    if (text === "") {
      return [{ rule: "text-missing", at: where, found: "no text" }];
    }
    const lower = text.toLowerCase();
    return BANNED.filter((word) => lower.includes(word)).map((found) => ({
      rule: "text-banned-word",
      at: where,
      found,
    }));
  });
}

/** Check one text in every display language. */
export function createWording(
  draft: WordingDraft,
  kind: TextKind,
  at: string,
): Checked<Wording> {
  return checked(draft as Wording, [
    ...missingOrBanned(draft, at),
    ...DISPLAY_LANGUAGES.flatMap((language) =>
      tooLong([draft[language] ?? ""], language, kind, at),
    ),
  ]);
}

/** Check a text of several paragraphs, which share one ceiling. */
export function createParagraphs(
  drafts: readonly WordingDraft[],
  kind: TextKind,
  at: string,
): Checked<readonly Wording[]> {
  const paragraphs = checkedList(
    // An empty list still owes the text itself.
    (drafts.length === 0 ? [{}] : drafts).map((draft) =>
      checked(draft as Wording, missingOrBanned(draft, at)),
    ),
  );
  return alsoCheck(
    paragraphs,
    DISPLAY_LANGUAGES.flatMap((language) =>
      tooLong(
        drafts.map((draft) => draft[language] ?? ""),
        language,
        kind,
        at,
      ),
    ),
  );
}
