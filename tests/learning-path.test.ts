import { describe, expect, it } from "vitest";
import { lessons } from "../mobile/src/constants/content";
import { learningPath, nextLesson } from "../mobile/src/utils/path";

const status = (completed: string[], level = "Basic English" as const) =>
  learningPath(lessons, completed, level).steps.map((s) => s.status);

describe("step-by-step learning path", () => {
  it("opens only the first lesson for a new beginner", () => {
    const s = status([]);
    expect(s[0]).toBe("current");
    expect(s.slice(1).every((v) => v === "locked")).toBe(true);
  });
  it("unlocks the next lesson after finishing one", () => {
    const s = status(["lesson-1-1"]);
    expect(s.slice(0, 3)).toEqual(["done", "current", "locked"]);
  });
  it("starts intermediate learners at chapter 3 with earlier chapters open for review", () => {
    const path = learningPath(lessons, [], "Intermediate");
    expect(path.current?.lesson.id).toBe("lesson-3-1");
    expect(path.steps[0].status).toBe("open");
    expect(path.steps[13].status).toBe("locked");
  });
  it("keeps lessons done out of order open and reports none current when all are done", () => {
    expect(status(["lesson-1-3"]).slice(0, 4)).toEqual([
      "current",
      "locked",
      "done",
      "locked",
    ]);
    const all = learningPath(
      lessons,
      lessons.map((l) => l.id),
      "Basic English",
    );
    expect(all.current).toBeUndefined();
    expect(all.doneCount).toBe(lessons.length);
  });
  it("finds the next lesson in order", () => {
    expect(nextLesson(lessons, "lesson-1-6")?.id).toBe("lesson-2-1");
    expect(nextLesson(lessons, lessons.at(-1)!.id)).toBeUndefined();
  });
});
