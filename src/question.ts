import type { Item } from "./data/types";
import { shuffle } from "./schedule";

export type Question =
  | { kind: "choice"; ask: string; prompt: string; options: string[]; answer: string }
  | { kind: "type"; ask: string; prompt: string; hint: string; answer: string };

/** Mẫu có ký hiệu như "look forward to + V-ing" không bắt gõ lại. */
const typeable = (front: string) => /^[a-z][a-z' -]*$/i.test(front) && front.split(" ").length <= 3;

export const isCorrect = (given: string, answer: string) => {
  const norm = (s: string) => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  return norm(given) === norm(answer);
};

/** Từ càng nhớ chắc thì câu càng khó: chọn nghĩa → chọn từ → tự gõ. */
export function buildQuestion(item: Item, pool: Item[], level: number, seen: number): Question {
  if (item.questions) {
    const c = item.questions[seen % item.questions.length];
    const ask = c.prompt.includes("___") ? "Chọn từ điền vào chỗ trống" : "Chọn câu trả lời phù hợp";
    return { kind: "choice", ask, prompt: c.prompt, options: shuffle(c.options), answer: c.options[0] };
  }
  if (level >= 2 && typeable(item.front)) {
    return {
      kind: "type", ask: "Gõ từ tiếng Anh", hint: item.back, answer: item.front,
      prompt: item.example ?? `${item.front[0]}…`,
    };
  }
  const side = level === 0 ? "back" : "front";
  const answer = item[side];
  const others = new Set(pool.filter((i) => i.deck === "vocab" && !i.questions && i.id !== item.id).map((i) => i[side]));
  others.delete(answer);
  return {
    kind: "choice", answer,
    ask: level === 0 ? "Chọn nghĩa đúng" : "Chọn từ tiếng Anh",
    prompt: level === 0 ? item.front : item.back,
    options: shuffle([answer, ...shuffle([...others]).slice(0, 3)]),
  };
}
