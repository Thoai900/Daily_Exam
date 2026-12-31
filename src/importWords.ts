export interface Pair { id: string; front: string; back: string }

export const wordId = (front: string) =>
  "v-" + front.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-|-$/g, "");

/** Bảng dán từ Google Docs → mỗi hàng một dòng "từ = nghĩa". Không có bảng thì trả null. */
export function tableToText(html: string): string | null {
  const rows = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("tr")];
  if (!rows.length) return null;
  const cell = (c: Element) => {
    c.querySelectorAll("br,p,li").forEach((e) => e.append("; "));
    return (c.textContent ?? "").split(";").map((s) => s.replace(/\s+/g, " ").replace(/^\s*[-–•]\s*/, "").trim()).filter(Boolean).join("; ");
  };
  return rows.map((r) => [...r.cells].slice(0, 2).map(cell)).filter((c) => c.some(Boolean)).map((c) => c.join(" = ")).join("\n");
}

/** Mỗi dòng: từ, dấu ngăn (tab, =, :, hoặc " - "), nghĩa. */
export function parseWords(text: string, existing: Set<string>) {
  const words: Pair[] = [];
  const invalid: string[] = [];
  let duplicate = 0;
  const seen = new Set(existing);
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^(.+?)(?:\t+|\s*[=:]\s*|\s+[-–]\s+)(.+)$/);
    const id = m && wordId(m[1]);
    if (!m || !id || id === "v-") invalid.push(line);
    else if (seen.has(id)) duplicate++;
    else {
      seen.add(id);
      words.push({ id, front: m[1].trim(), back: m[2].trim() });
    }
  }
  return { words, invalid, duplicate };
}
