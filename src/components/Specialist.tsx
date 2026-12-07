"use client";

import { useCallback, useEffect, useState } from "react";
import { cloudEnabled, createTemplate, getSummaries, type Summary } from "@/lib/cloud";
import type { Dict } from "@/lib/i18n";
import type { AppState } from "@/lib/types";
import type { Update } from "./App";
import { Button, Card, Header, fieldInput, fieldLabel } from "./ui";

type Row = { nick: string; payload: Summary; updated_at: string };

export function Specialist({ state, update, t, onBack }: { state: AppState; update: Update; t: Dict; onBack: () => void }) {
  const [title, setTitle] = useState(state.routine.title);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const codes = Object.keys(state.ownedTemplates);

  if (!cloudEnabled)
    return (
      <>
        <Header title={t.specialist} onBack={onBack} backLabel={t.back} />
        <Card>{t.cloudOff}</Card>
      </>
    );

  return (
    <>
      <Header title={t.specialist} onBack={onBack} backLabel={t.back} />
      <Card className="mb-4">
        <h2 className="mb-2 text-xl font-bold">{t.newTemplate}</h2>
        <p className="mb-3 text-muted">
          {state.routine.tasks.map((x) => x.icon + " " + x.title).join(" · ")}
        </p>
        <label className={fieldLabel} htmlFor="tpl-title">
          {t.templateTitle}
        </label>
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            setErr("");
            setBusy(true);
            try {
              const r = await createTemplate(title.trim(), state.routine);
              update((s) => ({ ...s, ownedTemplates: { ...s.ownedTemplates, [r.code]: r.owner_key } }));
            } catch {
              setErr(t.offline);
            } finally {
              setBusy(false);
            }
          }}
        >
          <input id="tpl-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={`${fieldInput} flex-1`} />
          <Button type="submit" disabled={busy || !title.trim()}>
            {busy ? t.loading + "…" : t.create}
          </Button>
        </form>
        {err && <p className="mt-2 text-coral">{err}</p>}
      </Card>

      {codes.length > 0 && <h2 className="mb-3 text-xl font-bold">{t.yourCodes}</h2>}
      <div className="grid gap-4">
        {codes.reverse().map((code) => (
          <TemplateCard key={code} code={code} ownerKey={state.ownedTemplates[code]} t={t} />
        ))}
      </div>
    </>
  );
}

function TemplateCard({ code, ownerKey, t }: { code: string; ownerKey: string; t: Dict }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => {
    getSummaries(code, ownerKey)
      .then((r) => {
        setErr("");
        setRows(r);
      })
      .catch(() => setErr(t.offline));
  }, [code, ownerKey, t.offline]);
  useEffect(load, [load]);

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{t.giveCode}</p>
          <p className="font-mono text-3xl font-bold tracking-[0.3em]">{code}</p>
        </div>
        <Button variant="soft" onClick={load}>
          {t.refresh}
        </Button>
      </div>
      <h3 className="mt-4 mb-2 font-semibold">{t.summaries}</h3>
      {err && <p className="text-coral">{err}</p>}
      {!rows && !err && <div className="h-20 animate-pulse rounded-2xl bg-mist/60 motion-reduce:animate-none" role="status" aria-label={t.loading} />}
      {rows && rows.length === 0 && <p className="text-muted">{t.noSummaries}</p>}
      <ul className="grid gap-3">
        {rows?.map((r) => (
          <li key={r.nick + r.updated_at} className="rounded-2xl bg-mist/60 p-3">
            <div className="flex items-baseline justify-between">
              <span className="text-lg font-bold">{r.nick}</span>
              <span className="text-2xl font-extrabold">{r.payload.alonePercent}%</span>
            </div>
            <p className="text-sm text-muted">
              {t.alone} · {new Date(r.updated_at).toLocaleDateString()}
            </p>
            {r.payload.steps.filter((s) => s.stuck).length > 0 && (
              <p className="mt-1 text-coral">
                ⚠ {t.stuck}:{" "}
                {r.payload.steps
                  .filter((s) => s.stuck)
                  .map((s) => `${s.icon} ${s.text} (${s.aloneDays}/${s.observedDays})`)
                  .join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
