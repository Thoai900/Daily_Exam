import type { Item } from "./data/types";
import type { Rec, Recs } from "./schedule";

export interface Weak { item: Item; rec: Rec; tries: number; fails: number; confusedWith?: Item }

/** Mục từng sai và chưa nhớ lại tới bậc 3, sai nhiều nhất ở đầu. */
export function weakItems(items: Item[], recs: Recs): Weak[] {
  return items.flatMap((item): Weak[] => {
    const rec = recs[item.id];
    // Bản ghi cũ chưa đếm số lần sai: bậc 0 mà đã hỏi nghĩa là lần gần nhất sai.
    const fails = rec?.fails ?? (rec?.level === 0 && rec.seen ? 1 : 0);
    if (!rec || !fails || (rec.level ?? 0) >= 3) return [];
    const given = rec.misses?.[0]?.given;
    const confusedWith = given && item.deck === "vocab" ? items.find((i) => i.deck === "vocab" && i.id !== item.id && (i.front === given || i.back === given)) : undefined;
    return [{ item, rec, fails, tries: Math.max(rec.tries ?? 0, fails), confusedWith }];
  }).sort((a, b) => b.fails - a.fails || (a.rec.level ?? 0) - (b.rec.level ?? 0) || b.rec.at - a.rec.at);
}
