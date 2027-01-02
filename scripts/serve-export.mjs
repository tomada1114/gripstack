#!/usr/bin/env node
// Serve the exported site in apps/web/out/ on the loopback address, the way a
// static host does. `pnpm start` runs it, and apps/web/tests/server-smoke.test.ts
// imports it. It follows the configuration the site is deployed with where the two can
// be compared: a page answers at its trailing slash, the same path without one
// redirects, and a missing path is the exported 404 page with status 404.
//
// Run it as `pnpm start --port <port>`; it does not end. It needs no git work tree.
import console from "node:console";
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HOST = "127.0.0.1";

/** @type {Readonly<Record<string, string>>} */
const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

/**
 * @param {string} file
 * @returns {boolean}
 */
function isFile(file) {
  return statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
}

/**
 * What the export answers a request path with.
 *
 * @param {string} root - Absolute path of the export.
 * @param {string} pathname - The path as sent, still percent-encoded.
 * @returns {{ file: string } | { redirect: string } | undefined} `undefined` when
 * the export has nothing there.
 */
function resolveTarget(root, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
  const target = path.join(root, decoded);
  // `path.join` has already collapsed every `..`, so a prefix check is enough.
  if (decoded.includes("\0") || !`${target}${path.sep}`.startsWith(root + path.sep)) {
    return undefined;
  }
  if (decoded.endsWith("/")) {
    const file = path.join(target, "index.html");
    return isFile(file) ? { file } : undefined;
  }
  if (isFile(target)) {
    return { file: target };
  }
  // One leading slash exactly: `//host` in a Location names another host.
  return isFile(path.join(target, "index.html"))
    ? { redirect: `${pathname.replace(/^\/+/, "/")}/` }
    : undefined;
}

/**
 * An HTTP server for the files under `root`, not yet listening.
 *
 * @param {string} root - The export's directory.
 * @returns {import("node:http").Server}
 */
export function createExportServer(root) {
  const absoluteRoot = path.resolve(root);

  return createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { allow: "GET, HEAD" }).end();
      return;
    }

    const [pathname = "/", ...query] = (request.url ?? "/").split("?");
    const target = resolveTarget(absoluteRoot, pathname);
    if (target !== undefined && "redirect" in target) {
      const location = [target.redirect, ...query].join("?");
      response.writeHead(307, { location }).end();
      return;
    }

    const file = target?.file ?? path.join(absoluteRoot, "404.html");
    response.writeHead(target === undefined ? 404 : 200, {
      "content-type": CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
    });
    if (request.method === "HEAD") {
      response.end();
      return;
    }
    createReadStream(file)
      .on("error", () => response.destroy())
      .pipe(response);
  });
}

/**
 * The port the command line asks for.
 *
 * @param {readonly string[]} args
 * @returns {number} 3000 unless `--port` says otherwise; 0 means any free port.
 */
export function portFrom(args) {
  const { values } = parseArgs({
    args: [...args],
    options: { port: { type: "string", default: "3000" } },
  });
  if (!/^\d{1,5}$/.test(values.port) || Number(values.port) > 65_535) {
    throw new Error(
      `ERR_SERVE_USAGE: --port is not a port number.\nExpected: 0 to 65535\nActual: ${values.port}\nNext: pnpm start --port 4100`,
    );
  }
  return Number(values.port);
}

if (import.meta.main) {
  const out = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "apps/web/out",
  );
  if (existsSync(path.join(out, "index.html"))) {
    const server = createExportServer(out);
    server.listen(portFrom(process.argv.slice(2)), HOST, () => {
      const address = server.address();
      const port = typeof address === "object" ? address?.port : undefined;
      console.log(`Serving apps/web/out/ on http://${HOST}:${String(port)}`);
    });
  } else {
    console.error(
      "ERR_SERVE_NO_EXPORT: there is no exported site to serve.\nExpected: apps/web/out/index.html\nActual: missing\nNext: pnpm build",
    );
    process.exitCode = 1;
  }
}
