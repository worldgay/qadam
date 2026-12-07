"use client";

import { useEffect, useMemo, useState } from "react";
import { buildReport, localDate } from "@/lib/engine";
import { cloudEnabled, sendSummary, toSummary } from "@/lib/cloud";
import type { Dict } from "@/lib/i18n";
import type { AppState } from "@/lib/types";
import type { Update } from "./App";
import { Card, Header } from "./ui";

export function ReportView({ state, update, t, onBack }: { state: AppState; update: Update; t: Dict; onBack: () => void }) {
  const report = useMemo(() => buildReport(state.routine, state.attempts, localDate()), [state.routine, state.attempts]);
  const [status, setStatus] = useState("");
  const hasData = report.steps.some((s) => s.observedDays > 0);
  const canShare = cloudEnabled && Boolean(state.templateCode);

  // Sync the aggregated summary (never raw attempts, never audio) when consent is on.
  useEffect(() => {
    if (!canShare || !state.consent || !hasData) return;
    sendSummary(state.templateCode!, state.deviceId, state.childName.trim() || "—", toSummary(report))
      .then(() => setStatus(t.sent))
      .catch(() => setStatus(t.sendFail));
  }, [canShare, state.consent, report]); // eslint-disable-line react-hooks/exhaustive-deps

  const byTask = state.routine.tasks.map((task) => ({ task, steps: report.steps.filter((s) => task.steps.some((x) => x.id === s.stepId)) }));

  return (
    <>
      <Header title={`${t.report}${state.childName ? ": " + state.childName : ""}`} onBack={onBack} backLabel={t.back} />
      {!hasData ? (
        <Card>
          <p className="text-lg">{t.noData}</p>
        </Card>
      ) : (
        <>
          <Card className="mb-4 flex items-center gap-4">
            <span className="text-5xl font-extrabold text-teal">{report.alonePercent}%</span>
            <span className="text-lg text-ink/80">
              {t.alone}
              <br />
              <span className="text-sm text-ink/60">{t.week}</span>
            </span>
          </Card>
          <div className="grid gap-4">
            {byTask.map(({ task, steps }) => (
              <Card key={task.id}>
                <h2 className="mb-3 text-xl font-bold text-teal">
                  {task.icon} {task.title}
                </h2>
                <ul className="grid gap-3">
                  {steps.map((s) => (
                    <li key={s.stepId}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-lg">
                          {s.icon} {s.text}
                        </span>
                        <span className="text-sm whitespace-nowrap text-ink/70">
                          {t.daysAlone.replace("{a}", String(s.aloneDays)).replace("{o}", String(s.observedDays))}
                        </span>
                      </div>
                      <div className="mt-1 h-3 overflow-hidden rounded-full bg-mist" role="img" aria-label={`${s.aloneDays}/${s.observedDays}`}>
                        <div className={`h-full rounded-full ${s.stuck ? "bg-orange" : "bg-mint"}`} style={{ width: `${s.observedDays ? (s.aloneDays / s.observedDays) * 100 : 0}%` }} />
                      </div>
                      {s.stuck && <p className="mt-1 text-sm font-semibold text-coral">⚠ {t.stuck}</p>}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </>
      )}
      {canShare && (
        <Card className="mt-4">
          <label className="flex items-start gap-3 text-lg">
            <input type="checkbox" className="mt-1 size-6 accent-teal" checked={state.consent} onChange={(e) => update((s) => ({ ...s, consent: e.target.checked }))} />
            <span>{t.consent}</span>
          </label>
          {status && state.consent && <p className="mt-2 text-sm text-ink/70">{status}</p>}
        </Card>
      )}
    </>
  );
}
