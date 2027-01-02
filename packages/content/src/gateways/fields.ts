import type { Checked } from "../entities/checked.ts";
import type { SourceViolation } from "../use-cases/build-content.ts";

/** A source file that cannot be read as what it should be. */
class SourceError extends Error {
  readonly code = "ERR_CONTENT_SOURCE" as const;
  readonly violation: SourceViolation;

  constructor(violation: SourceViolation) {
    super(`${violation.at}: ${violation.found}`);
    this.name = "SourceError";
    this.violation = violation;
  }
}

/** Stop reading, because what stands at `at` cannot be used. */
export function malformed(at: string, found: string): never {
  throw new SourceError({ rule: "source-malformed", at, found });
}

/** Stop reading, because a file is not there. */
export function missing(at: string): never {
  throw new SourceError({ rule: "source-missing", at, found: "no such file" });
}

/** Run a reader, and turn the place where it stopped into a violation. */
export function reading<T>(read: () => T): Checked<T, SourceViolation> {
  try {
    return { ok: true, value: read() };
  } catch (error) {
    if (error instanceof SourceError) {
      return { ok: false, violations: [error.violation] };
    }
    throw error;
  }
}

/** Reads one value of a YAML or JSON file, or stops with {@link malformed}. */
export type Reader<T> = (value: unknown, at: string) => T;

export const string: Reader<string> = (value, at) =>
  typeof value === "string" ? value : malformed(at, "not a text");

export const boolean: Reader<boolean> = (value, at) =>
  typeof value === "boolean" ? value : malformed(at, "neither true nor false");

export function list<T>(read: Reader<T>): Reader<readonly T[]> {
  return (value, at) =>
    Array.isArray(value)
      ? value.map((item: unknown, index) => read(item, `${at}[${String(index)}]`))
      : malformed(at, "not a list");
}

/** An object whose keys are names rather than fields. */
export const entries: Reader<Readonly<Record<string, unknown>>> = (value, at) =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Readonly<Record<string, unknown>>)
    : malformed(at, "not an object");

export function byName<T>(read: Reader<T>): Reader<Readonly<Record<string, T>>> {
  return (value, at) =>
    Object.fromEntries(
      Object.entries(entries(value, at)).map(([key, item]) => [
        key,
        read(item, `${at}.${key}`),
      ]),
    );
}

/** A field that may be left out, and what it then is. */
export function optional<T, Absent>(
  read: Reader<T>,
  absent: Absent,
): Reader<T | Absent> {
  return (value, at) => (value === undefined ? absent : read(value, at));
}

/**
 * An object with the given fields and no other.
 *
 * @remarks
 * Unlike the published JSON, a file written by hand is refused for a field nobody knows:
 * it is a slip of the pen, and the build would otherwise go on without what it says.
 */
export function fields<T extends object>(readers: {
  readonly [Key in keyof T]-?: Reader<T[Key]>;
}): Reader<T> {
  return (value, at) => {
    const source = entries(value, at);
    const unknown = Object.keys(source).find((key) => !Object.hasOwn(readers, key));
    if (unknown !== undefined) {
      malformed(at, `a field named ${unknown}`);
    }
    return Object.fromEntries(
      Object.entries<Reader<unknown>>(readers).map(([key, read]) => [
        key,
        read(source[key], `${at}.${key}`),
      ]),
    ) as T;
  };
}
