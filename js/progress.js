/* =========================================================
   progress.js — 進み具合を覚えておく係
   カードごとに、次のことをブラウザ（localStorage）に保存します。
     fav    … お気に入り（true / false）
     used   … 「実際に使えた！」を押した日（例："2026-12-10"）。押していなければ無し
     status … 復習の結果（"learned"＝覚えた / "notyet"＝まだ）
   ========================================================= */

const Progress = (() => {
  const KEY = "progress";

  function all() {
    const data = Storage.get(KEY, {});
    return data && typeof data === "object" ? data : {};
  }

  function get(id) {
    return all()[id] || {};
  }

  // 1枚のカードの記録を書きかえる（空になったら消す）
  function update(id, patch) {
    const data = all();
    const next = { ...(data[id] || {}), ...patch };
    Object.keys(next).forEach((k) => {
      if (next[k] === undefined || next[k] === false || next[k] === null) delete next[k];
    });
    if (Object.keys(next).length === 0) delete data[id];
    else data[id] = next;
    Storage.set(KEY, data);
    return next;
  }

  function todayString() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  return {
    all,
    get,
    isFav: (id) => !!get(id).fav,
    isUsed: (id) => !!get(id).used,
    status: (id) => get(id).status || null,
    toggleFav: (id) => update(id, { fav: !get(id).fav }).fav === true,
    toggleUsed: (id) => !!update(id, { used: get(id).used ? undefined : todayString() }).used,
    setStatus: (id, status) => update(id, { status }),

    // 種類ごとの数（復習コーナーの表示用）
    counts() {
      const list = Object.values(all());
      return {
        learned: list.filter((p) => p.status === "learned").length,
        notyet: list.filter((p) => p.status === "notyet").length,
        fav: list.filter((p) => p.fav).length,
        used: list.filter((p) => p.used).length,
      };
    },
  };
})();
