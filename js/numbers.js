/* =========================================================
   numbers.js — 数字コーナー
   数字をタップ → 数字カードを表示して、音声を再生します。
   「続けて聞く」で、グループの数字を順番に読み上げます。
   中身は data/numbers.json に入っています（グループを足せば 11〜20 なども追加できます）。
   ========================================================= */

const NumbersPage = {
  title: "数字",
  items: new Map(), // id → 数字のデータ

  async render() {
    const data = await loadJson("data/numbers.json");
    this.items.clear();

    const sections = (data.groups || []).map((group) => {
      const items = group.items || [];
      const tiles = items.map((item) => {
        this.items.set(item.id, item);
        return `
          <li>
            <button class="number-tile" type="button" data-number-id="${escapeHtml(item.id)}"
                    aria-label="${escapeHtml(item.value)}（${escapeHtml(item.pl)}）">
              <span class="nt-value">${escapeHtml(item.value)}</span>
              <span class="nt-pl" lang="pl">${escapeHtml(item.pl)}</span>
              <span class="nt-kana">${renderKana(item.kana)}</span>
            </button>
          </li>`;
      }).join("");

      // グループの数字を、カンマで区切って続けて読む（例：zero, jeden, dwa, …）
      const all = items.map((i) => i.pl).join(", ");

      return `
        <section class="sound-group say-scope">
          <h2 class="group-title">${escapeHtml(group.title)} ${group.en ? `<small>${escapeHtml(group.en)}</small>` : ""}</h2>
          ${group.desc ? `<p class="group-desc">${escapeHtml(group.desc)}</p>` : ""}
          <div class="listen-all">
            <button class="btn btn-audio" type="button" data-say="${escapeHtml(all)}" data-rate="normal">
              <span aria-hidden="true">🔊</span> 続けて聞く
            </button>
            <button class="btn btn-audio" type="button" data-say="${escapeHtml(all)}" data-rate="slow">
              <span aria-hidden="true">🐢</span> ゆっくり続けて
            </button>
          </div>
          <p class="pc-audio-msg" role="status" aria-live="polite"></p>
          <ul class="number-grid">${tiles}</ul>
        </section>`;
    }).join("");

    return `
      <div class="page-head">
        <h1 class="page-title">🔢 数字</h1>
        <p class="page-sub">数字をタップすると、カードと音声が出ます。</p>
      </div>
      ${sections}
      <p class="notice-soft">11〜20、10の倍数〜100、時間や値段の言い方は、あとで追加します。</p>
    `;
  },

  // 数字のタイルがタップされたとき
  open(id) {
    const item = this.items.get(id);
    if (!item) return;

    openSheet(`
      <div class="sound-detail">
        <p class="sd-letter" id="sheet-title">${escapeHtml(item.value)}</p>
        <div class="hint-box">
          <p class="hint-label">読み方</p>
          <p class="hint-text">${renderKana(item.kana)}</p>
        </div>
      </div>
      ${renderPhraseCard(item)}
      <p class="sheet-tip">カタカナは目安です。正しい発音は音声で確認してね。</p>
    `);

    // 開いたら、ふつうの速さで1回読む
    const firstButton = document.querySelector("#sheet .btn-audio");
    if (firstButton) handleSayButton(firstButton);
  },
};
