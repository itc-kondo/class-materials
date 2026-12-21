// =====================================================
//  地球観測室   ★の付いた行だけ直せば、完成します
//  「見本」の行をマネして書いてみよう
// =====================================================

// ----- ★4 地震の件数 -----
// quakes は、地震がたくさん入った配列。配列の「長さ」を返そう
function getCount(quakes) {
  return 0;                                 // ★4 0 を書きかえる
}

// ----- ★5 地震1件（q）から、ほしい情報を取り出す -----
function getPlace(q) {
  return q.properties.place;                // 見本：場所（place）を取り出す
}
function getMag(q) {
  return 0;                                 // ★5 大きさ（mag）を取り出す
}
function getDepth(q) {
  return q.geometry.coordinates[2];         // 見本：深さを取り出す（3番目なので [2]）
}

// ----- ★6 地球の場所を、画面の場所に直す -----
function getX(lon) {
  return (lon + 360) % 360;                 // 見本：経度 → 横の位置
}
function getY(lat) {
  return 90;                                // ★6 緯度（lat） → たての位置
}

// ----- ★7 1文字の謎 -----
const LIMIT = 10;                           // 深さの境目（km）。STEP 7 で、ほかの数字に変えてみよう
function isUnder(depth) {
  return depth < LIMIT;                     // 見本：LIMIT「未満」
}
function isUpTo(depth) {
  return depth < LIMIT;                     // ★7 LIMIT「以下」にする
}

// ----- ★8 どこのデータを読む？ -----
const DATA_URL = "data/observation.json";   // ★8 近藤の保存データ → いまの地球のデータ



// =====================================================
//  ここから下は、直さなくてOK（読んでみるのは大歓迎！）
// =====================================================
const el = (id) => document.getElementById(id);
let quakes = [];

// JSON を取りに行く
async function load(url) {
  const res = await fetch(url);                         // 返事が届くまで待つ
  if (!res.ok) throw new Error("HTTP " + res.status);   // 失敗の返事なら、止める
  return res.json();                                    // JSON を、JavaScript で使える形にする
}

async function start() {
  let data;
  let live = DATA_URL.startsWith("https");
  try {
    data = await load(DATA_URL);
  } catch (error) {
    console.warn("データが取れなかったので、保存データを使います", error);
    el("load-error").classList.remove("d-none");
    data = await load("data/observation.json");
    live = false;
  }
  quakes = data.features.filter((q) => q.properties.type === "earthquake");

  el("status").textContent = live ? "いまのデータ" : "保存データ";
  el("status").className = "badge " + (live ? "text-bg-success" : "text-bg-warning");
  el("generated").textContent = new Date(data.metadata.generated).toLocaleString("ja-JP");

  showCards();
  drawMap();
  showBars();
  checkStars(live);   // check.js の中にある、★の答え合わせ
}

function showCards() {
  let biggest = quakes[0];
  let deepest = quakes[0];
  for (const q of quakes) {
    if (getMag(q) > getMag(biggest)) biggest = q;
    if (getDepth(q) > getDepth(deepest)) deepest = q;
  }
  el("count").textContent = getCount(quakes);
  el("biggest").textContent = "M" + getMag(biggest);
  el("biggest-place").textContent = getPlace(biggest);
  el("deepest").textContent = Math.round(getDepth(deepest)) + "km";
  el("deepest-place").textContent = getPlace(deepest);
}

function drawMap() {
  let dots = "";
  for (const q of quakes) {
    const [lon, lat] = q.geometry.coordinates;          // 経度, 緯度 の順番
    dots += `<circle cx="${getX(lon)}" cy="${getY(lat)}" r="1.2"></circle>`;
  }
  el("map").innerHTML = dots;
}

function showBars() {
  let under = 0;
  let upto = 0;
  for (const q of quakes) {
    if (isUnder(getDepth(q))) under++;
    if (isUpTo(getDepth(q))) upto++;
  }
  setBar("under", LIMIT + "km 未満", under);
  setBar("upto", LIMIT + "km 以下", upto);
  el("diff").textContent = upto - under;
}

function setBar(name, label, n) {
  const percent = n / quakes.length * 100;
  el(name + "-text").textContent = label + "：" + n + "件（" + percent.toFixed(1) + "%）";
  el(name + "-bar").style.width = percent + "%";
  el(name + "-progress").setAttribute("aria-valuenow", percent.toFixed(1));
}

start();
