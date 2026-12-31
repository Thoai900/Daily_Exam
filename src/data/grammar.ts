import type { Choice, Item } from "./types";

// Nguồn: Google Docs "Kiến thức". Quy tắc lấy từ Docs; câu hỏi được soạn thêm.
const q = (prompt: string, ...options: string[]): Choice => ({ prompt, options });
const rules = (topic: string, list: [id: string, front: string, back: string, questions: Choice[], note?: string][]): Item[] =>
  list.map(([id, front, back, questions, note]) => ({ id, deck: "grammar", topic, front, back, questions, note }));

export const grammar: Item[] = [
  ...rules("Câu hỏi When", [
    ["g-when-specific", "Đáp án là thời gian cụ thể", "Ví dụ: At 3 p.m., Early next week.", [
      q("When does the training session start?", "At 3 p.m.", "In Room 204.", "For three hours."),
      q("When will the new catalog be released?", "Early next week.", "About fifty pages.", "Yes, it was."),
      q("When did Ms. Lopez leave the office?", "Around noon.", "To the airport.", "With her assistant."),
    ]],
    ["g-when-vague", "Đáp án là mốc thời gian không có giờ hay ngày", "Ví dụ: Not until Friday.", [
      q("When can we move into the new office?", "Not until Friday.", "On the tenth floor.", "The moving company."),
      q("When will the repairs be finished?", "As soon as the parts arrive.", "A broken printer.", "For two weeks."),
      q("When are you going to submit the budget?", "Right after the meeting.", "To the finance team.", "It's quite expensive."),
    ]],
    ["g-when-unknown", "Đáp án “Không biết” hoặc “Hỏi người khác”", "Ví dụ: I have no idea. Let's ask the assistant.", [
      q("When is the shipment supposed to arrive?", "I have no idea.", "By truck.", "At the loading dock."),
      q("When does the director return from Tokyo?", "Let's ask the assistant.", "A return ticket.", "Yes, he's the director."),
      q("When will the winners be announced?", "They haven't told us yet.", "In the main hall.", "An excellent design."),
    ]],
    ["g-when-indirect", "Đáp án trả lời gián tiếp", "Ví dụ: When is the meeting? → It's canceled.", [
      q("When is the meeting?", "It's canceled.", "In the conference room.", "About two hours."),
      q("When are you meeting the client?", "She had to reschedule.", "At the café downstairs.", "Yes, I met her."),
      q("When will the banquet hall be ready?", "Didn't you get the e-mail?", "Up to 200 guests.", "On the second floor."),
    ]],
    ["g-when-howlong", "Phân biệt When và How long", "When hỏi mốc thời gian, How long hỏi khoảng thời gian. Câu hỏi When mà đáp án là khoảng thời gian thì loại.", [
      q("When did the store close?", "At nine.", "For nine hours.", "Nine employees."),
      q("How long will the presentation take?", "About forty minutes.", "At two o'clock.", "Next Monday."),
      q("When will you be on vacation?", "The first week of July.", "For ten days.", "To Da Nang."),
    ]],
  ]),

  ...rules("Đi với động từ số ít", [
    ["g-sg-noun", "Danh từ số ít, danh từ không đếm được", "Động từ chia theo danh từ chính, bỏ qua cụm giới từ đứng giữa.", [
      q("The new equipment ___ delivered this morning.", "was", "were", "have been", "are"),
      q("The information on these pages ___ out of date.", "is", "are", "were", "have been"),
      q("The manager of the two branches ___ to work by train.", "goes", "go", "are going", "have gone"),
    ]],
    ["g-sg-each", "Each / Every / One + danh từ số ít", "Danh từ theo sau ở số ít, động từ cũng số ít.", [
      q("Every employee ___ a security badge.", "needs", "need", "are needing", "have needed"),
      q("Each applicant ___ asked to bring a résumé.", "is", "are", "were", "have been"),
      q("Every ___ must be checked before shipping.", "item", "items", "of items", "of the item"),
    ]],
    ["g-sg-oneof", "Each / One / Either / Neither / Any / None + of the + danh từ số nhiều", "Danh từ số nhiều nhưng động từ vẫn số ít.", [
      q("One of the printers ___ not working.", "is", "are", "were", "have"),
      q("Each of the rooms ___ a view of the river.", "has", "have", "are having", "having"),
      q("Neither of the proposals ___ approved last week.", "was", "were", "have been", "are"),
    ], "Với Any of và None of, thực tế cũng gặp động từ số nhiều."],
    ["g-sg-indefinite", "Đại từ bất định", "Everyone, everybody, everything,… đi với động từ số ít.", [
      q("Everyone on the sales team ___ attending the workshop.", "is", "are", "were", "have been"),
      q("Everything on the shelves ___ on sale today.", "is", "are", "were", "have been"),
      q("Everybody ___ to know the results.", "wants", "want", "are wanting", "have wanted"),
    ]],
    ["g-sg-news", "Danh từ dạng số nhiều nhưng nghĩa số ít", "Ví dụ: news, mathematics, economics.", [
      q("The news about the merger ___ everyone.", "has surprised", "have surprised", "surprise", "are surprising"),
      q("Economics ___ a required course for this program.", "is", "are", "were", "have been"),
      q("Mathematics ___ taught on the second floor.", "is", "are", "were", "have been"),
    ]],
    ["g-sg-amount", "Định lượng, số tiền, thời gian, khoảng cách", "Được xem là một đơn vị nên động từ số ít.", [
      q("Fifty dollars ___ too much for this lunch.", "is", "are", "were", "have been"),
      q("Three weeks ___ not enough time to finish the report.", "is", "are", "were", "have been"),
      q("Ten kilometers ___ a long way to walk.", "is", "are", "were", "have been"),
    ]],
    ["g-sg-gerund", "Danh động từ (V-ing) làm chủ ngữ", "Cả cụm V-ing là một việc nên động từ số ít.", [
      q("Hiring new employees ___ a lot of time.", "takes", "take", "are taking", "have taken"),
      q("Checking the invoices ___ Mr. Tan's responsibility.", "is", "are", "were", "have been"),
      q("___ reports on time is important.", "Submitting", "Submit", "Submitted", "Submits"),
    ]],
    ["g-sg-quantifier", "All / Most / Some / A lot of / A little / Little + danh từ không đếm được", "Danh từ không đếm được nên động từ số ít.", [
      q("Most of the furniture ___ made of wood.", "is", "are", "were", "have been"),
      q("Some information ___ missing from the form.", "is", "are", "were", "have been"),
      q("A lot of money ___ spent on advertising last year.", "was", "were", "have been", "are"),
    ]],
  ]),

  ...rules("Đi với động từ số nhiều", [
    ["g-pl-noun", "Danh từ số nhiều", "Ví dụ: The staff have recently asked for wage increases.", [
      q("The results of the survey ___ posted online yesterday.", "were", "was", "has been", "is"),
      q("The buses to the airport ___ every twenty minutes.", "leave", "leaves", "is leaving", "has left"),
      q("Our products ___ sold in over thirty countries.", "are", "is", "was", "has been"),
    ], "Staff đi với số nhiều trong Anh-Anh. Anh-Mỹ thường dùng số ít: The staff has…"],
    ["g-pl-adjective", "The + tính từ", "Chỉ cả nhóm người. Ví dụ: the poor (những người nghèo), the elite (giới tinh hoa), the old and the sick.", [
      q("The elderly ___ a discount on all tickets.", "receive", "receives", "is receiving", "has received"),
      q("The unemployed ___ free training at this center.", "get", "gets", "is getting", "has gotten"),
      q("The injured ___ taken to the nearest hospital last night.", "were", "was", "has been", "is"),
    ]],
    ["g-pl-family", "The + họ + s", "Chỉ cả gia đình. Ví dụ: The Smiths and the Johnsons were competing in the finale.", [
      q("The Smiths ___ moving to a new house next month.", "are", "is", "was", "has been"),
      q("The Johnsons ___ this restaurant for twenty years.", "have owned", "has owned", "owns", "is owning"),
      q("___ are hosting a dinner for their neighbors.", "The Parkers", "Parker", "The Parker", "Mr. Parker"),
    ]],
    ["g-pl-quantifier", "Some / A few / Both / Many / A lot of / All / Most + danh từ số nhiều", "Danh từ số nhiều nên động từ số nhiều. Ví dụ: A lot of opportunities come when you keep learning.", [
      q("A few friends ___ coming over tonight.", "are", "is", "was", "has"),
      q("Both candidates ___ excellent references.", "have", "has", "is having", "having"),
      q("Some ideas ___ time to fully understand.", "take", "takes", "is taking", "has taken"),
      q("Many customers ___ the new menu.", "like", "likes", "is liking", "has liked"),
    ]],
    ["g-few-little", "Few / a few và little / a little", "a few: một vài, few: rất ít + danh từ đếm được số nhiều + V số nhiều. a little: một ít, little: rất ít + danh từ không đếm được + V số ít.", [
      q("We still have ___ time before the flight, so let's get some coffee.", "a little", "a few", "few", "many"),
      q("Unfortunately, ___ people came to the event, so it was canceled.", "few", "little", "a little", "much"),
      q("There is ___ hope of finishing today; we have barely started.", "little", "few", "a few", "many"),
      q("I have ___ questions about the contract. Can we talk now?", "a few", "a little", "little", "much"),
    ]],
    ["g-number-of", "A number of và The number of", "A number of + danh từ số nhiều + V số nhiều: nhiều. The number of + danh từ số nhiều + V số ít: nói về số lượng.", [
      q("A number of my students ___ English fluently.", "speak", "speaks", "is speaking", "has spoken"),
      q("The number of visitors ___ risen this year.", "has", "have", "are", "were"),
      q("___ employees have asked for a wage increase.", "A number of", "The number of", "An amount of", "Much"),
      q("The number of complaints ___ low this month.", "is", "are", "were", "have been"),
    ]],
    ["g-pl-collective", "Danh từ tập hợp: police, people, cattle", "Không có -s nhưng luôn đi với động từ số nhiều.", [
      q("The police ___ investigating the accident.", "are", "is", "was", "has been"),
      q("The cattle ___ grazing near the river.", "are", "is", "was", "has been"),
      q("People in this town ___ very friendly.", "are", "is", "was", "has been"),
    ]],
  ]),
];
