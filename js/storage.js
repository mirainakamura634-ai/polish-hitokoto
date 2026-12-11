/* =========================================================
   storage.js — 進み具合や設定をブラウザに保存する係
   localStorage はブラウザの設定によって使えないことがあるので、
   読み書きはすべて try/catch で囲んでいます。
   ========================================================= */

const Storage = (() => {
  const PREFIX = "polski-app:";

  // 保存したものを読む（無ければ fallback を返す）
  function get(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      console.warn("保存データを読めませんでした:", key, e);
      return fallback;
    }
  }

  // 保存する（失敗しても、アプリは止まらないようにする）
  function set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn("保存できませんでした:", key, e);
      return false;
    }
  }

  return { get, set };
})();
