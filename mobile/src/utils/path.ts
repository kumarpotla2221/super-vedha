import type { Preferences } from "@vedha/shared";
import type { Lesson } from "../constants/content";

export type StepStatus = "done" | "current" | "open" | "locked";
export type PathStep = { lesson: Lesson; index: number; status: StepStatus };

/** The chapter a learner's path begins at, from their onboarding level. */
export function startChapter(level: Preferences["level"]) {
  return level === "Advanced" ? 4 : level === "Intermediate" ? 3 : 1;
}

/**
 * A step-by-step path: one current lesson at a time. Completed lessons stay
 * open for review, lessons before the learner's starting chapter are open as
 * optional review, and lessons after the current one unlock in order.
 */
export function learningPath(
  lessons: Lesson[],
  completed: readonly string[],
  level: Preferences["level"],
) {
  const done = new Set(completed);
  const first = lessons.findIndex((l) => l.chapter >= startChapter(level));
  const start = first < 0 ? 0 : first;
  let current = lessons.findIndex((l, i) => i >= start && !done.has(l.id));
  if (current < 0) current = lessons.findIndex((l) => !done.has(l.id));
  const steps: PathStep[] = lessons.map((lesson, index) => ({
    lesson,
    index,
    status: done.has(lesson.id)
      ? "done"
      : index === current
        ? "current"
        : index < start || (current >= 0 && index < current)
          ? "open"
          : "locked",
  }));
  return {
    steps,
    current: current < 0 ? undefined : steps[current],
    doneCount: steps.filter((s) => s.status === "done").length,
  };
}

/** The lesson that comes after the given one, if any. */
export function nextLesson(lessons: Lesson[], id: string) {
  const i = lessons.findIndex((l) => l.id === id);
  return i < 0 ? undefined : lessons[i + 1];
}
