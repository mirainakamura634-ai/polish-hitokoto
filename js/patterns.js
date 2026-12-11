/* =========================================================
   patterns.js — パターンコーナー＋ミニ文法メモ
   型を選ぶ → 単語を選ぶ → 完成した文と、変化した語尾を表示します。
   中身は data/patterns.json に入っています。
   URL の例：#/patterns（一覧）、#/patterns/pat-lubie（Lubię ___ の文づくり）
   ========================================================= */

const CIRCLED = ["①", "②", "③", "④", "⑤", "⑥", "⑦", "⑧", "⑨", "⑩"];

const PatternsPage = {
  title: "パターン",
  data: null,      // patterns.json の中身
  current: null,   // いま開いているパターン
  choices: [],     // 選べる単語の一覧 [{ spec, word }]
  selected: 0,     // 選んでいる単語の番号

  async load() {
    this.data = await loadJson("data/patterns.json");
    return this.data;
  },

  sortedPatterns() {
    return [...(this.data.patterns || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  },

  async render(params = []) {
    await this.load();
    const patterns = this.sortedPatterns();
    const pattern = patterns.find((p) => p.id === params[0]);
    return pattern ? this.renderDetail(pattern, patterns) : this.renderList(patterns);
  },

  /* ---------- パターンの一覧 ---------- */
  renderList(patterns) {
    const items = patterns.map((p, i) => `
      <li>
        <a class="pattern-item" href="#/patterns/${encodeURIComponent(p.id)}">
          <span class="pattern-num" aria-hidden="true">${CIRCLED[i] || i + 1}</span>
          <span class="pattern-main">
            <span class="pattern-pl" lang="pl">${escapeHtml(blank(p.template))}</span>
            <span class="pattern-kana">${renderKana(blank(p.kana))}</span>
            <span class="pattern-ja">${escapeHtml(p.meaning)}</span>
          </span>
          <span class="change-badge ${p.changes ? "is-change" : "is-same"}">
            ${p.changes ? "語尾が変わる" : "変わらない"}
          </span>
        </a>
      </li>`).join("");

    return `
      <div class="page-head">
        <h1 class="page-title">🧩 パターン</h1>
        <p class="page-sub">型に単語を入れ替えて、言いたいことを言ってみよう。上から順番がおすすめです。</p>
      </div>
      <ul class="pattern-list">${items}</ul>
      ${this.renderGrammarIndex()}
    `;
  },

  // ミニ文法メモの一覧（ボタンを押すと1画面1ルールで開く）
  renderGrammarIndex(ids) {
    const rules = (this.data.grammar || []).filter((g) => !ids || ids.includes(g.id));
    if (rules.length === 0) return "";
    const buttons = rules.map((g) => `
      <li>
        <button class="grammar-btn" type="button" data-grammar-id="${escapeHtml(g.id)}">
          <span aria-hidden="true">📘</span> ${escapeHtml(g.title)}
        </button>
      </li>`).join("");
    return `
      <section class="grammar-index">
        <h2 class="group-title">ミニ文法メモ <small>Grammar notes</small></h2>
        <p class="group-desc">1画面に1ルール。短く読めます。</p>
        <ul class="grammar-list">${buttons}</ul>
      </section>`;
  },

  /* ---------- 文づくりの画面 ---------- */
  renderDetail(p, patterns) {
    const index = patterns.indexOf(p);
    const lists = this.data.wordLists || {};

    // このパターンで選べる単語を、1列にまとめる
    this.current = p;
    this.choices = (p.lists || []).flatMap((spec) =>
      ((lists[spec.list] && lists[spec.list].words) || []).map((word) => ({ spec, word })));
    this.selected = 0;

    // 単語のボタン（名詞・動詞のグループごと）
    const groups = (p.lists || []).map((spec) => {
      const chips = this.choices
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => c.spec === spec)
        .map(({ c, i }) => `
          <li>
            <button class="word-chip${i === this.selected ? " is-selected" : ""}" type="button"
                    data-pattern-word="${i}" aria-pressed="${i === this.selected}">
              <span class="wc-pl" lang="pl">${escapeHtml(c.word.base)}</span>
              <span class="wc-ja">${escapeHtml(c.word.ja)}</span>
            </button>
          </li>`).join("");
      const title = (lists[spec.list] && lists[spec.list].title) || spec.list;
      return `
        <div class="word-group">
          <h3 class="word-group-title">${escapeHtml(title)}</h3>
          <ul class="word-chips">${chips}</ul>
        </div>`;
    }).join("");

    const prev = patterns[index - 1];
    const next = patterns[index + 1];

    return `
      <div class="page-head">
        <p class="pattern-step">パターン ${CIRCLED[index] || index + 1}</p>
        <h1 class="page-title" lang="pl">${escapeHtml(blank(p.template))}</h1>
        <p class="pattern-head-kana">${renderKana(blank(p.kana))}</p>
        <p class="page-sub">${escapeHtml(p.meaning)}</p>
        <p class="grammar-note"><span class="change-badge ${p.changes ? "is-change" : "is-same"}">
          ${p.changes ? "語尾が変わる" : "変わらない"}</span> ${escapeHtml(p.grammarNote || "")}</p>
      </div>

      <section class="builder">
        <h2 class="builder-title"><span class="builder-step">1</span> 単語を選ぶ</h2>
        ${groups}

        <h2 class="builder-title"><span class="builder-step">2</span> できた文</h2>
        <div id="pattern-result" aria-live="polite">${this.renderResult()}</div>
      </section>

      ${this.renderGrammarIndex(p.grammar)}

      <nav class="pager" aria-label="ほかのパターン">
        ${prev ? `<a class="btn btn-secondary" href="#/patterns/${encodeURIComponent(prev.id)}">← ${escapeHtml(blank(prev.template))}</a>` : "<span></span>"}
        ${next ? `<a class="btn btn-secondary" href="#/patterns/${encodeURIComponent(next.id)}">${escapeHtml(blank(next.template))} →</a>` : `<a class="btn btn-secondary" href="#/patterns">一覧へ</a>`}
      </nav>
    `;
  },

  // 選んだ単語で、完成した文のカードを作る
  renderResult() {
    const p = this.current;
    const choice = this.choices[this.selected];
    if (!p || !choice) return "";
    const built = buildPatternSentence(p, choice.spec, choice.word);
    return `<p class="change-box"><span class="change-label">語尾</span>${built.changeHtml}</p>` +
      renderPhraseCard(built.item, { plHtml: built.plHtml });
  },

  // 単語のボタンが押されたとき
  choose(index) {
    if (!this.choices[index]) return;
    this.selected = index;
    document.querySelectorAll("[data-pattern-word]").forEach((b) => {
      const on = Number(b.dataset.patternWord) === index;
      b.classList.toggle("is-selected", on);
      b.setAttribute("aria-pressed", on);
    });
    const result = document.getElementById("pattern-result");
    result.innerHTML = this.renderResult();

    // スマホで、できた文が画面の外にあるときは見える所までスクロール
    const rect = result.getBoundingClientRect();
    if (rect.top > window.innerHeight - 120 || rect.bottom < 80) {
      result.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  },

  /* ---------- ミニ文法メモ（1画面1ルール） ---------- */
  openGrammar(id) {
    const rules = (this.data && this.data.grammar) || [];
    const i = rules.findIndex((g) => g.id === id);
    if (i < 0) return;
    const g = rules[i];
    const prev = rules[i - 1];
    const next = rules[i + 1];

    const points = (g.points || []).map((t) => `<li>${escapeHtml(t)}</li>`).join("");
    const table = g.table ? renderGrammarTable(g.table) : "";
    const examples = (g.examples || []).map((ex) => `
      <li class="gx-item">
        <div class="gx-text">
          <p class="gx-pl" lang="pl">${renderForm(ex.pl)}</p>
          <p class="gx-kana">${renderKana(ex.kana || "")}</p>
          <p class="gx-ja">${escapeHtml(ex.ja || "")}</p>
        </div>
        <button class="icon-btn gx-say" type="button" data-say="${escapeHtml(stripForm(ex.pl))}"
                data-rate="normal" aria-label="読み上げる">🔊</button>
      </li>`).join("");

    openSheet(`
      <div class="say-scope">
        <p class="grammar-count">ミニ文法メモ ${i + 1} / ${rules.length}</p>
        <h2 class="grammar-title" id="sheet-title">📘 ${escapeHtml(g.title)}</h2>
        <ul class="grammar-points">${points}</ul>
        ${table}
        ${examples ? `<p class="sheet-sub">例</p><ul class="gx-list">${examples}</ul>` : ""}
        <p class="pc-audio-msg" role="status" aria-live="polite"></p>
        <div class="grammar-pager">
          ${prev ? `<button class="btn btn-secondary" type="button" data-grammar-id="${escapeHtml(prev.id)}">← 前のルール</button>` : "<span></span>"}
          ${next ? `<button class="btn btn-secondary" type="button" data-grammar-id="${escapeHtml(next.id)}">次のルール →</button>` : `<button class="btn btn-secondary" type="button" data-close-sheet>閉じる</button>`}
        </div>
      </div>
    `);
  },
};

/* ---------- このコーナー用の小さな道具 ---------- */

// パターンと単語から、完成した文のカード用データを作る（復習コーナーでも使う）
// 戻り値：{ item（カードの中身）, plHtml（語尾に色を付けたポーランド語）, changeHtml（語尾の変化の説明） }
function buildPatternSentence(p, spec, word) {
  const useBase = spec.use === "base";
  const formRaw = useBase ? word.base : word.form || word.base;     // 例：kaw|ę
  const formPlain = stripForm(formRaw);                             // 例：kawę
  const formKana = useBase ? word.baseKana || word.kana : word.kana;

  const [before, after = ""] = p.template.split("{word}");
  const pl = before + formPlain + after;
  const plHtml = escapeHtml(before) + renderForm(formRaw) + escapeHtml(after);

  const item = {
    id: `${p.id}:${word.base}`,
    pl,
    kana: p.kana.replace("{word}", formKana || ""),
    ja: fillTemplate(spec.ja, word),
    en: fillTemplate(spec.en, word),
    es: spec.es ? fillTemplate(spec.es, word) : "",
    words: [...(p.parts || []), { pl: formPlain, kana: formKana, ja: word.ja }],
    say: pl,
  };

  // 語尾がどう変わったか
  let changeHtml;
  if (useBase) {
    changeHtml = `<span lang="pl">${escapeHtml(word.base)}</span>：辞書の形のまま`;
  } else if (formRaw.includes("|")) {
    changeHtml = `<span lang="pl">${escapeHtml(word.base)} → ${renderForm(formRaw)}</span>　${escapeHtml(word.rule || "")}`;
  } else {
    changeHtml = `<span lang="pl">${escapeHtml(word.base)} → ${escapeHtml(formPlain)}</span>　${escapeHtml(word.rule || "変わらない")}`;
  }

  return { item, plHtml, changeHtml };
}

// 「Lubię {word}.」→「Lubię ___.」
function blank(text) {
  return String(text ?? "").replace("{word}", "___");
}

// 「私は{ja}が好きです」の {ja} などを、単語のデータで置きかえる
// {enYou|en} のように書くと、enYou が無い単語では en を使う
function fillTemplate(template, word) {
  return String(template ?? "").replace(/\{([\w|]+)\}/g, (m, keys) => {
    const key = keys.split("|").find((k) => word[k] !== undefined && word[k] !== "");
    return stripForm(key ? word[key] : "");
  });
}

// ミニ文法メモの表
function renderGrammarTable(table) {
  const cell = (c) => {
    if (c && typeof c === "object") {
      return `<span class="gt-pl" lang="pl">${renderForm(c.pl || "")}</span>` +
        (c.kana ? `<span class="gt-kana">${renderKana(c.kana)}</span>` : "");
    }
    return escapeHtml(c);
  };
  const head = (table.head || []).map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join("");
  const rows = (table.rows || []).map((r) =>
    `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${cell(c)}</th>` : `<td>${cell(c)}</td>`)).join("")}</tr>`).join("");
  return `<div class="grammar-table-wrap"><table class="grammar-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
