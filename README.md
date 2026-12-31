# Daily Exam

Bài kiểm tra hằng ngày để nhớ từ vựng và kiến thức TOEIC. Nội dung lấy từ hai file Google Docs "Vocabulary" và "Kiến thức".

## Cách app giúp nhớ

- Mỗi lượt 12 mục, ưu tiên mục quá hạn lâu nhất rồi tới mục mới.
- Đúng thì lên một bậc và gặp lại sau 1, 3, 7, 16, 35 ngày. Sai thì về bậc 0, hỏi lại ngay cuối lượt và lần nữa vào ngày mai.
- Từ vựng khó dần theo bậc: chọn nghĩa, chọn từ, rồi tự gõ từ trong câu.
- Mỗi quy tắc có 3–4 câu hỏi luân phiên, để nhớ quy tắc chứ không nhớ đáp án.

## Chạy

```sh
npm install
npm run dev
npm test
npm run build   # ra một file dist/index.html, mở trực tiếp được
```

## Thêm nội dung

- **Từ mới, ngay trong app:** Thêm từ → dán bảng từ Google Docs.
- **Từ kèm câu ví dụ:** thêm vào `src/data/vocab.ts`.
- **Quy tắc mới:** thêm vào `src/data/grammar.ts`, đáp án đúng luôn viết đầu tiên.
- Không đổi `id` của mục đã có, vì tiến độ lưu theo `id`. `npm test` kiểm tra dữ liệu.

## Lưu tiến độ

`src/store.ts` ghi vào localStorage. Khi app chạy trên claude.ai thì đồng bộ thêm vào kho riêng của người dùng để dùng trên nhiều máy.

## Hướng phát triển

1. Đọc thẳng từ Google Docs, không cần dán.
2. Nghe câu hỏi When kiểu Part 2 thay vì đọc.
3. Thêm môn khác: thêm một file dữ liệu và một giá trị `Deck`.
