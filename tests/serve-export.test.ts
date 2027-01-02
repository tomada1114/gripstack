import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { type IncomingMessage, request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createExportServer, portFrom } from "../scripts/serve-export.mjs";

// The server the smoke suite and `pnpm start` share, against a directory shaped
// like an export. What the real export contains is `tests/server-smoke.test.ts`'s
// subject.

const workspace = mkdtempSync(path.join(tmpdir(), "serve-export-"));
const root = path.join(workspace, "out");
const server = createExportServer(root);
let port = 0;

/** `GET` with the path sent exactly as written, which `fetch` would normalize. */
async function raw(target: string, method = "GET") {
  const outgoing = request({ host: "127.0.0.1", port, path: target, method });
  outgoing.end();
  const [response] = (await once(outgoing, "response")) as [IncomingMessage];
  let body = "";
  for await (const chunk of response) {
    body += String(chunk);
  }
  return {
    status: response.statusCode,
    type: response.headers["content-type"],
    location: response.headers.location,
    body,
  };
}

beforeAll(async () => {
  mkdirSync(path.join(root, "ja"), { recursive: true });
  mkdirSync(path.join(root, "empty"));
  writeFileSync(path.join(root, "index.html"), "choice");
  writeFileSync(path.join(root, "404.html"), "missing");
  writeFileSync(path.join(root, "ja", "index.html"), "日本語");
  writeFileSync(path.join(root, "ja", "a b.css"), "p{}");
  writeFileSync(path.join(workspace, "secret.txt"), "secret");

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new TypeError("the server reported no TCP address");
  }
  port = address.port;
});

afterAll(async () => {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
  rmSync(workspace, { recursive: true, force: true });
});

describe("serving an export", () => {
  it.each([
    ["/", "choice", "text/html; charset=utf-8"],
    ["/ja/", "日本語", "text/html; charset=utf-8"],
    ["/ja/?q=1", "日本語", "text/html; charset=utf-8"],
    ["/ja/a%20b.css", "p{}", "text/css; charset=utf-8"],
  ])("answers %s with its file", async (target, body, type) => {
    expect(await raw(target)).toMatchObject({ status: 200, body, type });
  });

  it("redirects a page without its slash, keeping the query", async () => {
    expect(await raw("/ja?q=1")).toMatchObject({ status: 307, location: "/ja/?q=1" });
  });

  it.each([
    ["a missing page", "/nope"],
    ["a directory holding no page", "/empty/"],
    ["a path above the export", "/../secret.txt"],
    ["an encoded path above the export", "/%2e%2e%2fsecret.txt"],
    ["an undecodable path", "/%zz"],
    ["a path holding a NUL", "/ja%00"],
  ])("answers %s with the exported 404 page", async (_label, target) => {
    expect(await raw(target)).toMatchObject({
      status: 404,
      body: "missing",
      type: "text/html; charset=utf-8",
    });
  });

  it("never redirects to another host", async () => {
    mkdirSync(path.join(root, "example.com"), { recursive: true });
    writeFileSync(path.join(root, "example.com", "index.html"), "page");

    expect((await raw("//example.com")).location).toBe("/example.com/");
  });

  it("sends no body for HEAD and refuses a write", async () => {
    expect(await raw("/", "HEAD")).toMatchObject({ status: 200, body: "" });
    expect((await raw("/", "POST")).status).toBe(405);
  });
});

describe("the --port argument", () => {
  it("defaults to 3000 and accepts a free-port request", () => {
    expect(portFrom([])).toBe(3000);
    expect(portFrom(["--port", "0"])).toBe(0);
    expect(portFrom(["--port", "4100"])).toBe(4100);
  });

  it.each(["abc", "-1", "65536", "1.5", ""])("rejects %j", (value) => {
    expect(() => portFrom([`--port=${value}`])).toThrow(/ERR_SERVE_USAGE/);
  });
});
