import type { RecordingFile, Run, TestResult } from "../entities/recording.ts";
import {
  boolean,
  byName,
  entries,
  fields,
  list,
  malformed,
  optional,
  type Reader,
  string,
} from "./fields.ts";

const kind: Reader<RecordingFile["source"]["kind"]> = (value, at) =>
  value === "recorded" || value === "re-enacted"
    ? value
    : malformed(at, "neither recorded nor re-enacted");

const product: Reader<string> = (value, at) =>
  string(value, at).trim() === "" ? malformed(at, "no product") : string(value, at);

const results = byName<TestResult>((value, at) => {
  const { pass, measured } = fields<{ pass: boolean; measured: object | null }>({
    pass: boolean,
    measured: optional(entries, null),
  })(value, at);
  return measured === null ? { pass } : { pass, measured: { ...measured } };
});

const recording = fields<RecordingFile>({
  source: fields<RecordingFile["source"]>({ kind, product }),
  recordedAt: string,
  before: results,
  runs: list(fields<Run>({ picks: byName(string), tests: results })),
});

/** Read a `record.json`. */
export function readRecord(source: string): RecordingFile {
  const file = "record.json";
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    malformed(file, "no JSON");
  }
  return recording(value, file);
}
