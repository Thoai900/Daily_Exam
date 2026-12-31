import type { Choice, Deck, Item } from "./data/types";

/** Mọi thứ cần lưu về một mục. `at` quyết định bản nào mới hơn khi đồng bộ. */
export interface Rec {
  at: number;
  /** Số bậc nhớ, 0–5. */
  level?: number;
  /** Ngày đến hạn, tính bằng số ngày từ mốc. Không có = mục mới. */
  due?: number;
  seen?: number;
  /** Số lần trả lời và số lần sai, chỉ tính lần đầu trong mỗi lượt. */
  tries?: number;
  fails?: number;
  /** Các lần sai gần nhất, mới nhất ở đầu. */
  misses?: Miss[];

  /** Chỉ có ở mục tự thêm hoặc lấy từ Docs. */
  front?: string;
  back?: string;
  deck?: Deck;
  topic?: string;
  fromDocs?: boolean;
  deleted?: boolean;

  /** Câu do Claude soạn thêm, và câu đã bị báo sai. */
  questions?: Choice[];
  examples?: string[];
  hidden?: string[];

  /** Chỉ có ở bản ghi DOCS_KEY: mã các dòng kiến thức trong Docs đã xử lý. */
  lines?: string[];
}
export interface Miss { at: number; prompt: string; given: string; answer: string }
export type Recs = Record<string, Rec>;

export const MAX_LEVEL = 5;
/** Số ngày chờ sau khi đạt bậc 1, 2, 3, 4, 5. */
const WAIT = [1, 3, 7, 16, 35];
export const SESSION_SIZE = 12;

/** Số thứ tự ngày theo giờ địa phương. */
export const dayOf = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

export const isDue = (rec: Rec | undefined, today: number) => rec?.due === undefined || rec.due <= today;

/** Đúng khi đến hạn: lên một bậc. Đúng khi ôn sớm: giữ lịch. Sai: về bậc 0, mai gặp lại. */
export function grade(rec: Rec | undefined, correct: boolean, today: number, at = Date.now()): Rec {
  const base = { ...rec, at, seen: (rec?.seen ?? 0) + 1, tries: (rec?.tries ?? 0) + 1, fails: (rec?.fails ?? 0) + (correct ? 0 : 1) };
  if (!correct) return { ...base, level: 0, due: today + 1 };
  if (!isDue(rec, today)) return base;
  const level = Math.min((rec?.level ?? 0) + 1, MAX_LEVEL);
  return { ...base, level, due: today + WAIT[level - 1] };
}

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Quá hạn lâu nhất trước, rồi tới mục mới. Không còn mục đến hạn thì lấy mục yếu nhất. */
export function pickSession(items: Item[], recs: Recs, today: number): Item[] {
  const due = items.filter((i) => isDue(recs[i.id], today));
  const pool = due.length
    ? shuffle(due).sort((a, b) => (recs[a.id]?.due ?? Infinity) - (recs[b.id]?.due ?? Infinity) || 0)
    : shuffle(items).sort((a, b) => (recs[a.id]?.level ?? 0) - (recs[b.id]?.level ?? 0));
  return shuffle(pool.slice(0, SESSION_SIZE));
}
