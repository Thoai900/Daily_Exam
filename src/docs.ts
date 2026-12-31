import { wordId, type Pair } from "./importWords";

/** Bản ghi nhớ những dòng kiến thức trong Docs đã xử lý. */
export const DOCS_KEY = "meta-docs";

/** Bảng từ vựng dạng Markdown do kết nối Google Drive trả về → các cặp từ, nghĩa. */
export function parseDocTable(markdown: string): Pair[] {
  const clean = (cell: string) =>
    cell.replace(/<br\s*\/?>/gi, "; ").replace(/\\+[-•]\s*/g, "; ").replace(/\\|\*\*/g, "")
      .split(";").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean).join("; ");
  return markdown.split("\n").filter((l) => l.trim().startsWith("|")).flatMap((l) => {
    const [front, back] = l.trim().slice(1).split(/(?<!\\)\|/).map(clean);
    if (!front || !back || /^:?-+:?$/.test(front)) return [];
    const id = wordId(front);
    return id === "v-" ? [] : [{ id, front, back }];
  });
}

/** Mã ngắn của một dòng, chỉ tính chữ và số để đổi định dạng không bị coi là nội dung mới. */
export function lineKey(line: string): string {
  const s = line.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  if (s.length < 3) return "";
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

export const newLines = (text: string, known: Set<string>) =>
  text.split("\n").map((l) => l.replace(/\\/g, "").trim()).filter((l) => { const k = lineKey(l); return k && !known.has(k); });
