import { describe, expect, it } from "vitest";
import { baseLevel, buildReport, currentLevel, lastDays, wasHelped } from "./engine";
import type { Attempt, Routine } from "./types";

const day = (n: number) => `2026-12-${String(n).padStart(2, "0")}`;
const att = (stepId: string, n: number, helped: boolean): Attempt => ({ stepId, date: day(n), helped, seconds: 10 });

describe("prompt engine", () => {
  it("starts at level 2 with no history", () => {
    expect(baseLevel("s", [])).toBe(2);
  });

  it("fades one level after 5 days in a row alone", () => {
    const h = [1, 2, 3, 4, 5].map((n) => att("s", n, false));
    expect(baseLevel("s", h)).toBe(1);
    expect(baseLevel("s", h.slice(0, 4))).toBe(2);
  });

  it("a helped day resets the alone streak", () => {
    const h = [att("s", 1, false), att("s", 2, false), att("s", 3, true), att("s", 4, false), att("s", 5, false), att("s", 6, false)];
    expect(baseLevel("s", h)).toBe(2);
  });

  it("strengthens after two helped days in a row, capped at 3", () => {
    expect(baseLevel("s", [att("s", 1, true), att("s", 2, true)])).toBe(3);
    expect(baseLevel("s", [1, 2, 3, 4, 5, 6].map((n) => att("s", n, true)))).toBe(3);
  });

  it("never fades below level 1", () => {
    const h = Array.from({ length: 15 }, (_, i) => att("s", i + 1, false));
    expect(baseLevel("s", h)).toBe(1);
  });

  it("last attempt of a day wins and other steps are ignored", () => {
    const h = [att("s", 1, true), { ...att("s", 1, false) }, att("x", 2, true), att("x", 3, true)];
    expect(baseLevel("s", h)).toBe(2);
  });

  it("escalates every 30 seconds stuck, max 3", () => {
    expect(currentLevel(1, 0)).toBe(1);
    expect(currentLevel(1, 29)).toBe(1);
    expect(currentLevel(1, 30)).toBe(2);
    expect(currentLevel(1, 61)).toBe(3);
    expect(currentLevel(2, 300)).toBe(3);
  });

  it("marks helped when escalated or adult helped", () => {
    expect(wasHelped(2, 2, false)).toBe(false);
    expect(wasHelped(2, 3, false)).toBe(true);
    expect(wasHelped(1, 1, true)).toBe(true);
  });
});

describe("report", () => {
  const routine: Routine = {
    title: "Утро",
    tasks: [{ id: "t", icon: "👕", title: "Одеться", steps: [{ id: "shirt", icon: "👕", text: "Футболка" }, { id: "socks", icon: "🧦", text: "Носки" }] }],
  };

  it("lists the last 5 days ending today", () => {
    expect(lastDays("2026-12-03")).toEqual(["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03"]);
  });

  it("counts alone days, percent and stuck flag in the 5-day window", () => {
    const attempts = [
      ...[3, 4, 5, 6, 7].map((n) => att("shirt", n, false)),
      ...[3, 4, 5, 6].map((n) => att("socks", n, true)),
      att("socks", 7, false),
      att("socks", 1, false), // outside window
    ];
    const r = buildReport(routine, attempts, day(7));
    const shirt = r.steps.find((s) => s.stepId === "shirt")!;
    const socks = r.steps.find((s) => s.stepId === "socks")!;
    expect(shirt).toMatchObject({ aloneDays: 5, observedDays: 5, stuck: false });
    expect(socks).toMatchObject({ aloneDays: 1, observedDays: 5, stuck: true });
    expect(r.alonePercent).toBe(60);
  });

  it("returns 0% with no data and no stuck flags", () => {
    const r = buildReport(routine, [], day(7));
    expect(r.alonePercent).toBe(0);
    expect(r.steps.every((s) => !s.stuck)).toBe(true);
  });
});
