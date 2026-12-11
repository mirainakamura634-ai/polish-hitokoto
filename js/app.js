/* =========================================================
   app.js — 画面の切り替えと、ホーム画面
   URL の「#/sounds」などの部分を見て、表示する画面を決めます。
   （ブラウザの「戻る」ボタンもそのまま使えます）
   ========================================================= */

/* ---------- 5つのコーナーの情報 ---------- */
const CORNERS = [
  { id: "sounds",   icon: "🔤", name: "発音",     en: "Sounds",   desc: "特殊文字と、2文字で1音のつづり", color: "is-pink" },
  { id: "phrases",  icon: "💬", name: "決まり文句", en: "Phrases",  desc: "挨拶・食事・お祝い・気づかい・困ったとき", color: "is-blue" },
  { id: "patterns", icon: "🧩", name: "パターン",  en: "Patterns", desc: "単語を入れ替えて、言いたいことを言う", color: "is-pink" },
  { id: "numbers",  icon: "🔢", name: "数字",     en: "Numbers",  desc: "0〜10 の数え方", color: "is-blue" },
  { id: "review",   icon: "🔁", name: "復習",     en: "Review",   desc: "間違えたもの・お気に入りを思い出す", color: "is-pink", wide: true },
];

// でき上がったコーナーの画面（ここに無いコーナーは「これから作ります」と表示）
const PAGES = {
  sounds: SoundsPage,
  phrases: PhrasesPage,
  patterns: PatternsPage,
  numbers: NumbersPage,
  review: ReviewPage,
};

/* ---------- 設定：スペイン語の表示 ON/OFF ---------- */
const Settings = {
  get showEs() { return Storage.get("showEs", false); },
  set showEs(v) { Storage.set("showEs", !!v); },
};

function applyEsSetting() {
  // body に印を付けておくと、CSS でスペイン語の表示・非表示を切り替えられる
  document.body.classList.toggle("show-es", Settings.showEs);
}

/* ---------- 下から出てくるシート（詳しい説明を出す窓） ---------- */
function openSheet(html) {
  const sheet = document.getElementById("sheet");
  document.getElementById("sheet-body").innerHTML = html;
  if (!sheet.open) sheet.showModal();
  sheet.querySelector(".sheet-inner").scrollTop = 0;
}

function closeSheet() {
  const sheet = document.getElementById("sheet");
  if (sheet.open) sheet.close();
}

/* ---------- 各画面 ---------- */

// 今日の1フレーズ：日付から決まるので、同じ日は何度開いても同じフレーズ。
// 1日ずつ順番に進み、30日で全部のフレーズを1周します。
async function renderToday() {
  try {
    const data = await loadJson("data/phrases.json");
    const phrases = data.phrases || [];
    if (phrases.length === 0) return "";

    const now = new Date();
    const dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    const phrase = phrases[dayNumber % phrases.length];
    const cat = (data.categories || []).find((c) => c.name === phrase.category || c.id === phrase.category);
    const weekday = "日月火水木金土"[now.getDay()];

    return `
      <section class="today">
        <div class="today-head">
          <p class="today-label">🌸 今日の1フレーズ</p>
          <p class="today-date">${now.getMonth() + 1}月${now.getDate()}日（${weekday}）</p>
        </div>
        ${renderPhraseCard(phrase)}
        ${cat ? `<a class="today-more" href="#/phrases/${encodeURIComponent(cat.id)}">「${escapeHtml(cat.name)}」のフレーズをもっと見る →</a>` : ""}
      </section>`;
  } catch (err) {
    console.warn("今日の1フレーズを読み込めませんでした:", err);
    // 読めなかったときは、いつものあいさつを出す
    return `
      <section class="hero">
        <p class="hero-pl" lang="pl">Cześć!</p>
        <p class="hero-kana">${renderKana("[チェ]シチ")} ・ やあ！ / Hi!</p>
      </section>`;
  }
}

async function renderHome() {
  const cards = CORNERS.map((c) => `
    <li class="${c.wide ? "is-wide" : ""}">
      <a class="corner-card" href="#/${c.id}">
        <span class="corner-media ${c.color}">
          <span class="corner-icon" aria-hidden="true">${c.icon}</span>
        </span>
        <span class="corner-body">
          <span class="corner-name">${escapeHtml(c.name)}</span>
          <span class="corner-en">${escapeHtml(c.en)}</span>
          <span class="corner-desc">${escapeHtml(c.desc)}</span>
        </span>
      </a>
    </li>`).join("");

  return `
    ${await renderToday()}

    <h2 class="section-title">コーナーを選ぶ</h2>
    <ul class="corner-grid">${cards}</ul>
  `;
}

