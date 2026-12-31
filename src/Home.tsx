import { useState } from "react";
import { AddWords } from "./AddWords";
import type { Scope } from "./App";
import { Bubbles } from "./Bubbles";
import type { Db } from "./claude";
import type { Item } from "./data/types";
import { ListenButton } from "./ListenButton";
import { testable } from "./question";
import { isDue, SESSION_SIZE, type Rec, type Recs } from "./schedule";
import { Sources } from "./Sources";
import type { SaveState } from "./store";
import type { Weak } from "./weak";

const SCOPES: [Scope, string][] = [["all", "Tất cả"], ["vocab", "Từ vựng"], ["grammar", "Kiến thức"], ["listening", "Luyện nghe"]];
const SAVE_TEXT: Record<SaveState, string> = {
  local: "Tiến độ lưu trên trình duyệt này.",
  synced: "Tiến độ đã đồng bộ với tài khoản của bạn.",
  error: "Chưa đồng bộ được. Tiến độ vẫn lưu trên trình duyệt này.",
};

export const waitText = (days: number) => (days <= 0 ? "Hôm nay" : days === 1 ? "Ngày mai" : `Sau ${days} ngày`);

export function Home({ items, allItems, recs, today, scope, setScope, onStart, save, saveState, weak, onStartWeak, canListen, builtInIds, db }: {
  items: Item[]; allItems: Item[]; recs: Recs; today: number; scope: Scope; setScope(s: Scope): void;
  onStart(): void; save(r: Recs): void; saveState: SaveState;
  weak: Weak[]; onStartWeak(): void; canListen: boolean; builtInIds: Set<string>; db: Db | null;
}) {
  const [adding, setAdding] = useState(false);
  const due = items.filter((i) => testable(i) && isDue(recs[i.id], today));
  const fresh = due.filter((i) => recs[i.id]?.due === undefined).length;
  const next = Math.min(...items.map((i) => recs[i.id]?.due ?? Infinity));
  const topics = [...new Set(items.map((i) => i.topic))];

  return (
    <div className="home">
      <header>
        <p className="brand">Daily Exam</p>
        <div className="scopes" role="group" aria-label="Phạm vi kiểm tra">
          {SCOPES.filter(([id]) => id !== "listening" || canListen).map(([id, label]) => (
            <button key={id} aria-pressed={scope === id} onClick={() => setScope(id)}>{label}</button>
          ))}
        </div>
        {due.length > 0 ? (
          <>
            <h1>{due.length} mục cần kiểm tra</h1>
            <p className="muted">
              {fresh === due.length ? "Tất cả đều là mục mới." : fresh ? `${due.length - fresh} mục đến hạn ôn, ${fresh} mục mới.` : "Tất cả đều đến hạn ôn."}
              {due.length > SESSION_SIZE && ` Mỗi lượt ${SESSION_SIZE} mục.`}
            </p>
            <button className="primary" onClick={onStart}>Bắt đầu kiểm tra</button>
          </>
        ) : (
          <>
            <h1>Hôm nay đã xong</h1>
            <p className="muted">Lượt ôn tiếp theo: {waitText(next - today).toLowerCase()}. Ôn sớm không đổi lịch của câu đúng.</p>
            <button className="secondary" onClick={onStart}>Ôn sớm {Math.min(SESSION_SIZE, items.length)} mục</button>
          </>
        )}
        <p className="small muted save">{SAVE_TEXT[saveState]}</p>
        <Sources builtInIds={builtInIds} items={allItems} recs={recs} save={save} db={db} />
      </header>

      <main>
        {weak.length > 0 && (
          <div className="weak">
            <div className="bar">
              <h2>Hay sai</h2>
              <button className="secondary" onClick={onStartWeak}>Kiểm tra riêng</button>
            </div>
            <ul>
              {weak.slice(0, 5).map((w) => (
                <li key={w.item.id}>
                  <p className="front">{w.item.front}</p>
                  <p className="muted">
                    Sai {w.fails}/{w.tries} lần.
                    {w.confusedWith ? ` Nhầm với “${w.confusedWith.front}”.` : w.rec.misses?.[0] && ` Lần gần nhất trả lời “${w.rec.misses[0].given}”, đáp án là “${w.rec.misses[0].answer}”.`}
                  </p>
                </li>
              ))}
            </ul>
            {weak.length > 5 && <p className="muted">Và {weak.length - 5} mục khác.</p>}
          </div>
        )}
        <div className="bar">
          <h2>Sổ tay</h2>
          <button className="secondary" onClick={() => setAdding(true)}>Thêm từ</button>
        </div>
        <p className="muted">Mỗi ô được tô là một bậc nhớ. Tô đủ 5 ô thì 35 ngày sau mới hỏi lại.</p>
        {topics.map((topic) => (
          <section key={topic}>
            <h3>{topic}</h3>
            {items.filter((i) => i.topic === topic).map((i) => (
              <Row key={i.id} item={i} rec={recs[i.id]} today={today} canListen={canListen} onDelete={() => save({ [i.id]: { at: Date.now(), deleted: true } })} />
            ))}
          </section>
        ))}
      </main>
      {adding && <AddWords existing={allItems.map((i) => i.id)} save={save} onClose={() => setAdding(false)} />}
    </div>
  );
}

function Row({ item, rec, today, canListen, onDelete }: { item: Item; rec?: Rec; today: number; canListen: boolean; onDelete(): void }) {
  return (
    <details>
      <summary>
        <span className="front">{item.front}</span>
        <span className="when small muted">{rec?.due === undefined ? "Mới" : waitText(rec.due - today)}</span>
        <Bubbles level={rec?.level ?? 0} />
      </summary>
      <div className="body">
        <p>{item.back}</p>
        {item.examples?.[0] && <p className="muted" lang="en">{item.examples[0].replace("___", item.front)}</p>}
        {item.note && <p className="muted">{item.note}</p>}
        {canListen && item.deck === "vocab" && <ListenButton item={item} />}
        {!testable(item) && <p className="error">Mục này chưa có câu hỏi nên chưa được kiểm tra.</p>}
        {item.custom && <button className="secondary" onClick={onDelete}>Xoá mục này</button>}
      </div>
    </details>
  );
}
