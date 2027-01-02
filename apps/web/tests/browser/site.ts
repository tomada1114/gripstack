import { once } from "node:events";

import { test as base } from "@playwright/test";

import { createExportServer } from "../../../../scripts/serve-export.mjs";
import { assertFreshExport, exportDirectory } from "../fresh-export";

/** A test with the exported site behind it. Addresses are relative to the site. */
export const it = base.extend<object, { site: string }>({
  site: [
    // Playwright reads the first parameter's own text, and wants a pattern there.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      assertFreshExport();
      const server = createExportServer(exportDirectory).listen(0, "127.0.0.1");
      await once(server, "listening");
      const address = server.address();
      if (address === null || typeof address === "string") {
        throw new Error("The exported site is not on a port.");
      }
      await use(`http://127.0.0.1:${String(address.port)}`);
      server.close();
      server.closeAllConnections();
    },
    { scope: "worker" },
  ],
  baseURL: ({ site }, use) => use(site),
});
