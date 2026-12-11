/* =========================================================
   speech.js — ポーランド語を読み上げる係
   ブラウザに最初から入っている読み上げ機能（Web Speech API）を使います。
   無料で、APIキーもいりません。
   ========================================================= */

const Speech = (() => {
  const RATE_NORMAL = 1;
  const RATE_SLOW = 0.7;

  const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  let voice = null; // 見つかったポーランド語の声

  // 端末に入っている声の中から、ポーランド語（pl-PL）の声を探す
  function pickVoice() {
    if (!supported) return;
    const polish = speechSynthesis.getVoices().filter((v) =>
      (v.lang || "").toLowerCase().replace("_", "-").startsWith("pl"));
    // 自然な声（Natural / Google）があれば、それを優先する
    voice = polish.find((v) => /natural|google/i.test(v.name)) || polish[0] || null;
  }

  // 声の一覧は、ページを開いてから少し遅れて届くことがあるので待つ
  const ready = new Promise((resolve) => {
    if (!supported) return resolve();
    pickVoice();
    if (speechSynthesis.getVoices().length > 0) return resolve();
    const done = () => { pickVoice(); resolve(); };
    speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500); // 1.5秒待っても来なければ、あきらめる
  });

  if (supported) speechSynthesis.addEventListener("voiceschanged", pickVoice);

  // ポーランド語の声が使えるか（true / false）
  async function isAvailable() {
    if (!supported) return false;
    await ready;
    return voice !== null;
  }

  // 読み上げる。使えなかったときは false を返す
  async function speak(text, rate = RATE_NORMAL) {
    if (!(await isAvailable())) return false;
    try {
      speechSynthesis.cancel(); // 前の読み上げが残っていたら止める
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "pl-PL";
      u.voice = voice;
      u.rate = rate;
      speechSynthesis.speak(u);
      return true;
    } catch (e) {
      console.warn("読み上げに失敗しました:", e);
      return false;
    }
  }

  return { speak, isAvailable, RATE_NORMAL, RATE_SLOW };
})();
