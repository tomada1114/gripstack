import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The application's directory, whose `out/` is what gets served. */
const webRoot = fileURLToPath(new URL("..", import.meta.url));

/** The repository, which holds the lessons and the packages the site is built from. */
const repositoryRoot = path.join(webRoot, "../..");

/** The exported site. */
export const exportDirectory = path.join(webRoot, "out");

/**
 * Everything `pnpm build` reads that changes what the exported site says.
 *
 * @remarks
 * Compared against the timestamp of `out/index.html`, which is why this list is
 * paths rather than a glob: it is walked, not matched. `pnpm build` writes
 * nothing under any of them, so a source newer than the export means the export
 * is not of that source.
 */
const BUILD_INPUTS = [
  "apps/web/src",
  "apps/web/messages",
  "apps/web/next.config.ts",
  "apps/web/postcss.config.mjs",
  "lessons",
  "packages/content/src",
  "packages/contract/src",
  "packages/player/src",
];

/** The most recent modification time anywhere under a path relative to the repository. */
function newestMtimeMs(target: string): number {
  const absolute = path.join(repositoryRoot, target);
  const root = statSync(absolute);
  if (!root.isDirectory()) {
    return root.mtimeMs;
  }
  // Directories count too: adding or removing a file changes only the
  // directory's own timestamp, and a build missing a whole new page is exactly
  // the staleness this guard is for.
  let newest = root.mtimeMs;
  for (const entry of readdirSync(absolute, {
    recursive: true,
    withFileTypes: true,
  })) {
    const { mtimeMs } = statSync(path.join(entry.parentPath, entry.name));
    if (mtimeMs > newest) {
      newest = mtimeMs;
    }
  }
  return newest;
}

/**
 * Fail unless `out/` holds an export of the source that is on disk right now.
 *
 * @remarks
 * A suite that serves the export runs after `pnpm build`, never instead of it, so that
 * whoever runs several of them builds once. Both halves are checked because the missing export and
 * the stale one fail differently: an `out/` from an earlier commit answers every
 * assertion below happily, about code that is no longer here. The file compared
 * is the export's own rather than `.next/BUILD_ID`, which a build that fails
 * while exporting has already written.
 */
export function assertFreshExport(): void {
  const entry = path.join(exportDirectory, "index.html");
  if (!existsSync(entry)) {
    throw new Error(
      "This suite serves the output of `pnpm build`, and `apps/web/out/index.html` is missing. Run `pnpm build` first.",
    );
  }

  const exportedAtMs = statSync(entry).mtimeMs;
  const changed = BUILD_INPUTS.filter((input) => newestMtimeMs(input) > exportedAtMs);
  if (changed.length > 0) {
    throw new Error(
      `This suite serves the output of \`pnpm build\`, and ${changed.join(", ")} changed after that export was written. Run \`pnpm build\` again: an export of code that is no longer here would pass these assertions without asserting anything about the change.`,
    );
  }
}
