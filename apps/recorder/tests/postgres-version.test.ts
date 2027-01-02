import { describe, expect, it } from "vitest";

import { requireVersion } from "../src/gateways/postgres-system.ts";
import { RecorderError } from "../src/use-cases/recorder-error.ts";

describe("requireVersion", () => {
  it.each(["16.16", "16.16 (Debian 16.16-1.pgdg13+1)"])(
    "accepts %s as 16.16",
    (reported) => {
      expect(() => requireVersion(reported, "16.16")).not.toThrow();
    },
  );

  it.each(["16.1", "16.160", "17.6", "unknown"])(
    "refuses %s and names both versions",
    (reported) => {
      expect(() => requireVersion(reported, "16.16")).toThrow(
        new RecorderError(
          "ERR_RECORDER_VERSION",
          `The recording is pinned to PostgreSQL 16.16, and the server is ${reported}.`,
        ),
      );
    },
  );
});
