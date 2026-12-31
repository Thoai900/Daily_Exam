import { grammar } from "./grammar";
import type { Choice, Item, Line } from "./types";

// Soạn thêm theo dạng Part 2, 3 và 4 của TOEIC. Riêng "When" dùng lại câu hỏi của phần Kiến thức.
const q = (prompt: string, ...options: string[]): Choice => ({ prompt, options });
const talk = (audio: Line[], prompt: string, ...options: string[]): Choice => ({ audio, prompt, options });
const a = (text: string): Line => ({ who: 0, text });
const b = (text: string): Line => ({ who: 1, text });
const item = (topic: string) => (id: string, front: string, back: string, questions: Choice[]): Item =>
  ({ id, deck: "listening", topic, front, back, questions });
const reply = item("Nghe hỏi – đáp");
const passage = item("Nghe đoạn ngắn");

export const listening: Item[] = [
  reply("l-when", "Nghe câu hỏi When", "Đáp án là mốc thời gian hoặc trả lời gián tiếp. Khoảng thời gian thì loại.",
    grammar.flatMap((i) => i.questions ?? []).filter((c) => c.prompt.startsWith("When "))),
  reply("l-who", "Nghe câu hỏi Who", "Đáp án là tên người, chức vụ, phòng ban, hoặc trả lời gián tiếp.", [
    q("Who's leading the workshop tomorrow?", "Ms. Tanaka from marketing.", "In the main workshop.", "At nine o'clock."),
    q("Who approved this order?", "The purchasing department did.", "Yes, I ordered it.", "Fifty boxes of paper."),
    q("Who should I call about the broken heater?", "The number is on the notice board.", "It's too cold outside.", "Yes, you should."),
  ]),
  reply("l-where", "Nghe câu hỏi Where", "Đáp án là nơi chốn, hướng đi, hoặc nguồn để tra. Dễ nhầm với When.", [
    q("Where can I find the sales reports?", "In the top drawer.", "By the end of the day.", "He reports to Ms. Hall."),
    q("Where did you buy that bag?", "At a shop near the station.", "Last weekend.", "No, by bus."),
    q("Where will the reception be held?", "It hasn't been decided yet.", "At seven in the evening.", "The receptionist is Anna."),
  ]),
  reply("l-why", "Nghe câu hỏi Why", "Đáp án nêu lý do, không nhất thiết có Because. Yes hoặc No thì loại.", [
    q("Why was the flight delayed?", "There was heavy fog.", "About two hours.", "Yes, at gate twelve."),
    q("Why did Carla leave early?", "She had a dental appointment.", "At three thirty.", "On the left side."),
    q("Why is the parking area closed?", "Because it's being repainted.", "It's close to the office.", "Two cars and a truck."),
  ]),
  reply("l-how", "Nghe câu hỏi How", "Nghe từ ngay sau How: how much, how often, how long, how many.", [
    q("How often do you visit the factory?", "Twice a month.", "By train.", "It's a modern factory."),
    q("How much does the annual pass cost?", "Eighty dollars.", "It passed last year.", "Once a year."),
    q("How did you hear about this position?", "A former colleague told me.", "Yes, I can hear you.", "It's a full-time job."),
  ]),
  reply("l-what", "Nghe câu hỏi What và Which", "Danh từ sau What hoặc Which quyết định đáp án.", [
    q("What time does the store open?", "At eight on weekdays.", "It's next to the bank.", "Please close the door."),
    q("Which printer should I use?", "The one by the window.", "Twenty copies, please.", "Yes, it's printed."),
    q("What's the fastest way to the airport?", "Take the express train.", "The flight was full.", "Around forty dollars."),
  ]),
  reply("l-yesno", "Nghe câu hỏi Yes/No", "Đáp án có thể bỏ Yes, No và trả lời thẳng vào ý.", [
    q("Have you finished the budget proposal?", "I just need another hour.", "A proposal of marriage.", "From the finance office."),
    q("Is the cafeteria open on Saturdays?", "No, only on weekdays.", "A cup of coffee, please.", "I opened the window."),
    q("Did the new laptops arrive?", "They came this morning.", "I arrived by taxi.", "On top of the desk."),
  ]),
  reply("l-or", "Nghe câu hỏi lựa chọn (or)", "Đáp án chọn một trong hai, cả hai, hoặc không chọn. Yes hoặc No thường sai.", [
    q("Would you like coffee or tea?", "Tea would be great.", "Yes, I would.", "A new coffee machine."),
    q("Should we meet on Monday or Tuesday?", "Either day works for me.", "In the meeting room.", "Yes, we met."),
    q("Do you want to walk or take a taxi?", "It's only five minutes on foot.", "The taxes are high.", "Yes, I want to."),
  ]),
  reply("l-request", "Nghe lời đề nghị, nhờ vả", "Đáp án là đồng ý, từ chối, hoặc hỏi lại.", [
    q("Could you help me move this table?", "Sure, where should it go?", "It was very helpful.", "A table for four."),
    q("Why don't we take a short break?", "That's a good idea.", "Because it was broken.", "The brakes are new."),
    q("Would you mind closing the window?", "Not at all.", "It's in my mind.", "A window seat, please."),
  ]),
  reply("l-statement", "Nghe câu trần thuật", "Không có từ để hỏi. Tìm câu phản hồi hợp tình huống.", [
    q("The copy machine is out of paper.", "I'll get some from the supply room.", "Two cups of coffee.", "He's out of town."),
    q("I can't open this file.", "Did you try restarting your computer?", "It opens at ten.", "A pile of documents."),
    q("The client was happy with our presentation.", "That's great news.", "It's a birthday present.", "At the client's office."),
  ]),
  passage("l-conversation", "Nghe hội thoại ngắn", "Đọc câu hỏi trước khi nghe. Đáp án thường diễn đạt lại bằng từ khác.", [
    talk([a("Hi, I'd like to return this jacket. It's too small."), b("Of course. Do you have the receipt?"), a("Yes, here it is. Could I get the same one in a larger size?"), b("Let me check our stock room.")],
      "What does the clerk offer to do?", "Look for another size", "Give a discount", "Print a receipt", "Repair a jacket"),
    talk([a("Are you coming to the client dinner tonight?"), b("I'd love to, but my flight to Boston leaves at six."), a("That's too bad. I'll send you my notes tomorrow."), b("Thanks. That would be a big help.")],
      "Why will one speaker miss the dinner?", "They have to travel", "They feel sick", "They were not invited", "They have to write notes"),
    talk([a("The projector in Room 5 isn't working again."), b("Again? Our training starts in twenty minutes."), a("Room 8 is free. Why don't we move there?"), b("Good idea. I'll put a sign on the door.")],
      "What do the speakers decide to do?", "Use a different room", "Fix the projector", "Cancel the training", "Start later"),
  ]),
  passage("l-announcement", "Nghe thông báo ngắn", "Chú ý câu mở đầu (ai nói, ở đâu) và câu cuối (người nghe cần làm gì).", [
    talk([a("Attention, passengers. The ten fifteen train to Oakville will now depart from platform six instead of platform two. We apologize for the inconvenience. Please have your tickets ready.")],
      "What has changed?", "The platform", "The ticket price", "The departure time", "The destination"),
    talk([a("Good evening, shoppers. Our store will be closing in fifteen minutes. Please bring your items to the front registers. And don't forget, all winter coats are half price this weekend.")],
      "What are listeners asked to do now?", "Go to the registers", "Try on coats", "Come back this weekend", "Fill out a form"),
    talk([a("Hello, this is Daniel from Green Dental Clinic. I'm calling to remind you of your appointment on Thursday at two p.m. If you need to change the time, please call us back before noon tomorrow.")],
      "What is the purpose of the message?", "To confirm an appointment", "To advertise a clinic", "To request a payment", "To offer a job"),
  ]),
];
