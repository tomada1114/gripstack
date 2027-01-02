import { parseArgs } from "node:util";

import { RecorderError } from "../use-cases/recorder-error.ts";

export interface RecorderCommand {
  /** Compare with the committed recordings, and write nothing. */
  readonly check: boolean;
  /** The `postgres://` URL of a disposable server. */
  readonly server: string;
  /** The theme to record. When checking, `undefined` stands for every recorded one. */
  readonly theme: string | undefined;
}

const USAGE =
  "Usage: pnpm record --server postgres://postgres@127.0.0.1:54316/postgres <theme>, or pnpm record:check --server <url> [<theme>]";

function usageError(problem: string, options?: ErrorOptions): RecorderError {
  return new RecorderError("ERR_RECORDER_USAGE", `${problem}\n${USAGE}`, options);
}

function parse(args: readonly string[]): {
  check: boolean;
  server: string | undefined;
  themes: readonly string[];
} {
  try {
    const { values, positionals } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: {
        check: { type: "boolean", default: false },
        server: { type: "string" },
      },
    });
    return { check: values.check, server: values.server, themes: positionals };
  } catch (error) {
    throw usageError("The command line has an option the recorder does not know.", {
      cause: error,
    });
  }
}

// The client fills in a missing host or port from the environment, where the address of
// a server that is not disposable could be.
function namesServer(address: string): boolean {
  const url = URL.parse(address);
  return (
    url !== null &&
    ["postgres:", "postgresql:"].includes(url.protocol) &&
    url.hostname !== "" &&
    url.port !== ""
  );
}

/** @param args - The arguments after the name of the program. */
export function readCommandLine(args: readonly string[]): RecorderCommand {
  const { check, server, themes } = parse(args);
  if (server === undefined) {
    throw usageError("No server was given. The recorder reads it from nowhere else.");
  }
  if (!namesServer(server)) {
    throw usageError("--server is not a postgres:// URL with a host and a port.");
  }
  if (themes.length > 1 || (themes.length === 0 && !check)) {
    throw usageError("Name one theme to record.");
  }
  return { check, server, theme: themes[0] };
}
