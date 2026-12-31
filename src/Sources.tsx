import { useEffect, useRef, useState } from "react";
import { writeQuestions, writeRules } from "./author";
import { useCapability, type Db } from "./claude";
import type { Item } from "./data/types";
import { grammarBaseline } from "./data/docsBaseline";
import { vocabAliases } from "./data/vocab";
import { DOCS_KEY, lineKey, newLines, parseDocTable } from "./docs";
import { wordId } from "./importWords";
import { needsMore } from "./question";
import type { Recs } from "./schedule";

const BATCH = 6;

const DRIVE_ERRORS: Record<string, string> = {
  server_not_connected: "Chưa có kết nối Google Drive. Thêm trong Cài đặt của Claude, mục Connectors.",
  needs_reauth: "Kết nối Google Drive đã hết hạn. Kết nối lại trong Cài đặt của Claude, mục Connectors.",
  not_granted: "App chưa được phép đọc Google Drive.",
  consent_required: "App chưa được phép đọc Google Drive.",
  tool_error: "Google Drive không mở được file. Kiểm tra file còn tồn tại không.",
};
const CLAUDE_ERRORS: Record<string, string> = {
  not_granted: "App chưa được phép dùng Claude.",
  rate_limited: "Đã chạm giới hạn sử dụng Claude. Thử lại sau.",
  invalid_json: "Claude trả lời không đúng định dạng. Bấm lại để thử lần nữa.",
};
const errorText = (table: Record<string, string>, e: unknown, fallback: string) => table[(e as { code?: string })?.code ?? ""] ?? fallback;

