"use client";

import { useCallback, useEffect, useState } from "react";
import { dbClear, dbGet, dbSet } from "@/lib/db";
import { demoState, emptyState } from "@/lib/demo";
import { dict } from "@/lib/i18n";
import { cloudEnabled } from "@/lib/cloud";
import type { AppState } from "@/lib/types";
import { Builder } from "./Builder";
import { ChildMode } from "./ChildMode";
import { ReportView } from "./ReportView";
import { Specialist } from "./Specialist";
import { Button } from "./ui";

export type Screen = "home" | "builder" | "child" | "report" | "specialist";
export type Update = (fn: (s: AppState) => AppState) => void;

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [screen, setScreen] = useState<Screen>("home");

  useEffect(() => {
    dbGet<AppState>("kv", "state").then((s) => setState(s ? { ...emptyState(s.lang), ...s } : emptyState()));
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js");
      // Files loaded before the worker took control are not in its cache yet: add them, so the first offline start works.
      navigator.serviceWorker.ready.then(() => {
        const urls = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(location.origin + "/_next/static/"));
        caches.open("qadam-v1").then((c) => c.addAll(urls)).catch(() => {});
      });
    }
  }, []);

  const update: Update = useCallback((fn) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      dbSet("kv", "state", next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (state) document.documentElement.lang = state.lang === "kz" ? "kk" : "ru";
  }, [state?.lang]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!state) return <div className="grid min-h-dvh place-items-center text-teal">Qadam…</div>;
  const t = dict[state.lang];
  const home = () => setScreen("home");

  if (screen === "child") return <ChildMode state={state} update={update} t={t} onExit={home} />;

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 py-6">
      {screen === "home" && (
        <>
          <div className="mb-6 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-4xl font-extrabold text-teal">👣 Qadam</h1>
              <p className="mt-1 text-lg text-ink/80">{t.tagline}</p>
            </div>
            <Button variant="soft" onClick={() => update((s) => ({ ...s, lang: s.lang === "ru" ? "kz" : "ru" }))}>
              {t.lang}
            </Button>
          </div>
          <nav className="grid gap-4">
            <RoleCard icon="👩" title={t.parent} hint={t.parentHint} onClick={() => setScreen("builder")} />
            <RoleCard icon="🧒" title={t.child} hint={t.childHint} onClick={() => setScreen("child")} accent />
            <RoleCard icon="📊" title={t.report} hint={t.reportHint} onClick={() => setScreen("report")} />
            <RoleCard icon="🧑‍⚕️" title={t.specialist} hint={t.specialistHint} onClick={() => setScreen("specialist")} />
          </nav>
          <p className="mt-6 text-sm text-ink/70">🔒 {t.safety}</p>
          {!cloudEnabled && <p className="mt-2 text-sm text-ink/60">{t.cloudOff}</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="soft" title={t.demoHint} onClick={() => update((s) => demoState(s.lang, s))}>
              {t.demo}
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!confirm(t.resetConfirm)) return;
                await dbClear("audio");
                update((s) => emptyState(s.lang));
              }}
            >
              {t.reset}
            </Button>
          </div>
        </>
      )}
      {screen === "builder" && <Builder state={state} update={update} t={t} onBack={home} onStart={() => setScreen("child")} />}
      {screen === "report" && <ReportView state={state} update={update} t={t} onBack={home} />}
      {screen === "specialist" && <Specialist state={state} update={update} t={t} onBack={home} />}
    </main>
  );
}

function RoleCard({ icon, title, hint, onClick, accent }: { icon: string; title: string; hint: string; onClick: () => void; accent?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex min-h-24 items-center gap-4 rounded-3xl p-5 text-left shadow-sm ring-1 ring-black/5 transition-transform active:scale-[0.99] focus-visible:outline focus-visible:outline-3 focus-visible:outline-orange ${accent ? "bg-teal text-white" : "bg-white"}`}
    >
      <span className="text-5xl" aria-hidden>
        {icon}
      </span>
      <span>
        <span className={`block text-xl font-bold ${accent ? "" : "text-teal"}`}>{title}</span>
        <span className={`block ${accent ? "text-white/85" : "text-ink/70"}`}>{hint}</span>
      </span>
    </button>
  );
}
