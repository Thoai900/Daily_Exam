import { useEffect, useMemo, useState } from "react";
import { grammar } from "./data/grammar";
import { listening } from "./data/listening";
import type { Deck, Item } from "./data/types";
import { vocab } from "./data/vocab";
import { Home } from "./Home";
import { testable, withExtras } from "./question";
import { dayOf, pickSession, SESSION_SIZE, shuffle } from "./schedule";
import { Session } from "./Session";
import { canSpeak } from "./speech";
import { useRecs } from "./store";
import { weakItems } from "./weak";

const builtIn = [...vocab, ...grammar, ...listening];
const builtInIds = new Set(builtIn.map((i) => i.id));

export type Scope = "all" | Deck;

export function App() {
  const { recs, save, saveState, db } = useRecs();
  const [scope, setScope] = useState<Scope>("all");
  const [session, setSession] = useState<{ key: number; items: Item[] } | null>(null);
  const [canListen, setCanListen] = useState(false);
  const today = dayOf();

  useEffect(() => { canSpeak().then(setCanListen); }, []);

  const items = useMemo(() => {
    const custom = Object.entries(recs)
      .filter(([id, r]) => r.front && r.back && !r.deleted && !builtInIds.has(id))
      .map(([id, r]): Item => ({ id, deck: r.deck ?? "vocab", topic: r.topic ?? "Từ mới thêm", front: r.front!, back: r.back!, custom: true }));
    const of = (deck: Deck) => custom.filter((i) => i.deck === deck);
    return [...vocab, ...of("vocab"), ...grammar, ...of("grammar"), ...(canListen ? listening : [])].map((i) => withExtras(i, recs[i.id]));
  }, [recs, canListen]);
  const inScope = items.filter((i) => scope === "all" || i.deck === scope);

  const weak = weakItems(inScope, recs);

  const open = (list: Item[]) => {
    setSession({ key: Date.now(), items: list });
    window.scrollTo(0, 0);
  };
  const start = () => open(pickSession(inScope.filter(testable), recs, today));
  /** Kèm cả từ hay bị nhầm để phân biệt hai bên. */
  const startWeak = () => open(shuffle([...new Set(weak.flatMap((w) => (w.confusedWith ? [w.item, w.confusedWith] : [w.item])))].filter(testable).slice(0, SESSION_SIZE)));

  return session ? (
    <Session key={session.key} items={session.items} pool={items} scope={inScope} recs={recs} save={save} canListen={canListen} onExit={() => setSession(null)} onAgain={start} />
  ) : (
    <Home items={inScope} allItems={items} recs={recs} today={today} scope={scope} setScope={setScope} onStart={start} save={save} saveState={saveState}
      weak={weak} onStartWeak={startWeak} canListen={canListen} builtInIds={builtInIds} db={db} />
  );
}
