export type Lang = "ru" | "kz";

export type Step = {
  id: string;
  icon: string;
  text: string;
};

export type Task = {
  id: string;
  icon: string;
  title: string;
  steps: Step[];
};

export type Routine = {
  title: string;
  tasks: Task[];
};

/** Prompt level: 1 = picture, 2 = picture + voice, 3 = picture + voice + animation. */
export type Level = 1 | 2 | 3;

export type Attempt = {
  stepId: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  /** True if the prompt had to be escalated or an adult helped. */
  helped: boolean;
  seconds: number;
};

export type AppState = {
  lang: Lang;
  childName: string;
  routine: Routine;
  attempts: Attempt[];
  /** Code of the specialist template this routine came from. */
  templateCode?: string;
  /** Mom agreed to share the aggregated summary with the specialist. */
  consent: boolean;
  /** Specialist side: templates created on this device, code -> owner key. */
  ownedTemplates: Record<string, string>;
  /** Random id so a family can update its own summary; not linked to a person. */
  deviceId: string;
};
