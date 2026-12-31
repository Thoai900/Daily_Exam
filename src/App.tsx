import { useMemo, useState } from "react";
import { grammar } from "./data/grammar";
import type { Deck, Item } from "./data/types";
import { vocab } from "./data/vocab";
import { Home } from "./Home";
import { dayOf, pickSession } from "./schedule";
import { Session } from "./Session";
import { useRecs } from "./store";

const builtIn = [...vocab, ...grammar];
const builtInIds = new Set(builtIn.map((i) => i.id));

export type Scope = "all" | Deck;

export function App() {
  const { recs, save, saveState } = useRecs();
  const [scope, setScope] = useState<Scope>("all");
  const [session, setSession] = useState<{ key: number; items: Item[] } | null>(null);
  const today = dayOf();

  const items = useMemo(() => {
    const custom = Object.entries(recs)
      .filter(([id, r]) => r.front && r.back && !r.deleted && !builtInIds.has(id))
      .map(([id, r]): Item => ({ id, deck: "vocab", topic: "Từ tự thêm", front: r.front!, back: r.back!, custom: true }));
    return [...vocab, ...custom, ...grammar];
  }, [recs]);
  const inScope = items.filter((i) => scope === "all" || i.deck === scope);

  const start = () => {
    setSession({ key: Date.now(), items: pickSession(inScope, recs, today) });
    window.scrollTo(0, 0);
  };

  return session ? (
    <Session key={session.key} items={session.items} pool={items} scope={inScope} recs={recs} save={save} onExit={() => setSession(null)} onAgain={start} />
  ) : (
    <Home items={inScope} allItems={items} recs={recs} today={today} scope={scope} setScope={setScope} onStart={start} save={save} saveState={saveState} />
  );
}
