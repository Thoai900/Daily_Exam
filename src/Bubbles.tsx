import { MAX_LEVEL } from "./schedule";

/** Mức nhớ, vẽ như hàng ô tròn trên phiếu trả lời. */
export const Bubbles = ({ level }: { level: number }) => (
  <span className="bubbles" role="img" aria-label={`Mức nhớ ${level} trên ${MAX_LEVEL}`}>
    {Array.from({ length: MAX_LEVEL }, (_, i) => <i key={i} className={i < level ? "on" : ""} />)}
  </span>
);
