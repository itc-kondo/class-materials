// ★の答え合わせをするファイル。直さなくてOK
// 完成したら、index.html の「クリア表」と check.js の行を消してもOK
//（消す時は、script.js の checkStars(live); の行も消す）

// 書きまちがいで止まった時、場所を画面に出す
window.addEventListener("error", (e) => {
  if (!e.message) return;
  const box = document.getElementById("code-error");
  const file = (e.filename || "").split("/").pop().split("?")[0];
  box.textContent = "🔧 " + file + " の " + e.lineno + "行目あたりを見直そう： " + e.message;
  box.classList.remove("d-none");
});
window.addEventListener("unhandledrejection", (e) => {
  const box = document.getElementById("code-error");
  box.textContent = "🔧 止まりました： " + (e.reason && e.reason.message ? e.reason.message : e.reason) + "（Live Server で開いている？ data フォルダはある？）";
  box.classList.remove("d-none");
});

function checkStars(live) {
  const $ = (id) => document.getElementById(id);
  const depths = quakes.map((q) => q.geometry.coordinates[2]);
  const cards = [...document.querySelectorAll("#cards > div")];
  const clear = [
    !$("title").textContent.includes("〇〇"),
    cards.every((c) => /\bcol-(sm|md|lg)-4\b/.test(c.className)),
    !$("upto-bar").classList.contains("bg-secondary"),
    getCount(quakes) === quakes.length,
    quakes.every((q) => getMag(q) === q.properties.mag),
    getY(90) === 0 && getY(0) === 90 && getY(-90) === 180,
    depths.every((d) => isUpTo(d) === (d <= LIMIT)) && isUpTo(LIMIT) === true,
    live,
    !document.getElementById("log").textContent.includes("ここに書く"),
  ];
  const n = clear.filter(Boolean).length;
  $("stars").innerHTML = clear
    .map((ok, i) => `<span class="badge ${ok ? "text-bg-warning" : "text-bg-dark border"}">${ok ? "★" : "☆"}${i + 1}</span>`)
    .join(" ");
  $("stars-text").textContent = n === clear.length ? "全部クリア！ 観測室の完成です 🎉" : "クリア " + n + " / " + clear.length;
}
