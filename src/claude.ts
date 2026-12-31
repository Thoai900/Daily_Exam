import { useEffect, useState } from "react";
import type { Rec } from "./schedule";

interface Snapshot { docs: { id: string; data(): Rec }[]; metadata: { fromCache: boolean } }
export interface Db {
  collection(path: string): { onSnapshot(next: (s: Snapshot) => void, error: () => void): () => void };
  doc(path: string): { get(): Promise<{ data(): any }>; set(rec: Rec): Promise<void> };
}
type Voice = "buttery" | "airy" | "glassy" | "rounded";
interface Capabilities {
  db: Db;
  user: { id(): Promise<string | null> };
  mcp: { callTool(server: string, tool: string, input: object, options?: object): Promise<{ payload?: any }> };
  sample: { json<T>(prompt: string, options?: object): Promise<T> };
  tts: {
    speak(lines: { text: string; voice: Voice; gapBeforeMs?: number }[], options: { rate: number; language: string }): Promise<unknown>;
    stop(): Promise<void>;
  };
}
declare global { interface Window { claude?: { use(name: string): Promise<any> } } }

/** Tính năng chỉ có khi app chạy trên claude.ai; nơi khác trả về null. */
export const use = async <K extends keyof Capabilities>(name: K): Promise<Capabilities[K] | null> =>
  (await window.claude?.use(name)) ?? null;

export function useCapability<K extends keyof Capabilities>(name: K) {
  const [value, setValue] = useState<{ cap: Capabilities[K] | null }>({ cap: null });
  useEffect(() => { use(name).then((cap) => setValue({ cap }), () => {}); }, [name]);
  return value.cap;
}
