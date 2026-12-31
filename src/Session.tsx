import { useEffect, useMemo, useRef, useState } from "react";
import type { Item } from "./data/types";
import { waitText } from "./Home";
import { Island } from "./Island";
import { buildQuestion, isCorrect } from "./question";
import { dayOf, grade, isDue, type Recs } from "./schedule";

const LETTERS = "ABCD";

export function Session({ items, pool, scope, recs, save, onExit, onAgain }: {
  items: Item[]; pool: Item[]; scope: Item[]; recs: Recs; save(r: Recs): void; onExit(): void; onAgain(): void;
}) {
  // Câu sai được xếp lại cuối hàng cho tới khi trả lời đúng.
  const [queue, setQueue] = useState(() => items.map((item) => ({ item, retry: false })));
  const [index, setIndex] = useState(0);
  const [given, setGiven] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [peek, setPeek] = useState(false);
  const [missed, setMissed] = useState<Item[]>([]);
  const nextButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const task = queue[index];
  // Chỉ dựng câu hỏi khi sang câu mới, không dựng lại khi tiến độ được lưu.
  const question = useMemo(() => {
    if (!task) return null;
    const rec = recs[task.item.id];
    return buildQuestion(task.item, pool, rec?.level ?? 0, rec?.seen ?? 0);
  }, [index]);

  const answered = given !== null;
  const correct = answered && !!question && isCorrect(given, question.answer);
  const done = queue.length ? items.length - new Set(queue.slice(index + (correct ? 1 : 0)).map((t) => t.item.id)).size : 0;
  const finished = !task;
  const today = dayOf();
  const moreDue = scope.some((i) => isDue(recs[i.id], today));

  const answer = (value: string) => {
    if (answered || !task || !question || !value.trim()) return;
    const ok = isCorrect(value, question.answer);
    setGiven(value);
    setPeek(false);
    const rec = recs[task.item.id];
    if (!task.retry) save({ [task.item.id]: grade(rec, ok, today) });
    else save({ [task.item.id]: { ...rec, at: Date.now(), seen: (rec?.seen ?? 0) + 1 } });
    if (!ok) {
      if (!task.retry) setMissed((m) => [...m, task.item]);
      setQueue((q) => [...q, { item: task.item, retry: true }]);
    }
  };
  const next = () => {
    setGiven(null);
    setDraft("");
    setIndex((i) => i + 1);
    window.scrollTo(0, 0);
  };

  useEffect(() => { if (answered) nextButton.current?.focus({ preventScroll: true }); }, [answered]);
  useEffect(() => { if (index > 0) heading.current?.focus({ preventScroll: true }); }, [index]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPeek(false);
      if (question?.kind !== "choice" || answered || e.ctrlKey || e.metaKey || e.altKey) return;
      const i = "1234".includes(e.key) ? "1234".indexOf(e.key) : LETTERS.indexOf(e.key.toUpperCase());
      if (i >= 0 && question.options[i]) answer(question.options[i]);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  const due = task && recs[task.item.id]?.due;
  const again = due === undefined ? "" : `Gặp lại: ${waitText(due - today).toLowerCase()}`;
  const result = correct
    ? { title: "Đúng", line: task?.retry ? `Đã sửa được. ${again}` : again }
    : { title: "Chưa đúng", line: "Câu này sẽ quay lại cuối lượt" };
  const firstTry = items.length - missed.length;
  const summary = { title: "Xong lượt này", line: `${firstTry}/${items.length} mục đúng ngay lần đầu` };
  const view = finished ? "done" : answered ? `answer-${index}` : peek ? "peek" : null;

  return (
    <div className="session">
      <Island done={done} total={items.length} view={view} onToggle={answered || finished ? undefined : () => setPeek((p) => !p)}>
        {view === "peek" ? (
          <>
            <strong>Còn {items.length - done} mục</strong>
            <button className="island-exit" onClick={onExit}>Dừng, giữ tiến độ đã làm</button>
          </>
        ) : (
          <>
            <strong className={answered && !correct ? "bad" : answered ? "good" : ""}>{(finished ? summary : result).title}</strong>
            <p>{(finished ? summary : result).line}</p>
          </>
        )}
      </Island>
      <p role="status" className="sr-only">
        {finished ? `${summary.title}. ${summary.line}` : answered ? `${result.title}. Đáp án: ${question!.answer}` : ""}
      </p>

      {finished ? (
        <main>
          <h1 ref={heading} tabIndex={-1}>{missed.length ? "Cần nhớ lại" : "Không sai mục nào"}</h1>
          {missed.length > 0 && <p className="muted">Các mục này quay về đầu lịch và đến hạn vào ngày mai.</p>}
          {missed.map((i) => (
            <div key={i.id} className="missed">
              <p className="front">{i.front}</p>
              <p className="muted">{i.back}</p>
            </div>
          ))}
          <div className="actions">
            <button className={moreDue ? "secondary" : "primary"} onClick={onExit}>Về sổ tay</button>
            {moreDue && <button className="primary" onClick={onAgain}>Kiểm tra tiếp</button>}
          </div>
        </main>
      ) : (
        <main>
          <p className="muted">{question!.ask}</p>
          <h1 ref={heading} tabIndex={-1} className={question!.prompt.length > 32 ? "long" : ""}>
            {question!.prompt.split("___").flatMap((part, i) => (i ? [<span key={i} className="blank" role="img" aria-label="chỗ trống" />, part] : [part]))}
          </h1>

          {question!.kind === "choice" ? (
            <div className="options" role="group" aria-label="Đáp án">
              {question!.options.map((o, i) => {
                const state = !answered ? "" : o === question!.answer ? "right" : o === given ? "wrong" : "off";
                return (
                  <button key={`${index}-${o}`} className={`option ${state}`} disabled={answered} onClick={() => answer(o)}>
                    <span className="bubble" aria-hidden>{LETTERS[i]}</span>
                    <span>{o}</span>
                    {state === "right" && <span className="tag">Đáp án</span>}
                    {state === "wrong" && <span className="tag">Bạn chọn</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); answer(draft); }}>
              <label htmlFor="typed">{question!.hint}</label>
              <input id="typed" key={index} value={draft} onChange={(e) => setDraft(e.target.value)} readOnly={answered} autoFocus
                className={!answered ? "" : correct ? "right" : "wrong"} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
              {!answered && <button className="primary" disabled={!draft.trim()}>Trả lời</button>}
            </form>
          )}

          {answered && (
            <div className="explain">
              <p className="front">{task.item.front}</p>
              <p>{task.item.back}</p>
              {task.item.example && question!.kind === "choice" && <p className="muted" lang="en">{task.item.example.replace("___", task.item.front)}</p>}
              {task.item.note && <p className="muted">{task.item.note}</p>}
              <div className="next"><button ref={nextButton} className="primary" onClick={next}>Tiếp tục</button></div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
