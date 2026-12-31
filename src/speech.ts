import { use } from "./claude";
import type { Line } from "./data/types";

const VOICES = ["glassy", "rounded"] as const;
const browser = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
const claudeVoice = typeof window === "undefined" ? Promise.resolve(null) : use("tts").catch(() => null);
let current = 0;

/** Giọng Claude nếu có, không thì giọng của trình duyệt (điện thoại, Safari, bản chạy ngoài claude.ai). */
export const canSpeak = () => (browser ? Promise.resolve(true) : claudeVoice.then(Boolean));

export async function stopSpeaking() {
  current++;
  browser?.cancel();
  await (await claudeVoice)?.stop().catch(() => {});
}

/** Đọc xong thì resolve true, bị thay hoặc dừng thì false, không phát được thì reject. */
export async function speak(lines: Line[], rate = 1): Promise<boolean> {
  const turn = ++current;
  const tts = await claudeVoice;
  if (turn !== current) return false;
  if (tts) {
    try {
      await tts.speak(lines.map((l) => ({ text: l.text, voice: VOICES[l.who], gapBeforeMs: 500 })), { rate, language: "en" });
      return true;
    } catch (e) {
      if ((e as { code?: string }).code === "stopped") return false;
      throw e;
    }
  }
  if (!browser) throw { code: "unavailable" };
  browser.cancel();
  const english = browser.getVoices().filter((v) => v.lang.startsWith("en"));
  for (const line of lines) {
    if (turn !== current) return false;
    await new Promise<void>((resolve, reject) => {
      const u = new SpeechSynthesisUtterance(line.text);
      u.lang = "en-US";
      u.rate = rate;
      if (english.length) u.voice = english[line.who % english.length];
      // Trình duyệt chỉ có một giọng thì đổi cao độ để phân biệt người nói.
      if (english.length < 2 && line.who) u.pitch = 0.8;
      u.onend = () => resolve();
      u.onerror = (e) => (e.error === "canceled" || e.error === "interrupted" ? resolve() : reject({ code: e.error }));
      browser.speak(u);
    });
  }
  return turn === current;
}
