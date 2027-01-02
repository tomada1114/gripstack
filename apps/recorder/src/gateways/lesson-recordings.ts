import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { readChallenge } from "@gripstack/content";

import { isSameRecording, recordingText } from "../presenters/recording-text.ts";
import { type RecordedLessons } from "../use-cases/record-lesson.ts";

/** @param root - The folder that holds one folder per theme. */
export function createLessonRecordings(root: string): RecordedLessons {
  const fileOf = (theme: string): string => path.join(root, theme, "record.json");
  return {
    themes: () =>
      (existsSync(root) ? readdirSync(root) : [])
        .filter((theme) => existsSync(fileOf(theme)))
        .sort(),
    challenge: (theme) => readChallenge(path.join(root, theme)),
    matches: (theme, measured) =>
      existsSync(fileOf(theme)) &&
      isSameRecording(readFileSync(fileOf(theme), "utf8"), measured),
    save: (theme, recording) => {
      writeFileSync(fileOf(theme), recordingText(recording));
    },
  };
}
