import process from "node:process";
import { parseArgs } from "node:util";

import { createJsonFiles } from "./gateways/json-files.ts";
import { createLessonFolders } from "./gateways/lesson-folders.ts";
import { buildContent } from "./use-cases/build-content.ts";

// `pnpm content:build`. Reads every lesson, checks it, and writes the JSON the site
// publishes. Ends with 1 and writes nothing when a rule is broken.

const USAGE =
  "Expected: --lessons <folder> --out <folder> [--include-unfinished]\n" +
  "Next: run it as `pnpm content:build`, which names both folders.\n";

interface Options {
  readonly lessons: string;
  readonly out: string;
  readonly includeUnfinished: boolean;
}

function readOptions(args: readonly string[]): Options | string {
  try {
    const { values } = parseArgs({
      args: [...args],
      options: {
        lessons: { type: "string" },
        out: { type: "string" },
        "include-unfinished": { type: "boolean", default: false },
      },
    });
    const { lessons, out } = values;
    return lessons === undefined || out === undefined
      ? "a folder is not named"
      : { lessons, out, includeUnfinished: values["include-unfinished"] };
  } catch (error) {
    return error instanceof Error ? error.message : "unreadable arguments";
  }
}

/** Run the command, and return what it says and the code it ends with. */
export function main(args: readonly string[]): { code: number; message: string } {
  const options = readOptions(args);
  if (typeof options === "string") {
    return { code: 1, message: `ERR_CONTENT_USAGE: ${options}.\n${USAGE}` };
  }

  const result = buildContent(
    createLessonFolders(options.lessons),
    createJsonFiles(options.out),
    { includeUnfinished: options.includeUnfinished },
  );
  if (result.ok) {
    const { length } = result.content.lessons;
    return { code: 0, message: `Content built: ${String(length)} ready lesson(s).\n` };
  }

  const { length } = result.broken;
  return {
    code: 1,
    message: [
      `ERR_CONTENT_RULES: ${String(length)} broken rule(s), so nothing was published.`,
      ...result.broken.map(
        ({ lesson, at, found, rule }) => `${lesson}: ${at}: ${found} [${rule}]`,
      ),
      "Next: mend the files under lessons/. The `authoring-lessons` skill has the rules.",
      "",
    ].join("\n"),
  };
}

if (import.meta.main) {
  const { code, message } = main(process.argv.slice(2));
  (code === 0 ? process.stdout : process.stderr).write(message);
  process.exitCode = code;
}
