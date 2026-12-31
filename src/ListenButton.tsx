import { useState } from "react";
import type { Item } from "./data/types";
import { speak } from "./speech";

/** Đọc từ, rồi câu ví dụ nếu có. */
export function ListenButton({ item }: { item: Item }) {
  const [failed, setFailed] = useState(false);
  const word = item.front.replace(/\+/g, "").replace(/\//g, ",").replace(/…/g, ",").replace(/V-ing/g, "").trim();
  const lines = [word, ...(item.examples?.slice(0, 1).map((e) => e.replace("___", item.front)) ?? [])];
  return (
    <button className="link" onClick={() => { setFailed(false); speak(lines.map((text) => ({ who: 0, text }))).catch(() => setFailed(true)); }}>
      {failed ? "Chưa phát được, thử lại" : "Nghe phát âm"}
    </button>
  );
}
