/* =========================================================
   card.js — フレーズカード（全コーナー共通の見た目）
   表示する順番：
     1. ポーランド語（大きく）
     2. フリガナ（アクセントを強調）
     3. 単語ごとの分解（単語 → フリガナ → 意味）
     4. 全体の意味（日本語＋英語。スペイン語は切り替えで表示）
     5. 音声ボタン（ふつう／ゆっくり）
   ========================================================= */

/**
 * item：{ pl, kana, ja, en, es, words, note, say }
 *   say … 読み上げる文（省略すると pl をそのまま読む）
 * options.plHtml … ポーランド語の部分を、色付けした HTML で出したいときに使う
 */
function renderPhraseCard(item, options = {}) {
  const plHtml = options.plHtml || escapeHtml(item.pl);
  const say = item.say || item.pl;

  // 3. 単語ごとの分解（words があるときだけ表示）
  const words = Array.isArray(item.words) && item.words.length > 0
    ? `<ul class="pc-words" aria-label="単語ごとの意味">
        ${item.words.map((w) => `
          <li class="pc-word">
            <span class="pc-word-pl" lang="pl">${escapeHtml(w.pl)}</span>
            <span class="pc-word-kana">${renderKana(w.kana || "")}</span>
            <span class="pc-word-ja">${escapeHtml(w.ja || "")}</span>
          </li>`).join("")}
      </ul>`
    : "";

  const es = item.es ? `<p class="pc-es es" lang="es"><span class="pc-lang">ES</span>${escapeHtml(item.es)}</p>` : "";
  // メモの中のフリガナも [ ] を強調表示にする（例：Jestem pełny.（[イェ]ステム [ペウ]ニ））
  const note = item.note ? `<p class="pc-note">💡 ${renderKana(item.note)}</p>` : "";

  return `
    <article class="phrase-card"${item.id ? ` data-id="${escapeHtml(item.id)}"` : ""}>
      <p class="pc-pl" lang="pl">${plHtml}</p>
      <p class="pc-kana">${renderKana(item.kana || "")}</p>
      ${words}
      <div class="pc-meaning">
        <p class="pc-ja">${escapeHtml(item.ja)}</p>
        <p class="pc-en" lang="en"><span class="pc-lang">EN</span>${escapeHtml(item.en)}</p>
        ${es}
      </div>
      ${note}
      <div class="pc-audio">
        <button class="btn btn-audio" type="button" data-say="${escapeHtml(say)}" data-rate="normal">
          <span aria-hidden="true">🔊</span> ふつう
        </button>
        <button class="btn btn-audio" type="button" data-say="${escapeHtml(say)}" data-rate="slow">
          <span aria-hidden="true">🐢</span> ゆっくり
        </button>
      </div>
      <p class="pc-audio-msg" role="status" aria-live="polite"></p>
      ${item.id ? renderCardActions(item.id) : ""}
    </article>
  `;
}

// お気に入り・実際に使えた！ボタン（id のあるカードだけ）
function renderCardActions(id) {
  const fav = Progress.isFav(id);
  const used = Progress.isUsed(id);
  return `
    <div class="pc-actions">
      <button class="chip-btn fav-btn" type="button" data-fav-id="${escapeHtml(id)}" aria-pressed="${fav}">
        ${favLabel(fav)}
      </button>
      <button class="chip-btn used-btn" type="button" data-used-id="${escapeHtml(id)}" aria-pressed="${used}">
        ${usedLabel(used)}
      </button>
    </div>`;
}

function favLabel(on) {
  return on ? '<span aria-hidden="true">★</span> お気に入り' : '<span aria-hidden="true">☆</span> お気に入り';
}

function usedLabel(on) {
  return on ? '<span aria-hidden="true">🎉</span> 使えた！' : '<span aria-hidden="true">🙌</span> 実際に使えた！';
}

// ボタンが押されたら保存して、画面の中の同じカードのボタンを全部そろえる
function handleFavButton(button) {
  const id = button.dataset.favId;
  const on = Progress.toggleFav(id);
  document.querySelectorAll(".fav-btn").forEach((b) => {
    if (b.dataset.favId !== id) return;
    b.setAttribute("aria-pressed", on);
    b.innerHTML = favLabel(on);
  });
}

function handleUsedButton(button) {
  const id = button.dataset.usedId;
  const on = Progress.toggleUsed(id);
  document.querySelectorAll(".used-btn").forEach((b) => {
    if (b.dataset.usedId !== id) return;
    b.setAttribute("aria-pressed", on);
    b.innerHTML = usedLabel(on);
  });
}

// 音声ボタンが押されたときの処理（どの画面でも共通）
async function handleSayButton(button) {
  const rate = button.dataset.rate === "slow" ? Speech.RATE_SLOW : Speech.RATE_NORMAL;
  const ok = await Speech.speak(button.dataset.say, rate);
  const card = button.closest(".phrase-card, .say-scope");
  const msg = card && card.querySelector(".pc-audio-msg");
  if (msg) msg.textContent = ok ? "" : "この端末ではポーランド語の音声が使えません";
}
