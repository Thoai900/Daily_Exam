import type { Choice, Item } from "./types";

// Nguồn: Google Docs "Vocabulary". Nghĩa lấy từ Docs; câu ví dụ và câu hỏi được soạn thêm.
const word = (front: string, back: string, example: string, note?: string): Item => ({
  id: `v-${front.toLowerCase()}`, deck: "vocab", topic: "Từ vựng", front, back, examples: [example], note,
});
const pattern = (id: string, front: string, back: string, questions: Choice[]): Item => ({
  id, deck: "vocab", topic: "Mẫu câu", front, back, questions,
});

export const vocab: Item[] = [
  word("banquet", "Đại hội, yến tiệc", "The annual awards ___ will be held at the Grand Hotel."),
  word("retired", "Nghỉ hưu", "Mr. Lee ___ last year after thirty years with the company."),
  word("terminal", "Nhà ga, trạm cuối; giai đoạn cuối, nan y (y học)", "Passengers should arrive at the ___ two hours before departure."),
  word("appointment", "Cuộc hẹn; sự bổ nhiệm", "I'd like to make an ___ with Dr. Chen for Tuesday."),
  word("batch", "Mẻ, lô, đợt, nhóm, tập hợp", "The first ___ of samples will be shipped tomorrow."),
  word("finale", "Phần kết thúc, phần cuối", "The show ended with a spectacular ___."),
  word("rule", "Cai trị; luật lệ", "There is a strict ___ against smoking in this building."),
  word("cattle", "Gia súc (trâu, bò)", "The farmer moved his ___ to another field.", "Không gồm gia cầm (poultry). Luôn đi với động từ số nhiều."),
  word("director", "Giám đốc", "The ___ of marketing will give the opening speech."),

  pattern("v-when-due", "When … due", "Đến hẹn, đến hạn phải nộp", [
    { prompt: "When is the final report ___?", options: ["due", "do", "duty", "during"] },
    { prompt: "When is the rent due?", options: ["On the first of each month.", "About 500 dollars.", "To the landlord."] },
    { prompt: "The library books are ___ next Monday.", options: ["due", "owe", "during", "duty"] },
  ]),
  pattern("v-take-time", "take time / money / effort + to V", "Mất thời gian, tiền bạc, công sức để làm gì", [
    { prompt: "It takes time ___ a good relationship with clients.", options: ["to build", "building", "build", "built"] },
    { prompt: "It took a lot of effort ___ the project on schedule.", options: ["to finish", "finishing", "finish", "finished"] },
    { prompt: "It ___ a lot of money to open a new branch.", options: ["takes", "spends", "keeps", "pays"] },
  ]),
  pattern("v-spend-time", "spend time / money + V-ing", "Tiêu tốn thời gian, tiền bạc để làm gì", [
    { prompt: "She spent two hours ___ the report.", options: ["writing", "to write", "write", "written"] },
    { prompt: "They spent a lot of money ___ the office.", options: ["renovating", "to renovate", "renovate", "renovated"] },
    { prompt: "Mr. Kim ___ an hour answering e-mails every morning.", options: ["spends", "takes", "keeps", "makes"] },
  ]),
  pattern("v-keep-ving", "keep + V-ing", "Tiếp tục một điều gì đó", [
    { prompt: "Please keep ___ until you reach the main entrance.", options: ["walking", "to walk", "walk", "walked"] },
    { prompt: "Sales kept ___ throughout the year.", options: ["growing", "to grow", "grow", "grown"] },
    { prompt: "If you ___ practicing, your score will improve.", options: ["keep", "take", "spend", "let"] },
  ]),
];

/** Cách viết trong Docs khác tên mục trong app: id suy từ Docs → id của mục. */
export const vocabAliases: Record<string, string> = {
  "v-take-time-money-effort-to-vo": "v-take-time",
  "v-spend-time-money-v-ing": "v-spend-time",
  "v-keep-v-ing": "v-keep-ving",
};