// まだ作っていないコーナー用の仮の画面
function renderComingSoon(corner) {
  return `
    <div class="page-head">
      <h1 class="page-title">${corner.icon} ${escapeHtml(corner.name)}</h1>
      <p class="page-sub">${escapeHtml(corner.en)} ・ ${escapeHtml(corner.desc)}</p>
    </div>
    <div class="notice">
      <p>このコーナーは、これから作ります。</p>
      <a class="btn btn-primary" href="#/">ホームに戻る</a>
    </div>
  `;
}

// データが読み込めなかったときの画面
function renderLoadError(err) {
  const isFile = location.protocol === "file:";
  return `
    <div class="notice is-error">
      <p><strong>データを読み込めませんでした。</strong></p>
      <p>${isFile
        ? "index.html をダブルクリックで開くと、データが読めません。ローカルサーバーを起動して http://localhost:8000 を開いてください（README に方法があります）。"
        : "ページを再読み込みしてみてください。直らないときは、data フォルダの JSON の書き方（カンマやカッコ）を確認してください。"}</p>
      <p class="notice-detail">${escapeHtml(err && err.message)}</p>
      <a class="btn btn-primary" href="#/">ホームに戻る</a>
    </div>
  `;
}

/* ---------- 画面の切り替え（ルーター） ---------- */

let renderCount = 0; // 画面を素早く切り替えたとき、古い表示が後から上書きしないための番号

function currentRoute() {
  // 「#/phrases/meal」→ { name: "phrases", params: ["meal"] }
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  return { name: parts[0], params: parts.slice(1) };
}

async function render() {
  const myTurn = ++renderCount;
  const app = document.getElementById("app");
  const route = currentRoute();
  const corner = CORNERS.find((c) => c.id === route.name);
  const isHome = !corner;
  const page = corner && PAGES[corner.id];

  closeSheet();
  document.getElementById("back-btn").hidden = isHome;
  document.title = isHome ? "ポーランド語 ひとこと会話" : `${corner.name} | ポーランド語 ひとこと会話`;

  let html;
  if (isHome) {
    html = await renderHome();
  } else if (!page) {
    html = renderComingSoon(corner);
  } else {
    app.innerHTML = `<p class="loading">読み込み中…</p>`;
    try {
      html = await page.render(route.params);
    } catch (err) {
      console.error(err);
      html = renderLoadError(err);
    }
  }

  if (myTurn !== renderCount) return; // もう別の画面に移っていたら何もしない
  app.innerHTML = html;
  window.scrollTo(0, 0);
  if (!isHome) app.focus({ preventScroll: true });
  if (page && page.afterRender) page.afterRender(); // 画面ごとの仕上げ（あれば）
}

/* ---------- はじめに1回だけ動く準備 ---------- */

function init() {
  // 再読み込みしたとき、ブラウザが前のスクロール位置に戻さないようにする
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  // スペイン語スイッチ
  const esToggle = document.getElementById("es-toggle");
  esToggle.checked = Settings.showEs;
  esToggle.addEventListener("change", () => {
    Settings.showEs = esToggle.checked;
    applyEsSetting();
  });
  applyEsSetting();

  // 戻るボタン
  document.getElementById("back-btn").addEventListener("click", () => {
    location.hash = "#/";
  });

  // 画面の中のボタン（音声・文字のタイル・シートを閉じる）をまとめて受け付ける
  document.addEventListener("click", (e) => {
    const say = e.target.closest("[data-say]");
    if (say) return handleSayButton(say);

    const fav = e.target.closest("[data-fav-id]");
    if (fav) return handleFavButton(fav);

    const used = e.target.closest("[data-used-id]");
    if (used) return handleUsedButton(used);

    const tile = e.target.closest("[data-sound-id]");
    if (tile) return SoundsPage.open(tile.dataset.soundId);

    const reviewStart = e.target.closest("[data-review-start]");
    if (reviewStart) return ReviewPage.start(reviewStart.dataset.reviewStart);
    if (e.target.closest("[data-review-reveal]")) return ReviewPage.reveal();
    const judge = e.target.closest("[data-review-judge]");
    if (judge) return ReviewPage.judge(judge.dataset.reviewJudge);
    const reviewOpen = e.target.closest("[data-review-open]");
    if (reviewOpen) return ReviewPage.open(reviewOpen.dataset.reviewOpen);

    const numberTile = e.target.closest("[data-number-id]");
    if (numberTile) return NumbersPage.open(numberTile.dataset.numberId);

    const wordChip = e.target.closest("[data-pattern-word]");
    if (wordChip) return PatternsPage.choose(Number(wordChip.dataset.patternWord));

    const rule = e.target.closest("[data-grammar-id]");
    if (rule) return PatternsPage.openGrammar(rule.dataset.grammarId);

    if (e.target.closest("[data-close-sheet]")) return closeSheet();
  });

  // シートの外側（暗いところ）をタップしたら閉じる
  const sheet = document.getElementById("sheet");
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) closeSheet();
  });
  // シートを閉じたら、読み上げも止める
  sheet.addEventListener("close", () => {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  });

  window.addEventListener("hashchange", render);
  render();
}

init();
