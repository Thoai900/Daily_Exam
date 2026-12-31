import type { Item, Line } from "./data/types";
import { shuffle, type Rec } from "./schedule";

export const LETTERS = "ABCD";

interface Common {
  ask: string; prompt: string; answer: string;
  /** Có thì câu này phải nghe. */
  audio?: Line[];
  /** Câu gốc trong dữ liệu, dùng khi người học báo câu sai. */
  source?: string;
}
export type Question = Common & (
  | { kind: "choice"; options: string[]; /** Giấu chữ tới khi trả lời xong. */ hideText?: boolean }
  | { kind: "type"; hint?: string }
);

/** Mẫu có ký hiệu như "look forward to + V-ing" không bắt gõ lại. */
export const typeable = (front: string) => /^[a-z][a-z' -]*$/i.test(front) && front.split(" ").length <= 3;

const norm = (s: string) => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
export const isCorrect = (given: string, answer: string) => norm(given) === norm(answer);

/** Quy tắc và bài nghe chỉ kiểm tra được khi còn ít nhất một câu hỏi. */
export const testable = (item: Item) => item.deck === "vocab" || !!item.questions?.length;

/** Gộp nội dung có sẵn với câu Claude soạn thêm, bỏ câu đã báo sai. */
export function withExtras(item: Item, rec?: Rec): Item {
  if (!rec?.questions && !rec?.examples && !rec?.hidden) return item;
  const ok = (s: string) => !rec.hidden?.includes(s);
  return {
    ...item,
    questions: [...(item.questions ?? []), ...(rec.questions ?? [])].filter((q) => ok(q.prompt)),
    examples: [...(item.examples ?? []), ...(rec.examples ?? [])].filter(ok),
  };
}

/** Đã hỏi hết các câu hiện có, nên soạn câu mới. */
export function needsMore(item: Item, rec?: Rec): boolean {
  const seen = rec?.seen ?? 0;
  if (item.questions?.some((q) => q.audio)) return false;
  // Từ đơn có hai lượt chọn nghĩa, chọn từ trước khi dùng tới câu ví dụ.
  if (item.deck === "vocab" && !item.questions?.length && typeable(item.front)) return !item.examples?.length || seen >= item.examples.length + 2;
  return seen >= (item.questions?.length ?? 0);
}

/** Từ càng nhớ chắc thì câu càng khó: chọn nghĩa → chọn từ → gõ từ → nghe rồi gõ. */
export function buildQuestion(item: Item, pool: Item[], level: number, seen: number, canListen: boolean): Question {
  if (item.questions?.length) {
    const c = item.questions[seen % item.questions.length];
    const options = shuffle(c.options);
    const base = { kind: "choice", prompt: c.prompt, options, answer: c.options[0], source: c.prompt } as const;
    if (item.deck === "listening") {
      return c.audio
        ? { ...base, ask: "Nghe rồi trả lời câu hỏi", audio: c.audio }
        : { ...base, ask: "Nghe rồi chọn câu đáp phù hợp", hideText: true, audio: [{ who: 0, text: c.prompt }, ...options.map((o, i): Line => ({ who: 1, text: `${LETTERS[i]}. ${o}` }))] };
    }
    return { ...base, ask: c.prompt.includes("___") ? "Chọn từ điền vào chỗ trống" : "Chọn câu trả lời phù hợp" };
  }
  if (level >= 2 && typeable(item.front)) {
    const n = item.examples?.length ?? 0;
    const example = n ? item.examples![Math.max(0, seen - 2) % n] : undefined;
    const base = { kind: "type", answer: item.front, source: example, prompt: example ?? `${item.front[0]}…` } as const;
    if (canListen && level >= 3 && example) {
      return { ...base, ask: "Nghe rồi gõ từ còn thiếu", audio: [{ who: 0, text: example.replace("___", item.front) }] };
    }
    return { ...base, ask: "Gõ từ tiếng Anh", hint: item.back };
  }
  const side = level === 0 ? "back" : "front";
  const answer = item[side];
  const others = new Set(pool.filter((i) => i.deck === "vocab" && !i.questions?.length && i.id !== item.id).map((i) => i[side]));
  others.delete(answer);
  return {
    kind: "choice", answer,
    ask: level === 0 ? "Chọn nghĩa đúng" : "Chọn từ tiếng Anh",
    prompt: level === 0 ? item.front : item.back,
    options: shuffle([answer, ...shuffle([...others]).slice(0, 3)]),
  };
}
