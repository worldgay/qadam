"use client";

import { useState } from "react";
import { cloudEnabled, getTemplate } from "@/lib/cloud";
import { ICONS, type Dict } from "@/lib/i18n";
import type { AppState, Task } from "@/lib/types";
import type { Update } from "./App";
import { Button, Card, Header, fieldInput, fieldLabel } from "./ui";
import { Voice } from "./Voice";

const move = <T,>(arr: T[], i: number, d: number) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const a = [...arr];
  [a[i], a[j]] = [a[j], a[i]];
  return a;
};
// Small icon command in a step row: full 48px target.
const stepBtn = "grid size-12 place-items-center rounded-full hover:bg-white";
const id = () => crypto.randomUUID().slice(0, 8);

export function Builder({ state, update, t, onBack, onStart }: { state: AppState; update: Update; t: Dict; onBack: () => void; onStart: () => void }) {
  const tasks = state.routine.tasks;
  const setTasks = (fn: (tasks: Task[]) => Task[]) => update((s) => ({ ...s, routine: { ...s.routine, tasks: fn(s.routine.tasks) } }));
  const setTask = (taskId: string, fn: (task: Task) => Task) => setTasks((ts) => ts.map((x) => (x.id === taskId ? fn(x) : x)));
  const [adding, setAdding] = useState<string | null>(null); // task id, or "task" for a new task

  return (
    <>
      <Header title={`${t.routine}: ${state.routine.title}`} onBack={onBack} backLabel={t.back} />

      <Card className="mb-4">
        <label className={fieldLabel} htmlFor="child">
          {t.childName}
        </label>
        <input
          id="child"
          value={state.childName}
          maxLength={40}
          onChange={(e) => update((s) => ({ ...s, childName: e.target.value }))}
          className={fieldInput}
        />
      </Card>

      <ConnectCode state={state} update={update} t={t} />

      <div className="grid gap-4">
        {tasks.map((task, ti) => (
          <Card key={task.id}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-3xl" aria-hidden>
                {task.icon}
              </span>
              <input
                value={task.title}
                aria-label={t.taskTitle}
                onChange={(e) => setTask(task.id, (x) => ({ ...x, title: e.target.value }))}
                className="min-h-12 w-0 min-w-0 flex-1 basis-40 rounded-xl px-2 text-xl font-bold hover:bg-mist/50"
              />
              <div className="ml-auto flex">
                <Button variant="ghost" className="px-3" aria-label={t.up} onClick={() => setTasks((ts) => move(ts, ti, -1))}>
                  ↑
                </Button>
                <Button variant="ghost" className="px-3" aria-label={t.down} onClick={() => setTasks((ts) => move(ts, ti, 1))}>
                  ↓
                </Button>
                <Button variant="danger" className="px-3" aria-label={t.del} onClick={() => setTasks((ts) => ts.filter((x) => x.id !== task.id))}>
                  ✕
                </Button>
              </div>
            </div>
            <ol className="grid gap-2">
              {task.steps.map((step, si) => (
                <li key={step.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-mist/60 p-2">
                  <span className="w-8 text-center text-2xl" aria-hidden>
                    {step.icon}
                  </span>
                  <input
                    value={step.text}
                    aria-label={t.stepText}
                    onChange={(e) => setTask(task.id, (x) => ({ ...x, steps: x.steps.map((s) => (s.id === step.id ? { ...s, text: e.target.value } : s)) }))}
                    className="min-h-12 w-0 min-w-0 flex-1 basis-24 rounded-xl bg-transparent px-1 text-base hover:bg-white"
                  />
                  <div className="ml-auto flex items-center gap-1">
                    <Voice stepId={step.id} text={step.text} lang={state.lang} t={t} />
                    <button className={`${stepBtn} text-teal`} aria-label={t.up} onClick={() => setTask(task.id, (x) => ({ ...x, steps: move(x.steps, si, -1) }))}>
                      ▲
                    </button>
                    <button className={`${stepBtn} text-teal`} aria-label={t.down} onClick={() => setTask(task.id, (x) => ({ ...x, steps: move(x.steps, si, 1) }))}>
                      ▼
                    </button>
                    <button className={`${stepBtn} text-coral`} aria-label={t.del} onClick={() => setTask(task.id, (x) => ({ ...x, steps: x.steps.filter((s) => s.id !== step.id) }))}>
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ol>
            {adding === task.id ? (
              <AddForm
                t={t}
                label={t.stepText}
                onCancel={() => setAdding(null)}
                onAdd={(icon, text) => {
                  setTask(task.id, (x) => ({ ...x, steps: [...x.steps, { id: id(), icon, text }] }));
                  setAdding(null);
                }}
              />
            ) : (
              <Button variant="soft" className="mt-3 w-full border-2 border-dashed border-line" onClick={() => setAdding(task.id)}>
                {t.addStep}
              </Button>
            )}
          </Card>
        ))}
      </div>

      <div className="mt-4">
        {adding === "task" ? (
          <Card>
            <AddForm
              t={t}
              label={t.taskTitle}
              onCancel={() => setAdding(null)}
              onAdd={(icon, title) => {
                setTasks((ts) => [...ts, { id: id(), icon, title, steps: [] }]);
                setAdding(null);
              }}
            />
          </Card>
        ) : (
          <Button variant="soft" className="w-full" onClick={() => setAdding("task")}>
            {t.addTask}
          </Button>
        )}
      </div>

      <Button className="sticky bottom-4 mt-6 w-full text-lg shadow-lg" onClick={onStart}>
        ▶ {t.startChild}
      </Button>
    </>
  );
}

function AddForm({ t, label, onAdd, onCancel }: { t: Dict; label: string; onAdd: (icon: string, text: string) => void; onCancel: () => void }) {
  const [icon, setIcon] = useState(ICONS[0]);
  const [text, setText] = useState("");
  return (
    <form
      className="mt-3 grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onAdd(icon, text.trim());
      }}
    >
      <p className="font-semibold">{t.pickIcon}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-1">
        {ICONS.map((ic) => (
          <button
            type="button"
            key={ic}
            onClick={() => setIcon(ic)}
            aria-pressed={icon === ic}
            className={`grid aspect-square place-items-center rounded-xl text-2xl ${icon === ic ? "bg-white ring-3 ring-teal" : "bg-mist/60"}`}
          >
            {ic}
          </button>
        ))}
      </div>
      <label>
        <span className={fieldLabel}>{label}</span>
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={60} className={fieldInput} />
      </label>
      <div className="flex gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.cancel}
        </Button>
        <Button type="submit" disabled={!text.trim()} className="flex-1">
          {t.add}
        </Button>
      </div>
    </form>
  );
}

function ConnectCode({ state, update, t }: { state: AppState; update: Update; t: Dict }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!cloudEnabled) return null;
  return (
    <Card className="mb-4">
      {state.templateCode && (
        <p className="mb-2 text-mint">
          ✓ {t.connected}: <b>{state.templateCode}</b>
        </p>
      )}
      <label className={fieldLabel} htmlFor="code">
        {t.code}
      </label>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setMsg("");
          setBusy(true);
          try {
            const tpl = await getTemplate(code);
            if (!tpl) return setMsg(t.notFound);
            if (!confirm(t.replaceConfirm)) return;
            update((s) => ({ ...s, routine: tpl.routine, templateCode: code.trim().toUpperCase() }));
            setCode("");
          } catch {
            setMsg(t.offline);
          } finally {
            setBusy(false);
          }
        }}
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          id="code"
          maxLength={6}
          autoComplete="off"
          className={`${fieldInput} flex-1 uppercase tracking-widest`}
        />
        <Button type="submit" variant="soft" disabled={busy || code.trim().length < 6}>
          {busy ? t.loading + "…" : t.connect}
        </Button>
      </form>
      {msg && <p className="mt-2 text-coral">{msg}</p>}
    </Card>
  );
}
