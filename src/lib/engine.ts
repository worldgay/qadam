import type { Attempt, Level, Routine } from "./types";

export const STUCK_SECONDS = 30;
export const FADE_AFTER_DAYS = 5;
export const START_LEVEL: Level = 2;
export const REPORT_DAYS = 5;

const clamp = (n: number): Level => Math.min(3, Math.max(1, n)) as Level;

/** One verdict per day for a step: the last attempt of that day wins. */
function dailyVerdicts(stepId: string, attempts: Attempt[]): { date: string; helped: boolean }[] {
  const byDay = new Map<string, boolean>();
  for (const a of attempts) if (a.stepId === stepId) byDay.set(a.date, a.helped);
  return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, helped]) => ({ date, helped }));
}

/**
 * Base prompt level for a step, derived from its history.
 * Starts at 2. Five days in a row done alone -> one level weaker.
 * Two days in a row with help -> one level stronger.
 */
export function baseLevel(stepId: string, attempts: Attempt[]): Level {
  let level: number = START_LEVEL;
  let alone = 0;
  let helped = 0;
  for (const day of dailyVerdicts(stepId, attempts)) {
    if (day.helped) {
      alone = 0;
      helped++;
      if (helped === 2) {
        level = clamp(level + 1);
        helped = 0;
      }
    } else {
      helped = 0;
      alone++;
      if (alone === FADE_AFTER_DAYS) {
        level = clamp(level - 1);
        alone = 0;
      }
    }
  }
  return clamp(level);
}

/** Level shown right now: every STUCK_SECONDS without progress adds one level. */
export function currentLevel(base: Level, secondsOnStep: number): Level {
  return clamp(base + Math.floor(Math.max(0, secondsOnStep) / STUCK_SECONDS));
}

export function wasHelped(base: Level, finalLevel: Level, adultHelped: boolean): boolean {
  return adultHelped || finalLevel > base;
}

export type StepReport = {
  stepId: string;
  taskTitle: string;
  text: string;
  icon: string;
  aloneDays: number;
  observedDays: number;
  stuck: boolean;
};

export type Report = {
  steps: StepReport[];
  /** Share of observed step-days done alone, 0..100. */
  alonePercent: number;
  days: string[];
};

/** Last REPORT_DAYS calendar days ending at `today` (inclusive), oldest first. */
export function lastDays(today: string, n = REPORT_DAYS): string[] {
  const [y, m, d] = today.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1, d - (n - 1 - i)));
    return dt.toISOString().slice(0, 10);
  });
}

export function buildReport(routine: Routine, attempts: Attempt[], today: string): Report {
  const days = lastDays(today);
  const inWindow = attempts.filter((a) => days.includes(a.date));
  let alone = 0;
  let observed = 0;
  const steps: StepReport[] = [];
  for (const task of routine.tasks) {
    for (const step of task.steps) {
      const verdicts = dailyVerdicts(step.id, inWindow);
      const aloneDays = verdicts.filter((v) => !v.helped).length;
      alone += aloneDays;
      observed += verdicts.length;
      steps.push({
        stepId: step.id,
        taskTitle: task.title,
        text: step.text,
        icon: step.icon,
        aloneDays,
        observedDays: verdicts.length,
        stuck: verdicts.length >= 3 && aloneDays <= verdicts.length / 2,
      });
    }
  }
  return { steps, days, alonePercent: observed ? Math.round((alone / observed) * 100) : 0 };
}

export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
