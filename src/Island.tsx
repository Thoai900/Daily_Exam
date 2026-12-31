import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

const OPEN = { type: "spring", visualDuration: 0.5, bounce: 0.3 } as const;
const CLOSE = { type: "spring", visualDuration: 0.4, bounce: 0.15 } as const;
const HEIGHT = 124;
const SIDE = 20;

/**
 * Một khối đen duy nhất cho cả lượt kiểm tra. Vòng tiến độ và số đếm có mặt ở cả hai
 * trạng thái nên trượt theo khung; phần còn lại mờ đi rồi hiện lại lệch nhịp với khung.
 */
export function Island({ done, total, view, children, onToggle }: {
  done: number; total: number;
  /** null = thu gọn. Đổi giá trị = đổi nội dung bên trong. */
  view: string | null;
  children?: ReactNode;
  onToggle?: () => void;
}) {
  const reduce = useReducedMotion();
  const [vw, setVw] = useState(window.innerWidth);
  useEffect(() => {
    const on = () => setVw(window.innerWidth);
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);

  const open = view !== null;
  // Chừa 20px mỗi bên để cú vọt 4,6% không chạm mép màn hình hẹp.
  const frame = open ? { width: Math.min(371, vw - 40), height: HEIGHT, borderRadius: 44 } : { width: 126, height: 37, borderRadius: 18.5 };
  const spring = reduce ? { duration: 0 } : open ? OPEN : CLOSE;
  const pin = open ? { top: SIDE, x: SIDE } : { top: 7.5, x: 10 };
  const blur = reduce ? "blur(0px)" : "blur(8px)";

  return (
    <div className="island-wrap">
      {onToggle && <button className="island-hit" aria-expanded={open} aria-label={`Đã xong ${done} trên ${total} mục. ${open ? "Thu gọn" : "Xem chi tiết"}`} onClick={onToggle} />}
      <motion.div className="island" initial={false} animate={frame} transition={spring}>
        <motion.svg className="ring" width="22" height="22" viewBox="0 0 22 22" aria-hidden initial={false} animate={{ top: pin.top, left: pin.x }} transition={spring}>
          <circle cx="11" cy="11" r="9" />
          <motion.circle className="fill" cx="11" cy="11" r="9" pathLength="1" transform="rotate(-90 11 11)" initial={false}
            animate={{ strokeDashoffset: 1 - done / total }} transition={{ duration: reduce ? 0 : 0.3, ease: "easeOut" }} />
        </motion.svg>
        <motion.span className="count" aria-hidden initial={false} animate={{ top: pin.top, right: open ? SIDE : 14 }} transition={spring}>
          {done}/{total}
        </motion.span>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div key={view} className="island-body"
              initial={{ opacity: 0, scale: reduce ? 1 : 0.92, filter: blur }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.25, delay: 0.08, ease: "easeOut" } }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.96, filter: blur, transition: { duration: 0.12, ease: "easeIn" } }}>
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
