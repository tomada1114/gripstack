import { contentPaths, parseRecording } from "@gripstack/contract";
import type { LessonStep, RecordingEvent } from "@gripstack/player";
import { useEffect } from "react";

/** A connection that hangs never fails by itself, and a run waits for the recording. */
const PATIENCE_MS = 10_000;

/** Fetch the recording of a challenge. Whatever goes wrong, it can be tried again. */
async function fetchRecording(
  itemId: string,
  signal: AbortSignal,
): Promise<RecordingEvent> {
  try {
    const response = await fetch(contentPaths.recording(itemId), { signal });
    const parsed = parseRecording(response.ok ? await response.json() : undefined);
    return parsed.ok && parsed.value.itemId === itemId
      ? { type: "recording-loaded", recording: parsed.value }
      : { type: "recording-failed" };
  } catch {
    return { type: "recording-failed" };
  }
}

/**
 * Bring the recording of the lesson's challenge, if it has one, as soon as the lesson
 * opens, and again each time it is asked for.
 */
export function useRecording(
  steps: readonly LessonStep[],
  onNews: (event: RecordingEvent) => void,
): void {
  const challenge = steps.find((step) => step.kind === "challenge");
  const wanted =
    challenge?.recording.status === "loading" ? challenge.challenge.itemId : undefined;

  useEffect(() => {
    if (wanted === undefined) {
      return;
    }
    const abort = new AbortController();
    const patience = setTimeout(() => {
      onNews({ type: "recording-failed" });
    }, PATIENCE_MS);
    void fetchRecording(wanted, abort.signal).then((event) => {
      if (!abort.signal.aborted) {
        onNews(event);
      }
    });
    return () => {
      clearTimeout(patience);
      abort.abort();
    };
  }, [wanted, onNews]);
}
