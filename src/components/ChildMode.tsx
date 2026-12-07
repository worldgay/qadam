"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { playStep } from "@/lib/audio";
import { baseLevel, currentLevel, localDate, wasHelped } from "@/lib/engine";
import type { Dict } from "@/lib/i18n";
import type { AppState, Level } from "@/lib/types";
import type { Update } from "./App";

type Phase = "step" | "praise" | "end";

export function ChildMode({ state, update, t, onExit }: { state: AppState; update: Update; t: Dict; onExit: () => void }) {
  const flat = useMemo(() => state.routine.tasks.flatMap((task) => task.steps.map((step) => ({ task, step }))), [state.routine]);
  const [idx, setIdx] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [adultHelped, setAdultHelped] = useState(false);
  const [stars, setStars] = useState(0);
  const [phase, setPhase] = useState<Phase>(flat.length ? "step" : "end");
  const [sound, setSound] = useState(true);
  // Base level is fixed when the step starts, so today's attempts don't shift it mid-run.
  const base = useMemo<Level>(() => (flat[idx] ? baseLevel(flat[idx].step.id, state.attempts) : 1), [idx, flat]); // eslint-disable-line react-hooks/exhaustive-deps
  const level: Level = adultHelped ? 3 : currentLevel(base, seconds);
  const current = flat[idx];

  useEffect(() => {
    if (phase !== "step") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase, idx]);

  // Voice prompt: whenever the level reaches 2+ for this step (start, escalation, adult help).
  useEffect(() => {
    if (phase === "step" && current && level >= 2 && sound) playStep(current.step.id, current.step.text, state.lang);
  }, [level, idx, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  function done() {
    if (!current) return;
    update((s) => ({
      ...s,
      attempts: [...s.attempts, { stepId: current.step.id, date: localDate(), helped: wasHelped(base, level, adultHelped), seconds }],
    }));
    setStars((n) => n + 1);
    setPhase("praise");
    setTimeout(() => {
      setSeconds(0);
      setAdultHelped(false);
      if (idx + 1 >= flat.length) setPhase("end");
      else {
        setIdx(idx + 1);
        setPhase("step");
      }
    }, 1300);
  }

  const taskSteps = current ? current.task.steps : [];
  const posInTask = current ? taskSteps.findIndex((s) => s.id === current.step.id) : 0;

  return (
    <main className="relative flex min-h-dvh flex-col items-center bg-calm px-4 pb-8 pt-4 select-none">
      <div className="flex w-full max-w-xl items-center justify-between">
        <ExitButton label={t.holdToExit} onExit={onExit} />
        <div className="flex items-center gap-2">
          <span className="sr-only">level {level}</span>
          {[1, 2, 3].map((l) => (
            <span key={l} aria-hidden className={`size-2 rounded-full ${l <= level ? "bg-orange" : "bg-black/10"}`} />
          ))}
          <button className="ml-2 grid size-12 place-items-center rounded-full bg-white text-xl" onClick={() => setSound(!sound)} aria-label={t.sound} aria-pressed={sound}>
            {sound ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      {phase === "end" ? (
        <section className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
          <div className="text-8xl" aria-hidden>
            🌟
          </div>
          <h1 className="text-3xl font-bold text-teal">{t.allDone}</h1>
          <Stars n={stars} />
          <button
            className="min-h-16 rounded-3xl bg-teal px-10 text-xl font-bold text-white"
            onClick={() => {
              setIdx(0);
              setStars(0);
              setSeconds(0);
              setPhase(flat.length ? "step" : "end");
            }}
          >
            {t.again}
          </button>
        </section>
      ) : (
        current && (
          <section className="flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 text-center" aria-live="polite">
            <p className="text-lg text-ink/70">
              {current.task.icon} {current.task.title} · {t.step} {posInTask + 1} {t.of} {taskSteps.length}
            </p>
            <div className="flex gap-2" aria-hidden>
              {taskSteps.map((s, i) => (
                <span key={s.id} className={`size-4 rounded-full ${i <= posInTask ? "bg-mint" : "bg-white"}`} />
              ))}
            </div>
            <div
              className={`grid size-64 place-items-center rounded-full bg-white shadow-sm sm:size-72 ${level === 3 ? "nudge ring-8 ring-orange/50" : ""}`}
            >
              <span className="text-[8rem] leading-none sm:text-[9rem]" aria-hidden>
                {phase === "praise" ? "⭐" : current.step.icon}
              </span>
            </div>
            <h1 className="min-h-10 text-3xl font-bold text-teal">{phase === "praise" ? t.great : current.step.text}</h1>
            <button
              onClick={done}
              disabled={phase !== "step"}
              className={`min-h-20 w-full max-w-sm rounded-[2rem] bg-mint text-3xl font-bold text-white shadow-md active:scale-[0.98] disabled:opacity-60 ${level === 3 ? "breathe" : ""}`}
            >
              ✓ {t.done}
            </button>
            <Stars n={stars} />
          </section>
        )
      )}

      {phase === "step" && (
        <button
          onClick={() => setAdultHelped(true)}
          className="absolute bottom-3 right-3 min-h-12 rounded-2xl px-4 text-sm text-ink/50 hover:bg-white"
          aria-label={t.help}
        >
          🤝 {t.help}
        </button>
      )}
    </main>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <div className="flex min-h-8 flex-wrap justify-center gap-1 text-2xl" aria-label={`⭐ ${n}`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i}>⭐</span>
      ))}
    </div>
  );
}

/** Adult-only exit: hold 2 seconds, so a child doesn't leave by accident. */
function ExitButton({ label, onExit }: { label: string; onExit: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [holding, setHolding] = useState(false);
  const startHold = () => {
    setHolding(true);
    timer.current = setTimeout(onExit, 2000);
  };
  const cancel = () => {
    setHolding(false);
    if (timer.current) clearTimeout(timer.current);
  };
  return (
    <button
      onPointerDown={startHold}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onKeyDown={(e) => e.key === "Enter" && onExit()}
      onContextMenu={(e) => e.preventDefault()}
      title={label}
      aria-label={label}
      className={`min-h-12 rounded-2xl px-4 text-sm transition-colors ${holding ? "bg-orange/30 text-teal" : "text-ink/40"}`}
    >
      ✕ {holding ? label : ""}
    </button>
  );
}
