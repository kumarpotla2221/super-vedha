import { z } from "zod";
// Keep strict bounds in Zod after generation. Expanding long string bounds and
// nested array bounds into Gemini's serving grammar can exceed its state limit.
export function providerSchema(schema: z.ZodType) {
  const omitted = new Set([
    "$schema",
    "default",
    "minLength",
    "maxLength",
    "minItems",
    "maxItems",
    "minimum",
    "maximum",
    "exclusiveMinimum",
    "exclusiveMaximum",
    "multipleOf",
    "pattern",
    "format",
  ]);
  function simplify(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(simplify);
    if (value && typeof value === "object")
      return Object.fromEntries(
        Object.entries(value)
          .filter(([key]) => !omitted.has(key))
          .map(([key, item]) => [key, simplify(item)]),
      );
    return value;
  }
  return simplify(z.toJSONSchema(schema)) as Record<string, unknown>;
}
