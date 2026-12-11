/* =========================================================
   utils.js — あちこちで使う、小さな便利道具
   ========================================================= */

// HTML に入れても安全な文字にする（< や & などを変換）
function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// フリガナの [ ] の中を、太字＋濃いピンクにする（[ ] 自体は表示しない）
// 例：「ジェン [ド]ブリ」→ ジェン <span class="kana-accent">ド</span>ブリ
function renderKana(kana) {
  return escapeHtml(kana).replace(/\[([^\]]+)\]/g, '<span class="kana-accent">$1</span>');
}

// 単語の中の、指定した文字（つづり）を濃いピンクにする
// 例：markLetters("mąka", ["ą"]) → m<mark>ą</mark>ka
function markLetters(word, letters) {
  const targets = letters.filter(Boolean).sort((a, b) => b.length - a.length);
  if (targets.length === 0) return escapeHtml(word);
  const pattern = new RegExp(
    "(" + targets.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return String(word)
    .split(pattern)
    .map((part, i) => (i % 2 === 1 ? `<mark class="letter-mark">${escapeHtml(part)}</mark>` : escapeHtml(part)))
    .join("");
}

// 変化した語尾を濃いピンクにする（| より後ろが変化した部分。| は表示しない）
// 例：renderForm("kaw|ę") → kaw<mark class="ending">ę</mark>
function renderForm(text) {
  return escapeHtml(text).replace(/([^\s|]*)\|(\S*?)(?=[\s.,!?]|$)/g,
    (m, stem, ending) => `${stem}<mark class="ending">${ending}</mark>`);
}

// | を取りのぞいた、ふつうの文字にする（読み上げ用など）
function stripForm(text) {
  return String(text ?? "").replace(/\|/g, "");
}

// data フォルダの JSON を読み込む（1度読んだものは覚えておく）
const loadJson = (() => {
  const cache = new Map();
  return (path) => {
    if (!cache.has(path)) {
      const p = fetch(path)
        .then((res) => {
          if (!res.ok) throw new Error(`${path} を読み込めませんでした（${res.status}）`);
          return res.json();
        })
        .catch((err) => {
          cache.delete(path); // 失敗したら、次はもう一度読み直す
          throw err;
        });
      cache.set(path, p);
    }
    return cache.get(path);
  };
})();
