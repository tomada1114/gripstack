export { contentPaths } from "./content-paths.ts";
export { type Parsed, ShapeError } from "./decode.ts";
export {
  type ChallengeJson,
  type ChallengeOptionJson,
  type ChallengeTestJson,
  type DecisionJson,
  type FinishJson,
  type LessonJson,
  parseLesson,
  type QuestionJson,
  type QuestionOptionJson,
  type SlideJson,
} from "./lesson.ts";
export {
  parseRecording,
  type RecordingJson,
  type RecordingSourceJson,
  type RunJson,
  type TestResultJson,
} from "./recording.ts";
export { type CodeJson, type SpanJson, type TextJson } from "./text.ts";
export {
  type ChangeJson,
  parseThemeList,
  type ThemeJson,
  type ThemeListJson,
} from "./theme-list.ts";
