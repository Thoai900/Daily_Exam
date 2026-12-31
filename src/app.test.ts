import { describe, expect, it } from "vitest";
import { cleanChoice, cleanExample, verify, writeQuestions, writeRules } from "./author";
import { grammar } from "./data/grammar";
import { listening } from "./data/listening";
import { grammarBaseline } from "./data/docsBaseline";
import { vocab, vocabAliases } from "./data/vocab";
import { lineKey, newLines, parseDocTable } from "./docs";
import { parseWords } from "./importWords";
import { buildQuestion, isCorrect, needsMore, testable, withExtras } from "./question";
import { grade, isDue, pickSession, type Rec } from "./schedule";
import { merge } from "./store";
import { weakItems } from "./weak";

const all = [...vocab, ...grammar, ...listening];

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
    for (const e of vocab.flatMap((i) => i.examples ?? [])) expect(cleanExample(e)).toBe(e);
    for (const i of all) { const p = (i.questions ?? []).map((q) => q.prompt); expect(new Set(p).size, i.id).toBe(p.length); }
  });
  it("mọi mục dựng được câu hỏi chứa đáp án, ở mọi bậc", () => {
    for (const i of all) for (let level = 0; level <= 5; level++) for (let seen = 0; seen < 4; seen++) {
      const q = buildQuestion(i, all, level, seen, seen % 2 === 0);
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

describe("nghe", () => {
  const item = listening.find((i) => i.id === "l-who")!;
  it("Part 2 đọc câu hỏi rồi các đáp án đúng thứ tự trên màn hình", () => {
    const q = buildQuestion(item, all, 0, 0, true);
    if (q.kind !== "choice") throw new Error();
    expect(q.hideText).toBe(true);
    expect(q.audio!.map((l) => l.text)).toEqual([q.prompt, ...q.options.map((o, i) => `${"ABC"[i]}. ${o}`)]);
  });
  it("từ ở bậc 3 thì nghe rồi gõ, không nghe được thì đọc", () => {
    const word = vocab[0];
    expect(buildQuestion(word, all, 3, 3, true)).toMatchObject({ kind: "type", audio: [{ who: 0 }], answer: "banquet" });
    expect(buildQuestion(word, all, 3, 3, false).audio).toBeUndefined();
  });
});

describe("đọc Google Docs", () => {
  // Giữ nguyên cách thoát ký tự mà kết nối Google Drive trả về.
  const table = String.raw`|  |  |
| :-: | :-: |
| Banquet | Đại hội, yến tiệc |
| Terminal | \\- Nhà ga, trạm cuối\\- Giai đoạn cuối/nan y (y học) |
| When…due. | Đến hẹn, đến hạn phải nộp |
| take time/ money/ effort + to + Vo | mất thời gian |
| spend time/ money + V\\\_ing | tiêu tốn thời gian |
| keep + V\\\_ing | tiếp tục một điều gì đó |
| shipment | \\- lô hàng\\- sự gửi hàng |
| chưa có nghĩa |  |`;
  it("mọi dòng cũ khớp mục đã có, dòng mới tách đúng nghĩa", () => {
    const pairs = parseDocTable(table);
    const fresh = pairs.filter((p) => !vocab.some((v) => v.id === (vocabAliases[p.id] ?? p.id)));
    expect(pairs).toHaveLength(7);
    expect(fresh).toEqual([{ id: "v-shipment", front: "shipment", back: "lô hàng; sự gửi hàng" }]);
  });
  it("dòng kiến thức cũ không bị coi là mới, kể cả khi đổi định dạng", () => {
    const known = new Set(grammarBaseline);
    expect(newLines("## 1\\. Dấu hiệu nhận biết đáp án đúng của loại câu hỏi when\n\\- The + tính từ\n\n* **the + tính từ**", known)).toEqual([]);
    expect(newLines("\\- Câu bị động: be + V3", known)).toEqual(["- Câu bị động: be + V3"]);
    expect(lineKey("- ")).toBe("");
  });
});

describe("câu do Claude soạn", () => {
  const good = { prompt: "She ____ here.", options: ["works", "work", "working", "worked in"] };
  const bad = { prompt: "He ___ tea.", options: ["likes", "drinks", "drink", "like"] };
  /** Lượt đầu trả bản soạn, lượt sau đóng vai người kiểm định: câu "tea" có hai đáp án đúng. */
  const fake = (draft: unknown) => {
    let turn = 0;
    return async <T,>(prompt: string) => {
      if (!turn++) return draft as T;
      const shown = JSON.parse(prompt.slice(prompt.lastIndexOf("\n\n"))) as { n: number; prompt: string }[];
      return shown.map((c) => ({ n: c.n, ok: c.prompt.includes("tea") ? ["likes", "drinks"] : ["works"] })) as T;
    };
  };
  it("loại câu sai cấu trúc", () => {
    expect(cleanChoice(good)).toEqual({ ...good, prompt: "She ___ here." });
    for (const c of [null, {}, { prompt: "a", options: ["x", "X", "y"] }, { prompt: "a ___ b ___", options: ["x", "y", "z"] }, { prompt: "a", options: ["x"] }]) expect(cleanChoice(c)).toBeNull();
    expect(cleanExample("no blank")).toBeNull();
  });
  it("loại câu có hai đáp án đúng", async () => {
    const kept = await verify(async <T,>() => [{ n: 0, ok: ["works"] }, { n: 1, ok: ["likes", "drinks"] }] as T, [good, bad]);
    expect([...kept]).toEqual([good]);
  });
  it("ghép câu mới vào đúng mục, bỏ mục lạ", async () => {
    const rule = grammar[5];
    const out = await writeQuestions(fake([
      { id: rule.id, questions: [good, bad, rule.questions![0]] },
      { id: "v-batch", examples: ["A new ___ arrived.", "no blank"] }, { id: "la", questions: [good] },
    ]), [rule, vocab.find((v) => v.id === "v-batch")!]);
    expect(out).toEqual({ [rule.id]: { questions: [{ ...good, prompt: "She ___ here." }] }, "v-batch": { examples: ["A new ___ arrived."] } });
  });
  it("quy tắc không còn câu nào đạt thì báo thiếu", async () => {
    const r = (front: string, questions: unknown[]) => ({ topic: "Thì", front, back: "b", questions });
    const out = await writeRules(fake([r("A", [good]), r("B", [bad])]), "doc", ["x"], grammar);
    expect(out.rules.map((x) => x.front)).toEqual(["A"]);
    expect(out.failed).toBe(1);
  });
  it("câu bị báo sai không hỏi lại; hết câu thì mục tạm ngưng kiểm tra", () => {
    const rule = grammar[0];
    expect(withExtras(rule, { at: 1, hidden: [rule.questions![0].prompt] }).questions).toHaveLength(2);
    const none = withExtras(rule, { at: 1, hidden: rule.questions!.map((q) => q.prompt) });
    expect(testable(none)).toBe(false);
    expect(needsMore(none, undefined)).toBe(true);
    expect(needsMore(rule, { at: 1, seen: 2 })).toBe(false);
    expect(needsMore(rule, { at: 1, seen: 3 })).toBe(true);
  });
});

describe("hay sai", () => {
  it("đếm lần sai, chỉ ra từ hay nhầm, rời danh sách khi đã nhớ lại", () => {
    const finale = vocab.find((v) => v.id === "v-finale")!;
    const miss = { at: 1, prompt: "terminal", given: finale.back, answer: "x" };
    const recs = { "v-terminal": { ...grade(undefined, false, 1, 1), misses: [miss] }, "v-batch": { at: 1, level: 3, fails: 2, tries: 6 }, "v-rule": { at: 1, level: 0, seen: 1 } };
    const weak = weakItems(all, recs);
    expect(weak.map((w) => w.item.id).sort()).toEqual(["v-rule", "v-terminal"]);
    expect(weak.find((w) => w.item.id === "v-terminal")).toMatchObject({ fails: 1, tries: 1, confusedWith: { id: "v-finale" } });
  });
});
