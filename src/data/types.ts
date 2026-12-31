export type Deck = "vocab" | "grammar";

/** Câu trắc nghiệm viết sẵn. options[0] luôn là đáp án đúng, app tự xáo khi hiện. */
export interface Choice {
  prompt: string;
  options: string[];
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
  example?: string;
  note?: string;
  /** Không có thì app tự sinh câu hỏi từ front/back. */
  questions?: Choice[];
  custom?: boolean;
}
