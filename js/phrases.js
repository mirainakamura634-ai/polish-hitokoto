/* =========================================================
   phrases.js — 決まり文句コーナー
   カテゴリを選ぶ → そのカテゴリのフレーズカードを表示します。
   中身は data/phrases.json に入っています。
   URL の例：#/phrases/meal（「食事」カテゴリ）
   ========================================================= */

const PhrasesPage = {
  title: "決まり文句",

  // JSON を読んで、カテゴリごとにフレーズをまとめる
  async load() {
    const data = await loadJson("data/phrases.json");
    const categories = (data.categories || []).map((c) => ({ ...c, phrases: [] }));

    for (const p of data.phrases || []) {
      // phrase の "category" は、カテゴリの名前（name）でも id でもOK
      let cat = categories.find((c) => c.name === p.category || c.id === p.category);
      if (!cat) {
        // categories に書き忘れたカテゴリも、自動で追加して表示する
        cat = { id: `cat-${categories.length + 1}`, name: p.category || "その他", en: "", icon: "📁", phrases: [] };
        categories.push(cat);
      }
      cat.phrases.push(p);
    }
    return categories.filter((c) => c.phrases.length > 0);
  },

  async render(params = []) {
    const categories = await this.load();
    const current = categories.find((c) => c.id === params[0]) || categories[0];
    if (!current) {
      return `<div class="notice"><p>フレーズがまだありません。data/phrases.json に追加してください。</p></div>`;
    }

    // カテゴリの切り替えボタン（Airbnb のカテゴリ一覧のような横並び）
    const tabs = categories.map((c) => {
      const active = c.id === current.id;
      return `
        <li>
          <a class="cat-tab${active ? " is-active" : ""}" href="#/phrases/${encodeURIComponent(c.id)}"
             ${active ? 'aria-current="page"' : ""}>
            <span class="cat-icon" aria-hidden="true">${escapeHtml(c.icon || "📁")}</span>
            <span class="cat-name">${escapeHtml(c.name)}</span>
            <span class="cat-count">${c.phrases.length}</span>
          </a>
        </li>`;
    }).join("");

    const cards = current.phrases
      .map((p) => `<li>${renderPhraseCard(p)}</li>`)
      .join("");

    return `
      <div class="page-head">
        <h1 class="page-title">💬 決まり文句</h1>
        <p class="page-sub">そのまま覚えて使える、ひとことフレーズ。</p>
      </div>

      <nav aria-label="カテゴリ">
        <ul class="cat-tabs">${tabs}</ul>
      </nav>

      <h2 class="group-title">${escapeHtml(current.name)}
        ${current.en ? `<small>${escapeHtml(current.en)}</small>` : ""}</h2>
      <p class="group-desc">${current.phrases.length} フレーズ</p>
      <ul class="phrase-grid">${cards}</ul>
    `;
  },

  // 表示したあと：選んだカテゴリのボタンが見えるように横スクロールする（スマホ用）
  afterRender() {
    const active = document.querySelector(".cat-tab.is-active");
    const list = active && active.closest(".cat-tabs");
    if (list && list.scrollWidth > list.clientWidth) {
      list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
    }
  },
};
