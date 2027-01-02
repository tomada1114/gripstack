import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { contentPaths } from "@gripstack/contract";

import { DISPLAY_LANGUAGES } from "../entities/wording.ts";
import {
  presentLesson,
  presentRecording,
  presentThemeList,
} from "../presenters/content-json.ts";
import type { Content, ContentSink } from "../use-cases/build-content.ts";

/** Every file to publish, by its address on the site. */
function filesOf({ curriculum, lessons }: Content): ReadonlyMap<string, object> {
  const files = new Map<string, object>();
  for (const language of DISPLAY_LANGUAGES) {
    files.set(
      contentPaths.themeList(language),
      presentThemeList(curriculum, lessons, language),
    );
  }
  for (const change of curriculum.changes) {
    for (const theme of change.themes) {
      const lesson = lessons.find(({ slug }) => slug === theme.slug);
      if (lesson === undefined) {
        continue;
      }
      for (const language of DISPLAY_LANGUAGES) {
        files.set(
          contentPaths.lesson(language, lesson.slug),
          presentLesson(lesson, { change, theme }, language),
        );
      }
      if (lesson.finish.kind === "challenge") {
        const { challenge } = lesson.finish;
        files.set(contentPaths.recording(challenge.id), presentRecording(challenge));
      }
    }
  }
  return files;
}

/**
 * Publish as static files under a folder that the site serves from its root.
 *
 * @remarks
 * The folder of this version is emptied first, so that a lesson which is gone from the
 * source is gone from the site. Nothing else in `root` is touched.
 */
export function createJsonFiles(root: string): ContentSink {
  return {
    publish: (content) => {
      rmSync(path.join(root, contentPaths.root), { recursive: true, force: true });
      for (const [address, value] of filesOf(content)) {
        const file = path.join(root, address);
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, `${JSON.stringify(value)}\n`);
      }
    },
  };
}
