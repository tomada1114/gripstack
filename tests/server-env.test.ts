import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";
import * as z from "zod";

import { readServerEnv, SERVER_ENV_NAMES } from "../src/server/env";

// `.env.example` is the one `.env*` file this repository tracks
// (`.gitignore`), and it is the only documentation of what the application
// needs configured. Nothing stops the two from drifting except this file: a
// variable added to src/server/env.ts and forgotten here would leave the next
// person to discover it from a stack trace.
//
// The scanner is deliberately not a dotenv parser. Adding a dependency to read
// six lines would cost more than it saves, and the shape asserted below --
// comments, blanks, and `NAME=value` -- is the whole grammar this file is
// allowed to use.

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const envExamplePath = path.join(repoRoot, ".env.example");

/** One `NAME=value` assignment, or a line that is neither that nor a comment. */
interface ScannedEnvExample {
  /** Every assigned name, in the order the file lists them. */
  readonly names: string[];
  /** Every assigned value, keyed by name. */
  readonly values: Map<string, string>;
  /** `line N: <text>` for every line that is not blank, a comment, or an assignment. */
  readonly malformed: string[];
}

/** Reads `.env.example` into the three things the assertions below need. */
function scanEnvExample(): ScannedEnvExample {
  const names: string[] = [];
  const values = new Map<string, string>();
  const malformed: string[] = [];

  const lines = readFileSync(envExamplePath, "utf8").split("\n");
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) {
      continue;
    }
    const assignment = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line);
    if (assignment === null) {
      malformed.push(`line ${String(index + 1)}: ${line}`);
      continue;
    }
    names.push(assignment[1] ?? "");
    values.set(assignment[1] ?? "", assignment[2] ?? "");
  }

  return { names, values, malformed };
}

describe(".env.example", () => {
  it("uses only comments, blank lines and NAME=value assignments", () => {
    expect(scanEnvExample().malformed).toStrictEqual([]);
  });

  it("lists exactly the variables src/server/env.ts declares", () => {
    const listed = [...scanEnvExample().names].sort();

    expect(listed).toStrictEqual([...SERVER_ENV_NAMES].sort());
  });

  it("names each variable at most once", () => {
    const { names } = scanEnvExample();

    expect(names).toHaveLength(new Set(names).size);
  });

  it("ships no value, so a real credential can never be committed with it", () => {
    const withValues = [...scanEnvExample().values.entries()]
      .filter(([, value]) => value !== "")
      .map(([name]) => name);

    expect(withValues).toStrictEqual([]);
  });
});

/**
 * Stubs every variable `src/server/env.ts` declares, plus `NEXT_PHASE`.
 *
 * @remarks
 * Each name not given is stubbed to `undefined` rather than left alone, so a
 * developer's shell that exports `API_ACCESS_KEY` for another reason cannot
 * decide what a case below observes.
 */
function stubEnvironment(env: Readonly<Record<string, string | undefined>>): void {
  for (const name of [...SERVER_ENV_NAMES, "NEXT_PHASE"]) {
    vi.stubEnv(name, env[name]);
  }
}

describe("readServerEnv", () => {
  it("returns the value of a variable that is set", () => {
    stubEnvironment({ API_ACCESS_KEY: "an-example-access-key" });

    expect(readServerEnv({ billsAProvider: false })).toStrictEqual({
      API_ACCESS_KEY: "an-example-access-key",
    });
  });

  it("treats an unset variable as absent", () => {
    stubEnvironment({});

    expect(readServerEnv({ billsAProvider: false }).API_ACCESS_KEY).toBeUndefined();
  });

  it("treats a blank variable as absent, so a copied .env.example still parses", () => {
    stubEnvironment({ API_ACCESS_KEY: "   " });

    expect(readServerEnv({ billsAProvider: false })).toStrictEqual({
      API_ACCESS_KEY: undefined,
    });
  });

  // A bearer token cannot carry leading or trailing whitespace, so a key kept
  // as pasted -- out of a secret manager, with the newline -- would refuse
  // every request including one sending the exact configured value.
  it("trims a configured value, so a pasted newline is not part of the credential", () => {
    stubEnvironment({ API_ACCESS_KEY: " an-example-access-key\n" });

    expect(readServerEnv({ billsAProvider: true })).toStrictEqual({
      API_ACCESS_KEY: "an-example-access-key",
    });
  });

  it("ignores environment variables it does not declare", () => {
    stubEnvironment({});
    vi.stubEnv("SOME_UNDECLARED_VARIABLE", "present");

    expect(readServerEnv({ billsAProvider: false })).toStrictEqual({});
  });
});

/** What `readServerEnv` reported, flattened; `[]` when it did not throw. */
function reportedIssues(billsAProvider: boolean): { path: string; message: string }[] {
  try {
    readServerEnv({ billsAProvider });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
    }
    throw error;
  }
  return [];
}

// An endpoint has no middleware in front of it (`src/proxy.ts`'s matcher
// excludes `api`), so one that costs money to answer must not also be left
// open (#82). Refusing at startup is what makes that impossible to forget.
describe("readServerEnv with a billed endpoint wired", () => {
  it("succeeds when the access key is set", () => {
    stubEnvironment({ API_ACCESS_KEY: "an-example-access-key" });

    expect(reportedIssues(true)).toStrictEqual([]);
  });

  it.each([undefined, "   "])("refuses to boot when API_ACCESS_KEY is %o", (value) => {
    stubEnvironment({ API_ACCESS_KEY: value });

    expect(() => readServerEnv({ billsAProvider: true })).toThrow(z.ZodError);
    expect(reportedIssues(true).map((issue) => issue.path)).toStrictEqual([
      "API_ACCESS_KEY",
    ]);
  });

  // `next build` evaluates the route modules, and with them this read, on a
  // machine that holds no production credential -- CI among them. Only the
  // build phase waits; a server started from that build still refuses.
  it("defers the requirement while next build collects page data", () => {
    stubEnvironment({ NEXT_PHASE: "phase-production-build" });

    expect(reportedIssues(true)).toStrictEqual([]);
  });

  it("still refuses to boot in the phase that serves requests", () => {
    stubEnvironment({ NEXT_PHASE: "phase-production-server" });

    expect(reportedIssues(true).map((issue) => issue.path)).toStrictEqual([
      "API_ACCESS_KEY",
    ]);
  });
});
