import { describe, expect, it, vi } from "vitest";

import { readCommandLine } from "../src/controllers/command-line.ts";

const server = "postgres://postgres@127.0.0.1:54316/postgres";

describe("readCommandLine", () => {
  it("records one theme on the server it is given", () => {
    expect(readCommandLine(["--server", server, "slow-database"])).toStrictEqual({
      check: false,
      server,
      theme: "slow-database",
    });
  });

  it("checks every recorded theme when none is named", () => {
    expect(readCommandLine(["--check", "--server", server])).toStrictEqual({
      check: true,
      server,
      theme: undefined,
    });
  });

  it("refuses to run without a server, whatever the environment names", () => {
    vi.stubEnv("DATABASE_URL", server);
    vi.stubEnv("PGHOST", "127.0.0.1");

    expect(() => readCommandLine(["slow-database"])).toThrow(
      expect.objectContaining({ code: "ERR_RECORDER_USAGE" }),
    );
  });

  it.each([
    ["a URL without a host", ["--server", "postgres:///postgres", "slow-database"]],
    [
      "a URL without a port",
      ["--server", "postgres://postgres@127.0.0.1/postgres", "slow-database"],
    ],
    ["another protocol", ["--server", "https://127.0.0.1/", "slow-database"]],
    ["text that is no URL", ["--server", "127.0.0.1", "slow-database"]],
    ["no theme to record", ["--server", server]],
    ["two themes", ["--server", server, "slow-database", "same-seat"]],
    ["an unknown option", ["--server", server, "--force", "slow-database"]],
  ])("refuses %s", (_, args) => {
    expect(() => readCommandLine(args)).toThrow(
      expect.objectContaining({ code: "ERR_RECORDER_USAGE" }),
    );
  });
});
