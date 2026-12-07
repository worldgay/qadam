"use client";

import { useEffect, useRef, useState } from "react";
import { deleteRecording, hasRecording, playStep, saveRecording } from "@/lib/audio";
import type { Dict } from "@/lib/i18n";

export function Voice({ stepId, text, lang, t }: { stepId: string; text: string; lang: string; t: Dict }) {
  const [has, setHas] = useState(false);
  const [rec, setRec] = useState(false);
  const mr = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    hasRecording(stepId).then(setHas);
  }, [stepId]);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        await saveRecording(stepId, new Blob(chunks, { type: r.mimeType }));
        setHas(true);
      };
      r.start();
      mr.current = r;
      setRec(true);
    } catch {
      alert("🎤 ✕");
    }
  }

  function stop() {
    mr.current?.stop();
    setRec(false);
  }

  const btn = "grid size-12 place-items-center rounded-full text-xl focus-visible:outline focus-visible:outline-3 focus-visible:outline-orange";
  return (
    <div className="flex items-center gap-1">
      {rec ? (
        <button className={`${btn} animate-pulse bg-coral text-white`} onClick={stop} aria-label={t.stop}>
          ■
        </button>
      ) : (
        <button className={`${btn} ${has ? "bg-mint/20" : "bg-orange/20"}`} onClick={start} aria-label={t.record} title={t.record}>
          🎤
        </button>
      )}
      {has && !rec && (
        <>
          <button className={`${btn} bg-mist`} onClick={() => playStep(stepId, text, lang)} aria-label={t.play} title={t.play}>
            ▶
          </button>
          <button
            className={`${btn} text-coral`}
            onClick={async () => {
              await deleteRecording(stepId);
              setHas(false);
            }}
            aria-label={t.del}
          >
            ✕
          </button>
        </>
      )}
    </div>
  );
}
