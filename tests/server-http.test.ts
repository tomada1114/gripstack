import { describe, expect, it, vi } from "vitest";

import { failure, jsonResponse, readJsonBody } from "../src/server/http";

/** The origin a `Request` needs to be constructible; nothing here reads it. */
const ENDPOINT = "http://localhost/api/items";

/**
 * The ceiling the reader enforces, written out rather than imported.
 *
 * @remarks
 * Importing `MAX_REQUEST_BODY_BYTES` would make every boundary case below agree
 * with the implementation by construction: a ceiling raised by mistake would
 * move the tests with it and nothing would fail.
 */
const MAX_BODY_BYTES = 65_536;

/**
 * `RequestInit` with the field Node requires alongside a streaming body, which
 * TypeScript's DOM type does not declare.
 */
type StreamingRequestInit = RequestInit & { readonly duplex: "half" };

function streamingRequest(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): Request {
  const init: StreamingRequestInit = {
    method: "POST",
    body,
    duplex: "half",
    ...(signal === undefined ? {} : { signal }),
  };
  return new Request(ENDPOINT, init);
}

/** A JSON string literal of exactly `bytes` bytes, quotes included. */
function jsonOfBytes(bytes: number): string {
  return JSON.stringify("a".repeat(bytes - 2));
}

/** The refusal `request` is answered with; throws when its body was accepted. */
async function refusalOf(request: Request): Promise<Response> {
  const body = await readJsonBody(request);
  if (body.ok) {
    throw new Error("the body was accepted");
  }
  return body.error;
}

describe("jsonResponse", () => {
  it("answers with the body, the status and the headers it is given", async () => {
    const response = jsonResponse({ saved: true }, 201, { "x-example": "kept" });

    expect(response.status).toBe(201);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("x-example")).toBe("kept");
    await expect(response.json()).resolves.toStrictEqual({ saved: true });
  });

  it("keeps the answer out of every cache, whatever header a caller passes", () => {
    const response = jsonResponse({}, 200, { "cache-control": "public" });

    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});

describe("failure", () => {
  it("carries the code and the message in one shape, and is not cached", async () => {
    const response = failure(401, "ERR_UNAUTHORIZED", "A key is required.", {
      "www-authenticate": "Bearer",
    });

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe("Bearer");
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toStrictEqual({
      error: { code: "ERR_UNAUTHORIZED", message: "A key is required." },
    });
  });
});

describe("readJsonBody", () => {
  it("returns the parsed body", async () => {
    const request = new Request(ENDPOINT, { method: "POST", body: '{"id":1}' });

    await expect(readJsonBody(request)).resolves.toStrictEqual({
      ok: true,
      value: { id: 1 },
    });
  });

  it("decodes multi-byte text split across body chunks without changing it", async () => {
    const text = "\u65e5\u672c\u8a9e \u{1F600}";
    const bytes = new TextEncoder().encode(JSON.stringify(text));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) {
          controller.enqueue(Uint8Array.of(byte));
        }
        controller.close();
      },
    });

    await expect(readJsonBody(streamingRequest(stream))).resolves.toStrictEqual({
      ok: true,
      value: text,
    });
  });

  it.each([
    ["text that is not JSON", "not json at all"],
    ["an empty body", ""],
    ["no body at all", undefined],
  ])("refuses %s with ERR_BAD_REQUEST", async (_label, body) => {
    const response = await refusalOf(
      new Request(ENDPOINT, {
        method: "POST",
        ...(body === undefined ? {} : { body }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "ERR_BAD_REQUEST" },
    });
  });

  it.each([{ invalid: [0xff] }, { invalid: [0xc3, 0x28] }, { invalid: [0xe3, 0x81] }])(
    "refuses malformed UTF-8 bytes $invalid",
    async ({ invalid }) => {
      const body = Uint8Array.from([0x22, ...invalid, 0x22]);

      const response = await refusalOf(new Request(ENDPOINT, { method: "POST", body }));

      expect(response.status).toBe(400);
    },
  );

  // A connection that dies mid-upload is an ordinary event, not a defect in
  // this process, so it is a refusal to answer with rather than a rejection.
  it("refuses a body whose stream fails mid-read", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"id":'));
        controller.error(new Error("connection reset"));
      },
    });

    const response = await refusalOf(streamingRequest(stream));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "ERR_BAD_REQUEST" },
    });
  });

  it("accepts a body of exactly the byte ceiling", async () => {
    const request = new Request(ENDPOINT, {
      method: "POST",
      body: jsonOfBytes(MAX_BODY_BYTES),
    });

    await expect(readJsonBody(request)).resolves.toMatchObject({ ok: true });
  });

  // A ceiling enforced by reading is one a lying client cannot move; one read
  // off `Content-Length` would be exactly as wrong as the header is.
  it.each([
    ["with no declared length", {}],
    ["that declares a small Content-Length", { "content-length": "12" }],
  ])("refuses a body one byte over the ceiling %s", async (_label, headers) => {
    const response = await refusalOf(
      new Request(ENDPOINT, {
        method: "POST",
        headers,
        body: jsonOfBytes(MAX_BODY_BYTES + 1),
      }),
    );

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toStrictEqual({
      error: {
        code: "ERR_PAYLOAD_TOO_LARGE",
        message: `The request body must be at most ${String(MAX_BODY_BYTES)} bytes.`,
      },
    });
  });

  it.each(["already", "in flight"] as const)(
    "stops reading an upload when its signal was aborted %s",
    async (when) => {
      vi.useFakeTimers();
      const abort = new AbortController();
      let finishBody: () => void = () => undefined;
      const cancellation = { done: false };
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          finishBody = () => {
            controller.close();
          };
        },
        cancel() {
          cancellation.done = true;
        },
      });
      const request = streamingRequest(stream, abort.signal);
      if (when === "already") {
        abort.abort();
      }
      let outcome: Response | undefined;
      const pending = refusalOf(request).then((response) => {
        outcome = response;
      });
      try {
        if (when === "in flight") {
          abort.abort();
        }
        await vi.advanceTimersByTimeAsync(0);
        expect(outcome?.status).toBe(400);
        expect(cancellation.done).toBe(true);
        expect(request.body?.locked).toBe(false);
      } finally {
        if (!cancellation.done) {
          finishBody();
        }
        await pending;
        vi.useRealTimers();
      }
    },
  );

  it("refuses an oversized upload without waiting for its cancellation hook", async () => {
    vi.useFakeTimers();
    let finishCancellation: () => void = () => undefined;
    const cancellation = new Promise<void>((resolve) => {
      finishCancellation = resolve;
    });
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(MAX_BODY_BYTES + 1));
      },
      cancel: () => cancellation,
    });
    const request = streamingRequest(stream);
    let outcome: Response | undefined;
    const pending = refusalOf(request).then((response) => {
      outcome = response;
    });
    try {
      await vi.advanceTimersByTimeAsync(0);
      expect(outcome?.status).toBe(413);
      expect(request.body?.locked).toBe(false);
    } finally {
      finishCancellation();
      await pending;
      vi.useRealTimers();
    }
  });
});
