import { describe, expect, it } from "vitest";
import { grammar } from "./data/grammar";
import { vocab } from "./data/vocab";
import { parseWords } from "./importWords";
import { buildQuestion, isCorrect } from "./question";
import { grade, isDue, pickSession, type Rec } from "./schedule";
import { merge } from "./store";

const all = [...vocab, ...grammar];

describe("dữ liệu", () => {
  it("id không trùng và hợp lệ làm tên bản ghi", () => {
    expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
    for (const i of all) expect(i.id).toMatch(/^[a-z0-9-]+$/);
  });
  it("mọi câu hỏi viết sẵn có đáp án khác nhau, tối đa một chỗ trống", () => {
    for (const c of all.flatMap((i) => i.questions ?? [])) {
      expect(c.options.length, c.prompt).toBeGreaterThanOrEqual(3);
      expect(c.options.length, c.prompt).toBeLessThanOrEqual(4);
      expect(new Set(c.options).size, c.prompt).toBe(c.options.length);
      expect(c.prompt.split("___").length, c.prompt).toBeLessThanOrEqual(2);
    }
    for (const i of vocab) if (i.example) expect(i.example).toContain("___");
  });
  it("mọi mục dựng được câu hỏi chứa đáp án, ở mọi bậc", () => {
    for (const i of all) for (let level = 0; level <= 5; level++) for (let seen = 0; seen < 4; seen++) {
      const q = buildQuestion(i, all, level, seen);
      if (q.kind === "choice") {
        expect(q.options).toContain(q.answer);
        expect(new Set(q.options).size).toBe(q.options.length);
      } else expect(q.answer).toBe(i.front);
    }
  });
});

describe("lịch ôn", () => {
  it("đúng liên tiếp thì giãn 1, 3, 7, 16, 35 ngày và dừng ở bậc 5", () => {
    let rec: Rec | undefined, day = 100;
    const waits = [];
    for (let i = 0; i < 6; i++) { rec = grade(rec, true, day); waits.push(rec.due! - day); day = rec.due!; }
    expect(waits).toEqual([1, 3, 7, 16, 35, 35]);
    expect(rec!.level).toBe(5);
  });
  it("sai thì về bậc 0 và đến hạn ngày mai", () => {
    expect(grade({ at: 0, level: 4, due: 100 }, false, 100)).toMatchObject({ level: 0, due: 101 });
  });
  it("ôn sớm mà đúng thì giữ nguyên lịch", () => {
    expect(grade({ at: 0, level: 2, due: 105 }, true, 100)).toMatchObject({ level: 2, due: 105 });
  });
  it("lượt kiểm tra ưu tiên mục quá hạn hơn mục mới", () => {
    const old = all.slice(-3).map((i) => i.id);
    const recs = Object.fromEntries(old.map((id) => [id, { at: 0, level: 1, due: 99 }]));
    const picked = pickSession(all, recs, 100).map((i) => i.id);
    expect(picked).toHaveLength(12);
    expect(picked).toEqual(expect.arrayContaining(old));
  });
  it("mục chưa có lịch là đến hạn", () => expect(isDue({ at: 1, front: "a", back: "b" }, 1)).toBe(true));
});

it("gộp hai máy: bản mới hơn thắng", () => {
  expect(merge({ a: { at: 1, level: 1 }, b: { at: 5 } }, { a: { at: 2, level: 2 }, b: { at: 3 } })).toEqual({ a: { at: 2, level: 2 }, b: { at: 5 } });
});

it("chấm câu gõ: bỏ qua hoa thường và khoảng trắng thừa", () => {
  expect(isCorrect("  Take  Off ", "take off")).toBe(true);
  expect(isCorrect("catle", "cattle")).toBe(false);
});

it("tách từ dán vào", () => {
  const r = parseWords("Invoice = hoá đơn\nship-ment\tlô hàng\ncattle: gia súc\nkeep up - theo kịp\nkhông có nghĩa", new Set(["v-cattle"]));
  expect(r.words.map((w) => [w.id, w.front, w.back])).toEqual([
    ["v-invoice", "Invoice", "hoá đơn"], ["v-ship-ment", "ship-ment", "lô hàng"], ["v-keep-up", "keep up", "theo kịp"],
  ]);
  expect(r).toMatchObject({ duplicate: 1, invalid: ["không có nghĩa"] });
});
