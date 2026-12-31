import { useEffect, useMemo, useRef, useState } from "react";
import type { Item } from "./data/types";
import { waitText } from "./Home";
import { Island } from "./Island";
import { ListenButton } from "./ListenButton";
import { buildQuestion, isCorrect, LETTERS } from "./question";
import { dayOf, grade, isDue, type Rec, type Recs } from "./schedule";
import { speak, stopSpeaking } from "./speech";

const KEEP_MISSES = 3;
const distinct = (tasks: { item: Item }[]) => new Set(tasks.map((t) => t.item.id)).size;

export function Session({ items, pool, scope, recs, save, canListen, onExit, onAgain }: {
  items: Item[]; pool: Item[]; scope: Item[]; recs: Recs; save(r: Recs): void; canListen: boolean; onExit(): void; onAgain(): void;
}) {
  // Câu sai được xếp lại cuối hàng cho tới khi trả lời đúng.
  const [queue, setQueue] = useState(() => items.map((item) => ({ item, retry: false })));
  const [index, setIndex] = useState(0);
  const [given, setGiven] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [peek, setPeek] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const beforeAnswer = useRef<Rec | undefined>(undefined);
  const [missed, setMissed] = useState<Item[]>([]);
  const nextButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const task = queue[index];
  // Chỉ dựng câu hỏi khi sang câu mới, không dựng lại khi tiến độ được lưu.
  const question = useMemo(() => {
    if (!task) return null;
    const rec = recs[task.item.id];
    return buildQuestion(task.item, pool, rec?.level ?? 0, rec?.seen ?? 0, canListen && !muted);
  }, [index, muted]);

  const answered = given !== null;
  const correct = answered && !!question && isCorrect(given, question.answer);
  const total = distinct(queue);
  const done = total - distinct(queue.slice(index + (correct ? 1 : 0)));
  const finished = !task;
  const today = dayOf();
  const moreDue = scope.some((i) => isDue(recs[i.id], today));

  const answer = (value: string) => {
    if (answered || !task || !question || !value.trim()) return;
    const ok = isCorrect(value, question.answer);
    setGiven(value);
    setPeek(false);
    const rec = recs[task.item.id];
    beforeAnswer.current = rec;
    if (!task.retry) {
      const graded = grade(rec, ok, today);
      const miss = { at: graded.at, prompt: question.prompt, given: value.trim(), answer: question.answer };
      save({ [task.item.id]: ok ? graded : { ...graded, misses: [miss, ...(rec?.misses ?? [])].slice(0, KEEP_MISSES) } });
    } else save({ [task.item.id]: { ...rec, at: Date.now(), seen: (rec?.seen ?? 0) + 1 } });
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

  /** Câu sai: bỏ câu đó, trả lại điểm như trước khi trả lời, sang câu kế tiếp. */
  const report = () => {
    const old = beforeAnswer.current;
    save({ [task.item.id]: { ...old, at: Date.now(), hidden: [...(old?.hidden ?? []), question!.source!] } });
    setQueue((q) => q.filter((t, i) => i <= index || t.item.id !== task.item.id));
    if (!task.retry) setMissed((m) => m.filter((i) => i.id !== task.item.id));
    next();
  };

  const play = (rate = 1) => {
    if (!question?.audio) return;
    setAudioError(false);
    speak(question.audio, rate).catch(() => setAudioError(true));
  };
  /** Không nghe được lúc này: bỏ các bài nghe còn lại, câu nghe rồi gõ thành câu đọc. */
  const mute = () => {
    const rest = queue.filter((t, i) => i < index || t.item.deck !== "listening");
    stopSpeaking();
    if (!rest.length) return onExit();
    setQueue(rest);
    setMuted(true);
  };
  useEffect(() => {
    play();
    return () => { stopSpeaking(); };
  }, [question]);

  useEffect(() => { if (answered) nextButton.current?.focus({ preventScroll: true }); }, [answered]);
  useEffect(() => { if (index > 0) heading.current?.focus({ preventScroll: true }); }, [index]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && peek) { e.preventDefault(); setPeek(false); }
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
  const firstTry = total - missed.length;
  const summary = { title: "Xong lượt này", line: `${firstTry}/${total} mục đúng ngay lần đầu` };
  const view = finished ? "done" : answered ? `answer-${index}` : peek ? "peek" : null;

  return (
    <div className="session">
      <Island done={done} total={total} view={view} onToggle={answered || finished ? undefined : () => setPeek((p) => !p)}>
        {view === "peek" ? (
          <>
            <strong>Còn {total - done} mục</strong>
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
          <h1 ref={heading} tabIndex={-1} className={question!.prompt.length > 20 ? "long" : ""}>
            {question!.kind === "choice" && question!.hideText && !answered ? "Câu hỏi và ba câu đáp" : question!.prompt.split("___").flatMap((part, i) => (i ? [<span key={i} className="blank" role="img" aria-label="chỗ trống" />, part] : [part]))}
          </h1>

          {question!.audio && (
            <div className="audio">
              <button className="secondary" onClick={() => play()}>Nghe lại</button>
              <button className="secondary" onClick={() => play(0.75)}>Nghe chậm</button>
              {!answered && <button className="link" onClick={mute}>Bỏ phần nghe lượt này</button>}
              {audioError && <p className="error" role="alert">Chưa phát được âm thanh. Bấm “Nghe lại” để thử lần nữa.</p>}
            </div>
          )}

          {question!.kind === "choice" ? (
            <div className="options" role="group" aria-label="Đáp án">
              {question!.options.map((o, i) => {
                const state = !answered ? "" : o === question!.answer ? "right" : o === given ? "wrong" : "off";
                return (
                  <button key={`${index}-${o}`} className={`option ${state}`} disabled={answered} onClick={() => answer(o)}>
                    <span className="bubble" aria-hidden>{LETTERS[i]}</span>
                    <span className={question!.kind === "choice" && question!.hideText && !answered ? "sr-only" : ""}>{question!.kind === "choice" && question!.hideText && !answered ? `Đáp án ${LETTERS[i]}` : o}</span>
                    {state === "right" && <span className="tag">Đáp án</span>}
                    {state === "wrong" && <span className="tag">Bạn chọn</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); answer(draft); }}>
              <label htmlFor="typed">{question!.hint ?? "Từ còn thiếu"}</label>
              <input id="typed" key={index} value={draft} onChange={(e) => setDraft(e.target.value)} readOnly={answered} autoFocus
                className={!answered ? "" : correct ? "right" : "wrong"} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
              {!answered && <button className="primary" disabled={!draft.trim()}>Trả lời</button>}
            </form>
          )}

          {answered && (
            <div className="explain">
              <p className="front">{task.item.front}</p>
              <p>{task.item.back}</p>
              {task.item.examples?.[0] && question!.kind === "choice" && <p className="muted" lang="en">{task.item.examples[0].replace("___", task.item.front)}</p>}
              {question!.kind === "choice" && question!.audio && !question!.hideText && (
                <div className="muted" lang="en">{question!.audio.map((l, i) => <p key={i}>{question!.audio!.some((x) => x.who) && (l.who ? "B: " : "A: ")}{l.text}</p>)}</div>
              )}
              {task.item.note && <p className="muted">{task.item.note}</p>}
              <div className="extras">
                {canListen && !muted && task.item.deck === "vocab" && <ListenButton item={task.item} />}
                {question!.source && <button className="link" onClick={report}>Báo câu này sai</button>}
              </div>
              <div className="next"><button ref={nextButton} className="primary" onClick={next}>Tiếp tục</button></div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
