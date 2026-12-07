import { lastDays, localDate } from "./engine";
import { defaultRoutine } from "./i18n";
import type { AppState, Attempt, Lang } from "./types";

/** Test data only: four past days of an imaginary child, socks are the hard step. */
export function demoState(lang: Lang, prev: AppState): AppState {
  const routine = defaultRoutine(lang);
  const past = lastDays(localDate()).slice(0, 4);
  const hard: Record<string, number> = { "dress-4": 4, "dress-3": 1, "teeth-2": 2 };
  const attempts: Attempt[] = [];
  past.forEach((date, i) => {
    for (const task of routine.tasks)
      for (const step of task.steps)
        attempts.push({ stepId: step.id, date, helped: i < (hard[step.id] ?? 0), seconds: 8 + ((i * 7 + step.id.length) % 20) });
  });
  return { ...prev, lang, childName: "Айдар", routine, attempts };
}

export function emptyState(lang: Lang = "ru"): AppState {
  return { lang, childName: "", routine: defaultRoutine(lang), attempts: [], consent: false, ownedTemplates: {}, deviceId: crypto.randomUUID() };
}
