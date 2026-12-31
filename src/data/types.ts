export type Deck = "vocab" | "grammar" | "listening";

/** Một lượt nói. `who` chọn giọng: người thứ nhất hoặc thứ hai. */
export interface Line { who: 0 | 1; text: string }

/** Câu trắc nghiệm. options[0] luôn là đáp án đúng, app tự xáo khi hiện. */
export interface Choice {
  prompt: string;
  options: string[];
  /** Đoạn nghe trước câu hỏi. Mục nghe không có đoạn này thì đọc chính câu hỏi và các đáp án. */
  audio?: Line[];
}

export interface Item {
  /** Giữ nguyên id khi sửa nội dung: tiến độ ôn được lưu theo id này. */
  id: string;
  deck: Deck;
  topic: string;
  /** Từ tiếng Anh hoặc tên quy tắc. */
  front: string;
  /** Nghĩa hoặc nội dung quy tắc. */
  back: string;
  /** Câu ví dụ, chỗ trống ___ là đúng nguyên văn `front`. Chỉ dùng cho từ đơn. */
  examples?: string[];
  note?: string;
  /** Không có thì app tự sinh câu hỏi từ front/back. */
  questions?: Choice[];
  /** Mục do người dùng thêm hoặc lấy từ Docs, xoá được. */
  custom?: boolean;
}
