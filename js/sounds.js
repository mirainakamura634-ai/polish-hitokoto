/* =========================================================
   sounds.js — 発音コーナー
   文字をタップ → 読み方のヒントと例の単語を表示して、音声を再生します。
   中身は data/sounds.json に入っています。
   ========================================================= */

const SoundsPage = {
  title: "発音",
  items: new Map(), // id → 文字のデータ（タップされたときに探すため）

  async render() {
    const data = await loadJson("data/sounds.json");
    this.items.clear();

    const sections = data.groups.map((group) => {
      const tiles = group.items.map((item) => {
        this.items.set(item.id, item);
        const isLong = item.letter.length > 3; // 「ci / si / zi / ni」のような長いもの
        return `
          <li class="${isLong ? "is-long" : ""}">
            <button class="letter-tile" type="button" data-sound-id="${escapeHtml(item.id)}"
                    aria-label="${escapeHtml(item.letter)}（例：${escapeHtml(item.example.pl)}）">
              <span class="lt-letter" lang="pl">${escapeHtml(item.letter)}</span>
              <span class="lt-example" lang="pl">${escapeHtml(item.example.pl)}</span>
            </button>
          </li>`;
      }).join("");

      return `
        <section class="sound-group">
          <h2 class="group-title">${escapeHtml(group.title)} <small>${escapeHtml(group.en)}</small></h2>
          <p class="group-desc">${escapeHtml(group.desc)}</p>
          <ul class="letter-grid">${tiles}</ul>
        </section>`;
    }).join("");

    return `
      <div class="page-head">
        <h1 class="page-title">🔤 発音</h1>
        <p class="page-sub">文字をタップすると、読み方のヒントと音声が出ます。</p>
      </div>
      ${sections}
    `;
  },

  // 文字のタイルがタップされたとき
  open(id) {
    const item = this.items.get(id);
    if (!item) return;
    const letters = item.letter.split("/").map((s) => s.trim());

    openSheet(`
      <div class="sound-detail">
        <p class="sd-letter${item.letter.length > 3 ? " is-long" : ""}" id="sheet-title" lang="pl">${escapeHtml(item.letter)}</p>
        <div class="hint-box">
          <p class="hint-label">読み方のヒント</p>
          <p class="hint-text">${escapeHtml(item.hint)}</p>
        </div>
      </div>
      <p class="sheet-sub">例</p>
      ${renderPhraseCard({ ...item.example, id: item.id }, { plHtml: markLetters(item.example.pl, letters) })}
      <p class="sheet-tip">カタカナは目安です。正しい発音は音声で確認してね。</p>
    `);

    // 開いたら、例の単語をふつうの速さで1回読む
    const firstButton = document.querySelector("#sheet .btn-audio");
    if (firstButton) handleSayButton(firstButton);
  },
};
