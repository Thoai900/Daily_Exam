import { useEffect, useRef, useState } from "react";
import type { Rec, Recs } from "./schedule";

const KEY = "daily-exam:v1";

export const merge = (a: Recs, b: Recs): Recs => {
  const out = { ...a };
  for (const [id, rec] of Object.entries(b)) if (!out[id] || rec.at > out[id].at) out[id] = rec;
  return out;
};

function readLocal(): Recs {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; }
}

interface Snapshot { docs: { id: string; data(): Rec }[]; metadata: { fromCache: boolean } }
interface Db {
  collection(path: string): { onSnapshot(next: (s: Snapshot) => void, error: () => void): () => void };
  doc(path: string): { set(rec: Rec): Promise<void> };
}
declare global { interface Window { claude?: { use(name: string): Promise<any> } } }

/** Kho riêng của người xem khi app chạy trên claude.ai. Chạy nơi khác thì không có. */
async function openRemote() {
  const [db, user] = await Promise.all([window.claude?.use("db"), window.claude?.use("user")]) as [Db | null, { id(): Promise<string> } | null];
  const id = db && user && (await user.id());
  return id ? { db: db!, path: `data/users/${id}` } : null;
}

export type SaveState = "local" | "synced" | "error";

/** localStorage ghi tức thì; kho trên claude.ai đồng bộ giữa các máy, bản mới hơn thắng. */
export function useRecs() {
  const [recs, setRecs] = useState(readLocal);
  const [saveState, setSaveState] = useState<SaveState>("local");
  const latest = useRef(recs);
  const remote = useRef<Awaited<ReturnType<typeof openRemote>>>(null);
  const queue = useRef(Promise.resolve());

  const apply = (next: Recs) => {
    latest.current = next;
    setRecs(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* chế độ riêng tư */ }
  };

  const push = (changes: Recs) => {
    const r = remote.current;
    if (!r) return;
    for (const [id, rec] of Object.entries(changes)) {
      queue.current = queue.current
        .then(() => r.db.doc(`${r.path}/${id}`).set(rec))
        .then(() => setSaveState("synced"), () => setSaveState("error"));
    }
  };

  useEffect(() => {
    let stop = () => {};
    let gone = false;
    openRemote().then((r) => {
      if (!r || gone) return;
      stop = r.db.collection(r.path).onSnapshot((snap) => {
        const theirs: Recs = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
        const all = merge(theirs, latest.current);
        apply(all);
        // Chỉ ghi lên sau khi kho đã trả lời thật, tránh đè bản mới hơn từ máy khác.
        if (snap.metadata.fromCache || remote.current) return;
        remote.current = r;
        setSaveState("synced");
        push(Object.fromEntries(Object.entries(all).filter(([id, rec]) => rec !== theirs[id])));
      }, () => setSaveState("error"));
    }).catch(() => setSaveState("error"));
    return () => { gone = true; stop(); };
  }, []);

  const save = (changes: Recs) => {
    apply({ ...latest.current, ...changes });
    push(changes);
  };
  return { recs, save, saveState };
}
