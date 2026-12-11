/* =========================================================
   catalog.js — 全コーナーのカードを1つの一覧にまとめる係
   復習コーナーと「今日の1フレーズ」で使います。
   id → { item（カードの中身）, plHtml, source（どのコーナーか）, core（ふだんの出題に入れるか） }
   ========================================================= */

async function loadCatalog() {
  const [phrases, numbers, sounds, patterns] = await Promise.all([
    loadJson("data/phrases.json"),
    loadJson("data/numbers.json"),
    loadJson("data/sounds.json"),
    loadJson("data/patterns.json"),
  ]);
  const map = new Map();

  // 決まり文句（ふだんの出題に入れる）
  for (const p of phrases.phrases || []) {
    if (p.id) map.set(p.id, { item: p, source: `決まり文句・${p.category || ""}`, core: true });
  }

  // 数字（ふだんの出題に入れる）
  for (const g of numbers.groups || []) {
    for (const n of g.items || []) {
      if (n.id) map.set(n.id, { item: n, source: "数字", core: true });
    }
  }

  // 発音の例の単語（お気に入り・まだ にしたものだけ出題）
  for (const g of sounds.groups || []) {
    for (const s of g.items || []) {
      if (!s.id || !s.example) continue;
      const letters = s.letter.split("/").map((x) => x.trim());
      map.set(s.id, {
        item: { ...s.example, id: s.id },
        plHtml: markLetters(s.example.pl, letters),
        source: `発音・${s.letter}`,
        core: false,
      });
    }
  }

  // パターンで作れる文（お気に入り・まだ にしたものだけ出題）
  const lists = patterns.wordLists || {};
  for (const p of patterns.patterns || []) {
    for (const spec of p.lists || []) {
      for (const word of (lists[spec.list] && lists[spec.list].words) || []) {
        const built = buildPatternSentence(p, spec, word);
        map.set(built.item.id, { item: built.item, plHtml: built.plHtml, source: "パターン", core: false });
      }
    }
  }

  return map;
}

// 配列をシャッフルする（元の配列は変えない）
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
