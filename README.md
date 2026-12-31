# Daily Exam

Bài kiểm tra hằng ngày để nhớ từ vựng và kiến thức TOEIC. Nội dung lấy từ hai file Google Docs "Vocabulary" và "Kiến thức", cộng phần luyện nghe soạn thêm.

## Cách app giúp nhớ

- Mỗi lượt 12 mục, ưu tiên mục quá hạn lâu nhất rồi tới mục mới.
- Đúng thì lên một bậc và gặp lại sau 1, 3, 7, 16, 35 ngày. Sai thì về bậc 0, hỏi lại ngay cuối lượt và lần nữa vào ngày mai.
- Từ vựng khó dần theo bậc: chọn nghĩa, chọn từ, rồi tự gõ từ trong câu.
- Từ bậc 3 trở lên: nghe câu rồi gõ từ còn thiếu.
- Mỗi quy tắc có ít nhất 3 câu hỏi luân phiên, để nhớ quy tắc chứ không nhớ đáp án.
- Luyện nghe: hỏi – đáp (chữ chỉ hiện sau khi trả lời), hội thoại và thông báo ngắn.
- Mục "Hay sai" ghi lại câu đã trả lời sai, từ hay nhầm với nhau, và cho kiểm tra riêng.

## Chạy

```sh
npm install
npm run dev
npm test
npm run build   # ra một file dist/index.html, mở trực tiếp được
```

## Thêm nội dung

- **Từ mới:** ghi vào Docs "Vocabulary", app tự đọc khi mở trên claude.ai. Hoặc dùng nút Thêm từ.
- **Kiến thức mới:** ghi vào Docs "Kiến thức", rồi bấm "Soạn thành mục kiểm tra" trong app.
- **Từ kèm câu ví dụ:** thêm vào `src/data/vocab.ts`.
- **Quy tắc và bài nghe viết tay:** thêm vào `src/data/grammar.ts` hoặc `listening.ts`, đáp án đúng luôn viết đầu tiên.
- Không đổi `id` của mục đã có, vì tiến độ lưu theo `id`. `npm test` kiểm tra dữ liệu.

## Lưu tiến độ

`src/store.ts` ghi vào localStorage. Khi app chạy trên claude.ai thì đồng bộ thêm vào kho riêng của người dùng để dùng trên nhiều máy.

## Tính năng chỉ có trên claude.ai

Trang cần khai báo `db`, `user`, `tts`, `sample` và `mcp` (Google Drive → `read_file_content`). ID hai file Docs nằm trong kho của trang, bản ghi `config/docs` với hai trường `vocab` và `grammar`, không nằm trong repo.

- `src/docs.ts` đọc bảng từ và tìm dòng kiến thức mới. `src/data/docsBaseline.ts` giữ mã các dòng mà `grammar.ts` đã có.
- `src/author.ts` nhờ Claude soạn câu, rồi nhờ giải lại mà không cho biết đáp án. Câu có đáp án lệch hoặc nhiều đáp án đúng bị loại.
- `src/speech.ts` dùng giọng Claude, nơi không có thì dùng giọng của trình duyệt.

## Hướng phát triển

1. Giới hạn số mục mới mỗi ngày.
2. Thêm môn khác: thêm một file dữ liệu và một giá trị `Deck`.
