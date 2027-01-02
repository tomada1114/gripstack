/** What a published JSON file was refused for. */
export class ShapeError extends Error {
  /** Literal, not `string`: this is what a caller narrows on. */
  readonly code = "ERR_CONTRACT_SHAPE" as const;

  /** Where in the file, such as `quiz[0].answer`. Empty for the file itself. */
  readonly path: string;

  /** What belongs there. The value that was found is not quoted. */
  readonly expected: string;

  constructor(path: string, expected: string) {
    super(`${path === "" ? "The file" : path} is not ${expected}.`);
    this.name = "ShapeError";
    this.path = path;
    this.expected = expected;
  }
}

/** A value in the agreed shape, or the first place that is not. */
export type Parsed<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: ShapeError };

/** Reads one value in the agreed shape, and throws a {@link ShapeError} otherwise. */
export type Decoder<T> = (value: unknown, path: string) => T;

/** One decoder per field, so that a field added to `T` fails to compile until it is read. */
type Fields<T> = { readonly [Key in keyof T]-?: Decoder<T[Key]> };

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function field(path: string, key: string): string {
  return path === "" ? key : `${path}.${key}`;
}

export const string: Decoder<string> = (value, path) => {
  if (typeof value !== "string") {
    throw new ShapeError(path, "a string");
  }
  return value;
};

export const boolean: Decoder<boolean> = (value, path) => {
  if (typeof value !== "boolean") {
    throw new ShapeError(path, "true or false");
  }
  return value;
};

export function oneOf<const T extends string>(...allowed: readonly T[]): Decoder<T> {
  return (value, path) => {
    const found = allowed.find((candidate) => candidate === value);
    if (found === undefined) {
      throw new ShapeError(path, `one of ${allowed.join(", ")}`);
    }
    return found;
  };
}

export function nullable<T>(decode: Decoder<T>): Decoder<T | null> {
  return (value, path) => (value === null ? null : decode(value, path));
}

export function list<T>(decode: Decoder<T>): Decoder<readonly T[]> {
  return (value, path) => {
    if (!Array.isArray(value)) {
      throw new ShapeError(path, "a list");
    }
    return value.map((item: unknown, index) =>
      decode(item, `${path}[${String(index)}]`),
    );
  };
}

/** An object whose keys are names from the lesson, such as the ID of a test. */
export function byName<T>(decode: Decoder<T>): Decoder<Readonly<Record<string, T>>> {
  return (value, path) => {
    if (!isRecord(value)) {
      throw new ShapeError(path, "an object");
    }
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, decode(item, field(path, key))]),
    );
  };
}

/**
 * An object with the given fields.
 *
 * @remarks
 * A field nobody asked for is left out of the result and is not an error: within a
 * version fields are only added, and an app that was installed earlier has to go on
 * reading the file.
 */
export function object<T extends object>(fields: Fields<T>): Decoder<T> {
  return (value, path) => {
    if (!isRecord(value)) {
      throw new ShapeError(path, "an object");
    }
    const decoders = Object.entries<Decoder<unknown>>(fields);
    return Object.fromEntries(
      decoders.map(([key, decode]) => [key, decode(value[key], field(path, key))]),
    ) as T;
  };
}

/** One of several objects, told apart by the field named `tag`. */
export function variant<Tag extends string, T extends Readonly<Record<Tag, string>>>(
  tag: Tag,
  variants: { readonly [Kind in T[Tag]]: Decoder<Extract<T, Record<Tag, Kind>>> },
): Decoder<T> {
  return (value, path) => {
    if (!isRecord(value)) {
      throw new ShapeError(path, "an object");
    }
    const kinds = Object.keys(variants) as T[Tag][];
    return variants[oneOf(...kinds)(value[tag], field(path, tag))](value, path);
  };
}

/** Run a decoder over a whole file. */
export function parse<T>(decode: Decoder<T>, value: unknown): Parsed<T> {
  try {
    return { ok: true, value: decode(value, "") };
  } catch (error) {
    if (error instanceof ShapeError) {
      return { ok: false, error };
    }
    throw error;
  }
}
