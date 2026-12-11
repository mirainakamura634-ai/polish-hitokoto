/* =========================================================
   review.js — 復習コーナー
   日本語を見て、ポーランド語を思い出す → 「覚えた／まだ」を選ぶ。
   「まだ」にしたもの（間違えたもの）とお気に入りを中心に出題します。
   URL：#/review（はじめの画面）、#/review/quiz（出題中）
   ========================================================= */

const QUIZ_SIZE = 10; // 1回に出す問題の数

const ReviewPage = {
  title: "復習",
  catalog: null,
  quiz: null, // { ids: [...], index, revealed, results: { learned, notyet } }

  async render(params = []) {
    this.catalog = await loadCatalog();
    if (params[0] === "quiz" && this.quiz) return this.renderQuestion();
    this.quiz = null;
    return this.renderHome();
  },

  /* ---------- はじめの画面 ---------- */
  renderHome() {
    const c = Progress.counts();
    const ids = [...this.catalog.keys()];
    const favIds = this.idsBy((p) => p.fav);
    const usedIds = this.idsBy((p) => p.used);
    const notyetIds = this.idsBy((p) => p.status === "notyet");

    const stat = (num, label, cls) =>
      `<li class="stat ${cls}"><span class="stat-num">${num}</span><span class="stat-label">${label}</span></li>`;

    const startBtn = (mode, label, count, sub) => `
      <button class="start-btn" type="button" data-review-start="${mode}" ${count === 0 ? "disabled" : ""}>
        <span class="start-label">${label}</span>
        <span class="start-sub">${sub}</span>
      </button>`;

    return `
      <div class="page-head">
        <h1 class="page-title">🔁 復習</h1>
        <p class="page-sub">日本語を見て、ポーランド語を思い出してみよう。</p>
      </div>

      <ul class="stats">
        ${stat(c.learned, "覚えた", "is-blue")}
        ${stat(c.notyet, "まだ", "is-pink")}
        ${stat(c.fav, "お気に入り", "is-pink")}
        ${stat(c.used, "使えた！", "is-blue")}
      </ul>

      <div class="start-list">
        ${startBtn("mix", `🎲 おまかせで${QUIZ_SIZE}問`, ids.length, "「まだ」とお気に入りを先に出します")}
        ${startBtn("notyet", `🤔 「まだ」だけ（${notyetIds.length}）`, notyetIds.length, "間違えたものをもう一度")}
        ${startBtn("fav", `★ お気に入りだけ（${favIds.length}）`, favIds.length, "お気に入りにしたカード")}
      </div>

      ${this.renderMiniList("★ お気に入り", favIds, "カードの ☆ を押すと、ここに集まります。")}
      ${this.renderMiniList("🎉 実際に使えた！", usedIds, "家族と話して使えたら、カードの「実際に使えた！」を押してね。")}
    `;
  },

  // 進み具合の条件に合うカードの id（一覧にあるものだけ）
  idsBy(test) {
    const all = Progress.all();
    return Object.keys(all).filter((id) => this.catalog.has(id) && test(all[id]));
  },

  // お気に入り・使えた！の小さな一覧（タップでカードを開く）
  renderMiniList(title, ids, emptyText) {
    const rows = ids.map((id) => {
      const { item } = this.catalog.get(id);
      const used = Progress.get(id).used;
      return `
        <li>
          <button class="mini-row" type="button" data-review-open="${escapeHtml(id)}">
            <span class="mini-pl" lang="pl">${escapeHtml(item.pl)}</span>
            <span class="mini-ja">${escapeHtml(item.ja)}${title.includes("使えた") && used ? `<small>（${escapeHtml(used)}）</small>` : ""}</span>
          </button>
        </li>`;
    }).join("");
    return `
      <section class="mini-section">
        <h2 class="group-title">${title} <small>${ids.length}</small></h2>
        ${ids.length ? `<ul class="mini-list">${rows}</ul>` : `<p class="group-desc">${emptyText}</p>`}
      </section>`;
  },

  // 一覧の行がタップされたら、カードを開く
  open(id) {
    const entry = this.catalog && this.catalog.get(id);
    if (!entry) return;
    openSheet(`
      <p class="sheet-sub" id="sheet-title">${escapeHtml(entry.source)}</p>
      ${renderPhraseCard(entry.item, { plHtml: entry.plHtml })}
    `);
  },

  /* ---------- 出題の準備 ---------- */
  start(mode) {
    const all = Progress.all();
    const ids = [...this.catalog.keys()];
    const weak = ids.filter((id) => all[id] && all[id].status === "notyet");
    const fav = ids.filter((id) => all[id] && all[id].fav);

    let order;
    if (mode === "notyet") order = shuffled(weak);
    else if (mode === "fav") order = shuffled(fav);
    else {
      // おまかせ：「まだ」とお気に入り → まだやっていないもの → 覚えたもの の順
      const first = shuffled([...new Set([...weak, ...fav])]);
      const core = ids.filter((id) => this.catalog.get(id).core && !first.includes(id));
      const fresh = shuffled(core.filter((id) => !(all[id] && all[id].status === "learned")));
      const learned = shuffled(core.filter((id) => all[id] && all[id].status === "learned"));
      order = [...first, ...fresh, ...learned];
    }

    const picked = order.slice(0, QUIZ_SIZE);
    if (picked.length === 0) return;
    this.quiz = { ids: picked, index: 0, revealed: false, results: { learned: 0, notyet: 0 } };
    if (location.hash === "#/review/quiz") render();
    else location.hash = "#/review/quiz";
  },

  /* ---------- 出題中の画面 ---------- */
  renderQuestion() {
    const q = this.quiz;
    if (q.index >= q.ids.length) return this.renderSummary();

    const id = q.ids[q.index];
    const { item, plHtml, source } = this.catalog.get(id);
    const percent = Math.round((q.index / q.ids.length) * 100);

    const answer = q.revealed
      ? `
        <div class="quiz-answer">
          ${renderPhraseCard(item, { plHtml })}
        </div>
        <div class="quiz-sticky">
          <p class="quiz-ask">思い出せた？</p>
          <div class="quiz-judge">
            <button class="btn judge-btn is-notyet" type="button" data-review-judge="notyet">🤔 まだ</button>
            <button class="btn judge-btn is-learned" type="button" data-review-judge="learned">😊 覚えた</button>
          </div>
        </div>`
      : `
        <button class="btn btn-primary quiz-reveal" type="button" data-review-reveal>答えを見る</button>`;

    return `
      <div class="quiz-top">
        <a class="quiz-quit" href="#/review">やめる</a>
        <span class="quiz-count">${q.index + 1} / ${q.ids.length}</span>
      </div>
      <div class="quiz-bar" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100">
        <span style="transform: scaleX(${percent / 100})"></span>
      </div>

      <section class="quiz-card">
        <p class="quiz-source">${escapeHtml(source)}</p>
        <p class="quiz-prompt">${escapeHtml(item.ja)}</p>
        <p class="quiz-hint">ポーランド語で言うと？</p>
      </section>

      ${answer}
    `;
  },

  renderSummary() {
    const r = this.quiz.results;
    return `
      <section class="quiz-card quiz-summary">
        <p class="quiz-source">おつかれさま！</p>
        <p class="quiz-prompt">Brawo! 🎉</p>
        <p class="quiz-hint">${renderKana("[ブラ]ヴォ")}（よくできました）</p>
        <ul class="stats">
          <li class="stat is-blue"><span class="stat-num">${r.learned}</span><span class="stat-label">覚えた</span></li>
          <li class="stat is-pink"><span class="stat-num">${r.notyet}</span><span class="stat-label">まだ</span></li>
        </ul>
        <div class="quiz-judge">
          <a class="btn btn-secondary" href="#/review">復習のはじめへ</a>
          <button class="btn btn-primary" type="button" data-review-start="mix">もう一度</button>
        </div>
      </section>
    `;
  },

  // 「答えを見る」
  reveal() {
    if (!this.quiz) return;
    this.quiz.revealed = true;
    this.refresh();
    // 答えのカードが見えるところまでスクロール
    const answer = document.querySelector(".quiz-answer");
    if (answer) answer.scrollIntoView({ behavior: "smooth", block: "start" });
    // 答えを出したら、ふつうの速さで1回読む
    const btn = document.querySelector(".quiz-answer .btn-audio");
    if (btn) handleSayButton(btn);
  },

  // 「覚えた／まだ」
  judge(result) {
    const q = this.quiz;
    if (!q) return;
    Progress.setStatus(q.ids[q.index], result);
    q.results[result] += 1;
    q.index += 1;
    q.revealed = false;
    this.refresh();
  },

  // 出題中は URL を変えずに、画面の中身だけ描きかえる
  refresh() {
    document.getElementById("app").innerHTML = this.renderQuestion();
    window.scrollTo(0, 0);
  },
};