/** Đọc hai file Google Docs và soạn thêm câu hỏi. Chỉ hiện khi app chạy trên claude.ai. */
export function Sources({ builtInIds, items, recs, save, db }: {
  builtInIds: Set<string>; items: Item[]; recs: Recs; save(r: Recs): void; db: Db | null;
}) {
  const mcp = useCapability("mcp");
  const sample = useCapability("sample");
  const [docs, setDocs] = useState<{ state: "idle" | "reading" | "done" | "error"; text: string }>({ state: "idle", text: "" });
  const [grammarDoc, setGrammarDoc] = useState("");
  const [busy, setBusy] = useState<"rules" | "questions" | null>(null);
  const [message, setMessage] = useState("");
  const recsNow = useRef(recs);
  recsNow.current = recs;

  const read = async () => {
    setDocs({ state: "reading", text: "Đang đọc Google Docs…" });
    try {
      const ids = (await db!.doc("config/docs").get()).data();
      if (!ids?.vocab || !ids?.grammar) return setDocs({ state: "error", text: "Chưa khai báo file Google Docs." });
      const [vocab, grammar] = await Promise.all([ids.vocab, ids.grammar].map(async (fileId: string) => {
        const { payload } = await mcp!.callTool("Google Drive", "read_file_content", { fileId }, { cache: { refresh: true } });
        const text = typeof payload === "string" ? payload : payload?.fileContent;
        if (typeof text !== "string") throw { code: "tool_error" };
        return text;
      }));

      const at = Date.now();
      const changes: Recs = {};
      let added = 0;
      for (const { id: rawId, front, back } of parseDocTable(vocab)) {
        const id = vocabAliases[rawId] ?? rawId;
        const old = recsNow.current[id];
        // Từ đã xoá trong app thì không thêm lại; từ tự thêm bằng tay thì giữ nghĩa đã gõ.
        if (builtInIds.has(id) || old?.deleted || changes[id]) continue;
        if (!old?.front) { changes[id] = { ...old, at, front, back, fromDocs: true }; added++; }
        else if (old.fromDocs && old.back !== back) changes[id] = { ...old, at, back };
      }
      if (Object.keys(changes).length) save(changes);
      setGrammarDoc(grammar);
      const time = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
      setDocs({ state: "done", text: `Đã đọc Google Docs lúc ${time}. ${added ? `Thêm ${added} từ mới.` : "Không có từ mới."}` });
    } catch (e) {
      setDocs({ state: "error", text: errorText(DRIVE_ERRORS, e, "Chưa đọc được Google Docs. Thử lại sau.") });
    }
  };

  // Chờ tiến độ tải xong rồi mới đọc, để không thêm lại từ đã có trên máy khác.
  const ready = !!mcp && !!db;
  useEffect(() => { if (ready) read(); }, [ready]);

  const known = new Set([...grammarBaseline, ...(recs[DOCS_KEY]?.lines ?? [])]);
  const fresh = newLines(grammarDoc, known);
  const hungry = items.filter((i) => needsMore(i, recs[i.id])).sort((a, b) => (recs[a.id]?.due ?? Infinity) - (recs[b.id]?.due ?? Infinity));

  const run = async (kind: "rules" | "questions", job: () => Promise<string>) => {
    setBusy(kind);
    setMessage("");
    try { setMessage(await job()); } catch (e) { setMessage(errorText(CLAUDE_ERRORS, e, "Chưa soạn được. Thử lại sau.")); }
    setBusy(null);
  };
  const ask = <T,>(prompt: string) => sample!.json<T>(prompt, { cache: false });

  const addRules = () => run("rules", async () => {
    const { rules, failed } = await writeRules(ask, grammarDoc, fresh, items.filter((i) => i.deck === "grammar"));
    const at = Date.now();
    const changes: Recs = {};
    for (const r of rules) {
      const base = "g-" + wordId(r.front).slice(2);
      let id = base;
      for (let n = 2; builtInIds.has(id) || recsNow.current[id] || changes[id]; n++) id = `${base}-${n}`;
      changes[id] = { at, deck: "grammar", topic: r.topic, front: r.front, back: r.back, questions: r.questions, fromDocs: true };
    }
    if (!failed) changes[DOCS_KEY] = { at, lines: [...(recsNow.current[DOCS_KEY]?.lines ?? []), ...fresh.map(lineKey)] };
    save(changes);
    if (failed) return `Thêm ${rules.length} quy tắc. ${failed} quy tắc chưa có câu hỏi đạt kiểm định, bấm lại để soạn tiếp.`;
    return rules.length ? `Đã thêm ${rules.length} quy tắc.` : "Các dòng này không chứa quy tắc mới.";
  });

  const addQuestions = () => run("questions", async () => {
    const batch = hungry.slice(0, BATCH);
    const extras = await writeQuestions(ask, batch);
    const at = Date.now();
    const changes: Recs = {};
    let count = 0;
    for (const [id, extra] of Object.entries(extras)) {
      const old = recsNow.current[id];
      changes[id] = {
        ...old, at,
        ...(extra.questions && { questions: [...(old?.questions ?? []), ...extra.questions] }),
        ...(extra.examples && { examples: [...(old?.examples ?? []), ...extra.examples] }),
      };
      count += (extra.questions?.length ?? 0) + (extra.examples?.length ?? 0);
    }
    save(changes);
    return count ? `Đã soạn ${count} câu cho ${Object.keys(extras).length} mục.` : "Không câu nào đạt kiểm định. Bấm lại để soạn câu khác.";
  });

  if (!mcp && !sample) return null;
  return (
    <div className="sources">
      {ready && (
        <div>
          <p className={docs.state === "error" ? "error" : "muted"} role="status">{docs.text}</p>
          <button className="link" disabled={docs.state === "reading"} onClick={read}>Đọc lại Docs</button>
        </div>
      )}
      {sample && db && fresh.length > 0 && (
        <div>
          <p>File “Kiến thức” có {fresh.length} dòng mới.</p>
          <button className="link" disabled={!!busy} onClick={addRules}>{busy === "rules" ? "Đang soạn, có thể mất vài phút…" : "Soạn thành mục kiểm tra"}</button>
        </div>
      )}
      {sample && db && hungry.length > 0 && (
        <div>
          <p>{hungry.length} mục cần thêm câu hỏi.</p>
          <button className="link" disabled={!!busy} onClick={addQuestions}>{busy === "questions" ? "Đang soạn, có thể mất vài phút…" : `Soạn câu mới cho ${Math.min(BATCH, hungry.length)} mục`}</button>
        </div>
      )}
      <p role="status" className="muted">{message}</p>
    </div>
  );
}
