// ===== 地球観測室 =====
// ★① 見るデータ。4.5_month は「マグニチュード4.5以上・過去30日間」
//    4.5_week（7日間）や 2.5_day（M2.5以上・24時間）に変えてもOK
const LIVE_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_month.geojson";
const SAVED_URL = "data/observation.json";   // 調べた日に保存しておいたデータ

// document.getElementById を短く書くための関数
const el = (id) => document.getElementById(id);

let quakes = [];   // 地震の一覧（全部の関数から使う）

// ----- データを取りに行く -----
async function load(url) {
  const res = await fetch(url);                               // 返事が届くまで待つ
  if (!res.ok) throw new Error("HTTP " + res.status);         // 404 や 500 の時は失敗にする
  return res.json();                                          // JSON を読める形にする
}

let latest = 0;   // 何回目の読みこみか。ボタンを続けて押された時、古い返事を捨てるために使う

async function start(useSaved) {
  const request = ++latest;
  el("loading").classList.remove("d-none");
  el("error").classList.add("d-none");
  let data;
  let saved = useSaved;
  try {
    data = await load(useSaved ? SAVED_URL : LIVE_URL);
  } catch (error) {
    if (request !== latest) return;
    console.warn("取得できなかったので、保存データを使います", error);
    try {
      data = await load(SAVED_URL);
      saved = true;
    } catch (error2) {
      if (request !== latest) return;
      el("loading").classList.add("d-none");
      el("error").classList.remove("d-none");
      return;
    }
  }
  if (request !== latest) return;   // あとから別のボタンが押されていたら、この返事は使わない
  el("loading").classList.add("d-none");

  // 地震だけを残す（データには、爆発などの記録がまざることがある）
  quakes = data.features.filter((q) => q.properties.type === "earthquake");

  el("status").textContent = saved ? "保存データ" : "最新データ";
  el("status").className = "badge " + (saved ? "text-bg-warning" : "text-bg-success");
  el("generated").textContent = new Date(data.metadata.generated).toLocaleString("ja-JP");

  showCards();
  drawMap();
  drawDepth();
  showBorder();
  showTop();
}

// ----- ★② 上の3枚のカード -----
function showCards() {
  let maxMag = quakes[0];
  let deepest = quakes[0];
  for (const q of quakes) {
    if (q.properties.mag > maxMag.properties.mag) maxMag = q;
    if (q.geometry.coordinates[2] > deepest.geometry.coordinates[2]) deepest = q;
  }
  el("count").textContent = quakes.length;
  el("max-mag").textContent = "M" + maxMag.properties.mag.toFixed(1);
  el("max-mag-place").textContent = maxMag.properties.place;
  el("deepest").textContent = Math.round(deepest.geometry.coordinates[2]) + "km";
  el("deepest-place").textContent = deepest.properties.place;
}

// ----- ★③ 地図のない世界地図：緯度と経度のところに、点を打つだけ -----
function drawMap() {
  let dots = "";
  quakes.forEach((q, i) => {
    const [lon, lat] = q.geometry.coordinates;   // 経度, 緯度 の順番！
    const x = (lon + 360) % 360;                 // 太平洋がまん中に来るようにずらす
    const y = 90 - lat;                          // 画面は下へ行くほど y が大きいので、ひっくり返す
    const r = q.properties.mag >= 6 ? 2.2 : 1;
    dots += `<circle cx="${x}" cy="${y}" r="${r}" data-i="${i}"></circle>`;
  });
  el("map").innerHTML = dots;
}

// ----- ★④ 地下をのぞく：横は経度、たては深さ -----
function drawDepth() {
  const limit = Number(el("zoom").value);        // つまみで決めた「何km まで見るか」
  el("zoom-label").textContent = limit + "km";
  let parts = "";
  for (let i = 1; i <= 4; i++) {                 // 目もりを4本
    const y = 180 * i / 4;
    parts += `<line x1="0" x2="360" y1="${y}" y2="${y}"></line>`;
    parts += `<text x="3" y="${y - 2}">${limit * i / 4}km</text>`;
  }
  quakes.forEach((q, i) => {
    const [lon, , depth] = q.geometry.coordinates;
    if (depth > limit) return;                   // 見る範囲より深いものは打たない
    const x = (lon + 360) % 360;
    const y = depth / limit * 180;
    parts += `<circle cx="${x}" cy="${y}" r="1" data-i="${i}"></circle>`;
  });
  el("depth").innerHTML = parts;
}

// ----- ★⑤ 1文字の謎：< と <= で数えくらべる -----
function countDepth(limit) {
  let under = 0;   // 未満
  let upto = 0;    // 以下
  for (const q of quakes) {
    const depth = q.geometry.coordinates[2];
    if (depth < limit) under++;
    if (depth <= limit) upto++;
  }
  return { under, upto, diff: upto - under };
}

function showBorder() {
  const limit = Number(el("border").value);
  const result = countDepth(limit);
  el("border-label").textContent = limit + "km";
  setBar("under", "depth < " + limit, result.under);
  setBar("upto", "depth <= " + limit, result.upto);
  el("diff").textContent = result.diff === 0
    ? "差は 0 件。この深さでは、= を付けても変わりません。"
    : "= を1文字足しただけで、" + result.diff + " 件増えました。";
}

function setBar(name, label, n) {
  const percent = quakes.length === 0 ? 0 : n / quakes.length * 100;   // 分母は、地震の全部の件数
  el(name + "-text").textContent = label + "：" + n + "件（" + percent.toFixed(1) + "%）";
  el(name + "-bar").style.width = percent + "%";
  el(name + "-progress").setAttribute("aria-valuenow", percent.toFixed(1));
}

// ----- ★⑥ 大きい順の表と、くわしい情報の小窓（モーダル） -----
function showTop() {
  const top = quakes
    .map((q, i) => ({ q, i }))
    .sort((a, b) => b.q.properties.mag - a.q.properties.mag)
    .slice(0, 10);
  el("top").replaceChildren(...top.map(({ q, i }) => {
    const tr = document.createElement("tr");
    [ "M" + q.properties.mag.toFixed(1), Math.round(q.geometry.coordinates[2]) + "km", q.properties.place ].forEach((text) => {
      const td = document.createElement("td");
      td.textContent = text;                     // よそから来た文字は、innerHTML ではなく textContent で入れる
      tr.append(td);
    });
    const td = document.createElement("td");
    const button = document.createElement("button");
    button.className = "btn btn-sm btn-outline-warning";
    button.textContent = "見る";
    button.dataset.i = i;
    td.append(button);
    tr.append(td);
    return tr;
  }));
}

function openDetail(i) {
  const q = quakes[i];
  const [lon, lat, depth] = q.geometry.coordinates;
  el("d-title").textContent = "M" + q.properties.mag.toFixed(1) + "　" + q.properties.place;
  el("d-time").textContent = new Date(q.properties.time).toLocaleString("ja-JP");
  el("d-depth").textContent = depth + "km";
  el("d-pos").textContent = "緯度 " + lat + " ／ 経度 " + lon;
  el("d-id").textContent = q.id;
  bootstrap.Modal.getOrCreateInstance(el("detail")).show();
}

// ----- 押された時・動かされた時 -----
el("zoom").addEventListener("input", drawDepth);
el("border").addEventListener("input", showBorder);
el("reload").addEventListener("click", () => start(false));
el("use-saved").addEventListener("click", () => start(true));
for (const id of ["map", "depth", "top"]) {
  el(id).addEventListener("click", (e) => {
    if (e.target.dataset.i) openDetail(Number(e.target.dataset.i));
  });
}

start(false);
