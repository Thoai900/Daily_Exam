import { useEffect, useRef, useState } from "react";
import { parseWords, tableToText } from "./importWords";
import type { Recs } from "./schedule";

export function AddWords({ existing, save, onClose }: { existing: string[]; save(r: Recs): void; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const { words, invalid, duplicate } = parseWords(text, new Set(existing));

  useEffect(() => dialog.current?.showModal(), []);

  const submit = () => {
    const at = Date.now();
    save(Object.fromEntries(words.map(({ id, front, back }) => [id, { at, front, back }])));
    onClose();
  };

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="add-title">
      <h2 id="add-title">Thêm từ</h2>
      <label htmlFor="add-text" className="muted">
        Dán bảng từ Google Docs, hoặc gõ mỗi dòng một từ theo dạng: từ = nghĩa
      </label>
      <textarea
        id="add-text" rows={8} value={text} placeholder={"invoice = hoá đơn\nshipment = lô hàng"}
        onChange={(e) => setText(e.target.value)}
        onPaste={(e) => {
          const table = tableToText(e.clipboardData.getData("text/html"));
          if (table === null) return;
          e.preventDefault();
          setText((t) => (t.trim() ? `${t.trimEnd()}\n${table}` : table));
        }}
      />
      <div className="small muted" aria-live="polite">
        {duplicate > 0 && <p>Bỏ qua {duplicate} từ đã có trong sổ tay.</p>}
        {invalid.length > 0 && <p className="error">Chưa tách được nghĩa: {invalid.slice(0, 3).join(" · ")}{invalid.length > 3 && ` và ${invalid.length - 3} dòng khác`}</p>}
      </div>
      <div className="actions">
        <button className="secondary" onClick={onClose}>Huỷ</button>
        <button className="primary" disabled={!words.length} onClick={submit}>{words.length ? `Thêm ${words.length} từ` : "Thêm từ"}</button>
      </div>
    </dialog>
  );
}
