import { describe, expect, it } from "vitest";
import { checkPublishability } from "./publication";

const validStops = [
  { stayMinutes: 30 },
  { stayMinutes: 45 },
  { stayMinutes: 20 },
];

describe("checkPublishability", () => {
  it("accepts a title of 5 characters and 3 stops", () => {
    const result = checkPublishability({ title: "Verde", stops: validStops });
    expect(result.ok).toBe(true);
  });

  it("rejects a short title", () => {
    const result = checkPublishability({ title: "Parq", stops: validStops });
    expect(result.errors).toContainEqual({ code: "title_too_short" });
  });

  it("rejects a title over 80 characters", () => {
    const result = checkPublishability({ title: "a".repeat(81), stops: validStops });
    expect(result.errors).toContainEqual({ code: "title_too_long" });
  });

  it("accepts a title of exactly 80 characters", () => {
    const result = checkPublishability({ title: "a".repeat(80), stops: validStops });
    expect(result.ok).toBe(true);
  });

  it("rejects fewer than 3 stops", () => {
    const result = checkPublishability({ title: "Título válido", stops: validStops.slice(0, 2) });
    expect(result.errors).toContainEqual({ code: "too_few_stops" });
  });

  it("reports each invalid stay minutes with its position", () => {
    const result = checkPublishability({
      title: "Título válido",
      stops: [{ stayMinutes: 30 }, { stayMinutes: 0 }, { stayMinutes: 481 }],
    });
    expect(result.errors).toContainEqual({ code: "invalid_stay_minutes", position: 2 });
    expect(result.errors).toContainEqual({ code: "invalid_stay_minutes", position: 3 });
  });
});
