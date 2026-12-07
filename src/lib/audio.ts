import { dbGet, dbSet, dbDel } from "./db";

/** Play mom's recording for a step; fall back to browser speech (RU only) if none. Returns false if nothing played. */
export async function playStep(stepId: string, text: string, lang: string): Promise<boolean> {
  const blob = await dbGet<Blob>("audio", stepId);
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    a.onended = () => URL.revokeObjectURL(url);
    await a.play().catch(() => {});
    return true;
  }
  if (lang === "ru" && "speechSynthesis" in window) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ru-RU";
    u.rate = 0.85;
    speechSynthesis.speak(u);
    return true;
  }
  return false;
}

export const hasRecording = async (stepId: string) => Boolean(await dbGet<Blob>("audio", stepId));
export const saveRecording = (stepId: string, blob: Blob) => dbSet("audio", stepId, blob);
export const deleteRecording = (stepId: string) => dbDel("audio", stepId);
