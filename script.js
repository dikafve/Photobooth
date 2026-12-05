// ===== 1. Konstanta & elemen utama =====
const W = 600,
  SW = 520,
  SH = 382,
  SX = 40,
  SY = 100,
  GAP = 30,
  PI = Math.PI * 2;
let H = 1800;
const $ = (id) => document.getElementById(id),
  cv = $("cv"),
  c = cv.getContext("2d");
const SB_URL = "https://urwlordnhdpazbuelpyz.supabase.co",
  SB_KEY = "sb_publishable_t0xptNGp7XntJoO56OzjSg_vXA2Wao8",
  sb = window.supabase ? window.supabase.createClient(SB_URL, SB_KEY) : null;
// ===== 2. Daftar template (warna, bentuk slot, dekorasi) =====
const T = [
  {
    n: "A",
    bg: "#fbd3da",
    bd: "#f06a8a",
    dash: 1,
    shapes: ["round"],
    tc: "#e8466b",
    deco: "heart",
  },
  {
    n: "B",
    bg: "#1fa3a8",
    bd: "#ffffff",
    shapes: ["round"],
    tc: "#ffffff",
    deco: "dots",
    dc: "#ffffff55",
  },
  {
    n: "C",
    bg: "#bfe6f0",
    bd: "#33556b",
    shapes: ["oval"],
    tc: "#33556b",
    deco: "wave",
  },
  {
    n: "D",
    bg: "#fdf3c8",
    bd: "#e0453f",
    shapes: ["scallop"],
    tc: "#e0453f",
    deco: "grid",
  },
  {
    n: "E",
    bg: "#d6b67f",
    bd: "#ffffff",
    shapes: ["oval", "cat"],
    tc: "#ffffff",
    deco: "dots",
    dc: "#ffe55a99",
  },
];
let cur = 0,
  photos = [null, null, null, null],
  overlay = null,
  overlaySlots = null,
  busy = false,
  stream = null;
// ===== 3. Menggambar strip di canvas (bentuk slot, background, foto, stiker) =====
function path(t, x, y, w, h) {
  c.beginPath();
  if (t == "round") c.roundRect(x, y, w, h, 30);
  else if (t == "oval") c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, PI);
  else if (t == "scallop") {
    c.roundRect(x + 10, y + 10, w - 20, h - 20, 30);
    const r = 14;
    for (let p = x + 40; p < x + w - 30; p += 28) {
      c.moveTo(p + r, y + 10);
      c.arc(p, y + 10, r, 0, PI);
      c.moveTo(p + r, y + h - 10);
      c.arc(p, y + h - 10, r, 0, PI);
    }
    for (let p = y + 40; p < y + h - 30; p += 28) {
      c.moveTo(x + 10 + r, p);
      c.arc(x + 10, p, r, 0, PI);
      c.moveTo(x + w - 10 + r, p);
      c.arc(x + w - 10, p, r, 0, PI);
    }
  } else {
    c.roundRect(x, y + 60, w, h - 60, 60);
    c.moveTo(x + 30, y + 110);
    c.lineTo(x + 70, y);
    c.lineTo(x + 190, y + 70);
    c.closePath();
    c.moveTo(x + w - 190, y + 70);
    c.lineTo(x + w - 70, y);
    c.lineTo(x + w - 30, y + 110);
    c.closePath();
  }
}
function bg(t) {
  c.fillStyle = t.bg;
  c.fillRect(0, 0, W, H);
  if (t.deco == "dots") {
    c.fillStyle = t.dc;
    for (let y = 0; y < H; y += 70)
      for (let x = ((y / 70) % 2) * 35; x < W; x += 70) {
        c.beginPath();
        c.arc(x, y, 8, 0, PI);
        c.fill();
      }
  }
  if (t.deco == "grid") {
    c.strokeStyle = "#f2b866";
    c.globalAlpha = 0.5;
    c.lineWidth = 2;
    for (let i = 0; i < W; i += 40) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, H);
      c.stroke();
    }
    for (let i = 0; i < H; i += 40) {
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(W, i);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (t.deco == "wave") {
    c.strokeStyle = "#ffffff99";
    c.lineWidth = 3;
    for (let y = 20; y < H; y += 36) {
      c.beginPath();
      for (let x = 0; x <= W; x += 30)
        c.quadraticCurveTo(x + 15, y + ((x / 30) % 2 ? -10 : 10), x + 30, y);
      c.stroke();
    }
  }
  if (t.deco == "heart") {
    c.fillStyle = "#fff";
    c.globalAlpha = 0.7;
    c.font = "28px sans-serif";
    for (let y = 40; y < H; y += 90)
      for (let x = ((y / 90) % 2) * 40 + 20; x < W; x += 80)
        c.fillText("♥", x, y);
    c.globalAlpha = 1;
  }
}
function cover(img, x, y, w, h) {
  const r = Math.max(w / img.width, h / img.height),
    iw = w / r,
    ih = h / r;
  c.drawImage(
    img,
    (img.width - iw) / 2,
    (img.height - ih) / 2,
    iw,
    ih,
    x,
    y,
    w,
    h,
  );
}
function detectOverlaySlots(img, targetW, targetH) {
  const sw = 300,
    sh = Math.max(1, Math.round((300 * targetH) / targetW));
  const oc = document.createElement("canvas");
  oc.width = sw;
  oc.height = sh;
  const ox = oc.getContext("2d", { willReadFrequently: true });
  ox.drawImage(img, 0, 0, sw, sh);
  const d = ox.getImageData(0, 0, sw, sh).data;
  const isT = (p) => d[p * 4 + 3] < 128;
  const ext = new Uint8Array(sw * sh);
  const st = [];
  const pushExt = (p) => {
    if (!ext[p] && isT(p)) {
      ext[p] = 1;
      st.push(p);
    }
  };
  for (let x = 0; x < sw; x++) {
    pushExt(x);
    pushExt((sh - 1) * sw + x);
  }
  for (let y = 0; y < sh; y++) {
    pushExt(y * sw);
    pushExt(y * sw + sw - 1);
  }
  while (st.length) {
    const q = st.pop(),
      x = q % sw;
    if (x > 0) pushExt(q - 1);
    if (x < sw - 1) pushExt(q + 1);
    if (q >= sw) pushExt(q - sw);
    if (q < sw * sh - sw) pushExt(q + sw);
  }
  const seen = new Uint8Array(sw * sh);
  const boxes = [];
  for (let p = 0; p < sw * sh; p++) {
    if (ext[p] || seen[p] || !isT(p)) continue;
    const qst = [p];
    seen[p] = 1;
    let x0 = sw,
      y0 = sh,
      x1 = 0,
      y1 = 0,
      a = 0;
    while (qst.length) {
      const q = qst.pop(),
        x = q % sw,
        y = (q / sw) | 0;
      a++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const r of [q - 1, q + 1, q - sw, q + sw]) {
        if (
          r >= 0 &&
          r < sw * sh &&
          !ext[r] &&
          !seen[r] &&
          isT(r) &&
          Math.abs((r % sw) - x) < 2
        ) {
          seen[r] = 1;
          qst.push(r);
        }
      }
    }
    if (x1 - x0 >= 10 && y1 - y0 >= 10 && a > sw * sh * 0.01) {
      boxes.push({ x0, y0, x1, y1, a });
    }
  }
  if (boxes.length) {
    boxes.sort((a, b) => b.a - a.a);
    const top = boxes.slice(0, 4);
    top.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
    return top.map((b) => ({
      x: Math.floor((b.x0 * targetW) / sw),
      y: Math.floor((b.y0 * targetH) / sh),
      w: Math.ceil(((b.x1 - b.x0 + 1) * targetW) / sw),
      h: Math.ceil(((b.y1 - b.y0 + 1) * targetH) / sh),
    }));
  }
  const padX = Math.round(targetW * 0.067),
    padY = Math.round(targetH * 0.055),
    gap = Math.round(targetH * 0.017),
    slotW = targetW - padX * 2,
    slotH = Math.max(40, Math.round((targetH - padY * 2 - gap * 3) / 4));
  return Array.from({ length: 4 }, (_, i) => ({
    x: padX,
    y: padY + i * (slotH + gap),
    w: slotW,
    h: slotH,
  }));
}
function draw(showHandles = true) {
  c.clearRect(0, 0, W, H);
  if (overlay) {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, W, H);
    const slots = overlaySlots || detectOverlaySlots(overlay, W, H);
    for (let i = 0; i < Math.min(4, slots.length); i++) {
      const sl = slots[i],
        bx = Math.max(0, sl.x - 2),
        by = Math.max(0, sl.y - 2),
        bw = Math.min(W - bx, sl.w + 4),
        bh = Math.min(H - by, sl.h + 4);
      c.save();
      c.beginPath();
      c.rect(bx, by, bw, bh);
      c.clip();
      c.fillStyle = "#f4f4f4";
      c.fillRect(bx, by, bw, bh);
      if (photos[i]) cover(photos[i], bx, by, bw, bh);
      else {
        c.fillStyle = "#bbb";
        c.font = "700 70px sans-serif";
        c.textAlign = "center";
        c.fillText(i + 1, sl.x + sl.w / 2, sl.y + sl.h / 2 + 24);
      }
      c.restore();
    }
    c.drawImage(overlay, 0, 0, W, H);
  } else {
    const t = T[cur];
    bg(t);
    for (let i = 0; i < 4; i++) {
      const y = SY + i * (SH + GAP),
        s = t.shapes[i % t.shapes.length];
      c.save();
      path(s, SX, y, SW, SH);
      c.lineWidth = 18;
      c.lineJoin = "round";
      c.strokeStyle = t.bd;
      if (t.dash) c.setLineDash([22, 12]);
      c.stroke();
      c.setLineDash([]);
      c.clip();
      c.fillStyle = "#f4f4f4";
      c.fillRect(SX, y, SW, SH);
      if (photos[i]) cover(photos[i], SX, y, SW, SH);
      else {
        c.fillStyle = "#bbb";
        c.font = "700 70px sans-serif";
        c.textAlign = "center";
        c.fillText(i + 1, SX + SW / 2, y + SH / 2 + 24);
      }
      c.restore();
    }
    c.textAlign = "center";
    c.fillStyle = t.tc;
    c.font = '800 46px "Trebuchet MS",sans-serif';
    c.fillText("PHOTOBOOTH", W / 2, 66);
    c.font = '600 24px "Trebuchet MS",sans-serif';
    c.fillText(
      new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      W / 2,
      H - 34,
    );
  }
  for (const s of stickers) {
    c.save();
    c.translate(s.x, s.y);
    c.rotate(s.r || 0);
    c.drawImage(s.img, -s.s / 2, -sh(s) / 2, s.s, sh(s));
    c.restore();
  }
  if (showHandles && sel >= 0 && stickers[sel]) {
    const s = stickers[sel],
      hw = s.s / 2,
      hh = sh(s) / 2,
      ry = -hh - 36;
    c.save();
    c.translate(s.x, s.y);
    c.rotate(s.r || 0);
    c.strokeStyle = "#8b3dff";
    c.lineWidth = 3;
    c.strokeRect(-hw, -hh, s.s, sh(s));
    c.beginPath();
    c.moveTo(0, -hh);
    c.lineTo(0, ry);
    c.stroke();
    c.fillStyle = "#fff";
    for (const [cx, cy] of [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ]) {
      c.beginPath();
      c.arc(cx, cy, 10, 0, PI);
      c.fill();
      c.stroke();
    }
    c.beginPath();
    c.arc(0, ry, 13, 0, PI);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, ry, 6, 0.4, PI - 1.1);
    c.lineWidth = 2.2;
    c.stroke();
    c.restore();
  }
}

// ===== 4. Kamera & alur pengambilan foto satu per satu =====
function tile(src, sw, sh, mirror) {
  const k = document.createElement("canvas");
  k.width = 800;
  k.height = 600;
  const x = k.getContext("2d");
  x.filter = $("fi").value;
  if (mirror) {
    x.translate(800, 0);
    x.scale(-1, 1);
  }
  const r = Math.max(800 / sw, 600 / sh),
    iw = 800 / r,
    ih = 600 / r;
  x.drawImage(src, (sw - iw) / 2, (sh - ih) / 2, iw, ih, 0, 0, 800, 600);
  return k;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = -1;
function ui() {
  const n = photos.filter(Boolean).length,
    k = photos.indexOf(null);
  $("go").textContent =
    n == 0
      ? "Mulai sesi (4 foto)"
      : k < 0
        ? "Semua foto selesai"
        : "Lanjut foto " + (k + 1);
  $("go").disabled = busy || k < 0;
  $("rt").style.display = last >= 0 && photos[last] ? "" : "none";
  $("rt").disabled = busy;
  $("rt").textContent = "Ulang foto " + (last + 1);
}
async function shoot(i) {
  const v = $("v");
  if (!stream || !v.videoWidth) {
    alert("Kamera belum aktif. Izinkan akses kamera atau pakai Upload foto.");
    return;
  }
  busy = true;
  ui();
  for (let n = 3; n > 0; n--) {
    $("cd").textContent = n;
    await sleep(1000);
  }
  $("cd").textContent = "";
  $("fl").style.opacity = 0.9;
  photos[i] = tile(v, v.videoWidth, v.videoHeight, true);
  last = i;
  draw();
  await sleep(350);
  $("fl").style.opacity = 0;
  busy = false;
  ui();
}
async function cam() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 } },
      audio: false,
    });
    $("v").srcObject = stream;
    $("msg").style.display = "none";
  } catch (e) {
    $("msg").textContent =
      "Kamera tidak bisa diakses. Izinkan akses kamera atau pakai tombol Upload foto.";
  }
}
$("tp").innerHTML = T.map(
  (t, i) => `<button data-i="${i}" class="${i ? "" : "on"}">${t.n}</button>`,
).join("");
$("tp").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  cur = +b.dataset.i;
  [...$("tp").children].forEach((x, i) => x.classList.toggle("on", i == cur));
  draw();
};
$("go").onclick = () => {
  if (busy) return;
  const k = photos.indexOf(null);
  if (k >= 0) shoot(k);
};
$("rt").onclick = () => {
  if (busy || last < 0) return;
  photos[last] = null;
  last = -1;
  draw();
  ui();
};
$("rst").onclick = () => {
  if (!busy) {
    photos = [null, null, null, null];
    last = -1;
    draw();
    ui();
  }
};
$("fi").onchange = () => {
  $("v").style.filter = $("fi").value;
};
$("v").style.filter = $("fi").value;
$("up").onchange = async (e) => {
  const fs = [...e.target.files].slice(0, 4);
  let j = 0;
  for (const f of fs) {
    const im = await createImageBitmap(f);
    const k = photos.indexOf(null);
    const idx = k < 0 ? j % 4 : k;
    photos[idx] = tile(im, im.width, im.height, false);
    j++;
  }
  e.target.value = "";
  last = -1;
  draw();
  ui();
};
$("ov").onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  const url = URL.createObjectURL(f);
  const im = new Image();
  im.onload = () => {
    URL.revokeObjectURL(url);
    overlay = im;
    H = Math.max(300, Math.min(3600, Math.round((W * im.height) / im.width)));
    cv.width = W;
    cv.height = H;
    cv.style.aspectRatio = `${W} / ${H}`;
    overlaySlots = detectOverlaySlots(im, W, H);
    draw();
  };
  im.onerror = () => {
    URL.revokeObjectURL(url);
    alert("Gagal membaca file template.");
  };
  im.src = url;
};
$("ovx").onclick = () => {
  overlay = null;
  overlaySlots = null;
  H = 1800;
  cv.width = W;
  cv.height = H;
  cv.style.aspectRatio = "";
  draw();
};
$("done").onclick = () => {
  draw(false);
  $("ri").src = cv.toDataURL("image/png");
  draw(true);
  $("res").style.display = "flex";
};
$("rc").onclick = () => ($("res").style.display = "none");
// ===== 5. Stiker: potong lembar otomatis, palet, seret / ubah ukuran / putar =====
let stickers = [],
  pal = [],
  sel = -1,
  drag = false;
const sh = (s) => (s.img.height * s.s) / s.img.width;
function setStStatus(msg) {
  const el = $("st-status");
  if (el) el.textContent = msg || "";
}
function reindexPal() {
  [...$("st").children].forEach((wrap, idx) => {
    const im = wrap.querySelector("img");
    if (im) im.dataset.i = idx;
  });
}
function addPal(imgEl, id = null) {
  const item = { id, img: imgEl };
  pal.push(item);
  const idx = pal.length - 1;
  const wrap = document.createElement("div");
  wrap.className = "st-item";
  const im = document.createElement("img");
  im.src = imgEl instanceof HTMLCanvasElement ? imgEl.toDataURL("image/png") : imgEl.src;
  im.dataset.i = idx;
  const del = document.createElement("button");
  del.type = "button";
  del.className = "st-del";
  del.title = "Hapus stiker";
  del.textContent = "×";
  del.onclick = async (ev) => {
    ev.stopPropagation();
    if (!confirm("Hapus stiker ini dari database?")) return;
    const curIdx = +im.dataset.i;
    const target = pal[curIdx];
    if (target && target.id && sb) {
      setStStatus("Menghapus stiker...");
      const { error } = await sb.from("stickers").delete().eq("id", target.id);
      if (error) {
        setStStatus("Gagal menghapus stiker.");
        return;
      }
    }
    pal.splice(curIdx, 1);
    wrap.remove();
    reindexPal();
    setStStatus(pal.length ? `${pal.length} stiker tersedia.` : "Belum ada stiker.");
  };
  wrap.appendChild(im);
  wrap.appendChild(del);
  $("st").appendChild(wrap);
  return item;
}
function resizeSticker(k, maxDim = 400) {
  const m = Math.max(k.width, k.height);
  if (m <= maxDim) return k;
  const r = maxDim / m,
    out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(k.width * r));
  out.height = Math.max(1, Math.round(k.height * r));
  out.getContext("2d").drawImage(k, 0, 0, out.width, out.height);
  return out;
}
async function saveSticker(k, item) {
  if (!sb) return;
  const dataUrl = k.toDataURL("image/png");
  const { data, error } = await sb
    .from("stickers")
    .insert({ image_data: dataUrl })
    .select("id")
    .single();
  if (!error && data) item.id = data.id;
  else if (error) console.error("Gagal simpan stiker:", error);
}
async function loadStickers() {
  if (!sb) {
    setStStatus("Mode offline (database tidak terhubung).");
    return;
  }
  setStStatus("Memuat stiker dari database...");
  const { data, error } = await sb
    .from("stickers")
    .select("id, image_data")
    .order("created_at", { ascending: true });
  if (error) {
    setStStatus("Gagal memuat stiker dari database.");
    console.error(error);
    return;
  }
  if (!data || !data.length) {
    setStStatus("Belum ada stiker di database. Upload stiker untuk menyimpan.");
    return;
  }
  await Promise.all(
    data.map(
      (row) =>
        new Promise((resolve) => {
          const im = new Image();
          im.onload = () => {
            addPal(im, row.id);
            resolve();
          };
          im.onerror = () => resolve();
          im.src = row.image_data;
        }),
    ),
  );
  setStStatus(`${pal.length} stiker dimuat dari database.`);
}
async function split(file) {
  const im = await createImageBitmap(file),
    sc = Math.min(1, 300 / Math.max(im.width, im.height)),
    w = Math.round(im.width * sc),
    h = Math.round(im.height * sc);
  const sm = document.createElement("canvas");
  sm.width = w;
  sm.height = h;
  const sx = sm.getContext("2d", { willReadFrequently: true });
  sx.drawImage(im, 0, 0, w, h);
  const d = sx.getImageData(0, 0, w, h).data,
    B = [d[0], d[1], d[2]];
  let m = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++)
    m[p] =
      Math.abs(d[p * 4] - B[0]) +
        Math.abs(d[p * 4 + 1] - B[1]) +
        Math.abs(d[p * 4 + 2] - B[2]) >
      40
        ? 1
        : 0;
  for (let k = 0; k < 3; k++) {
    const n = m.slice();
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (m[p] || m[p - 1] || m[p + 1] || m[p - w] || m[p + w]) n[p] = 1;
      }
    m = n;
  }
  const lab = new Uint8Array(w * h),
    boxes = [];
  for (let p = 0; p < w * h; p++) {
    if (!m[p] || lab[p]) continue;
    const st = [p];
    let x0 = w,
      y0 = h,
      x1 = 0,
      y1 = 0,
      a = 0;
    lab[p] = 1;
    while (st.length) {
      const q = st.pop(),
        x = q % w,
        y = (q / w) | 0;
      a++;
      x < x0 && (x0 = x);
      x > x1 && (x1 = x);
      y < y0 && (y0 = y);
      y > y1 && (y1 = y);
      for (const r of [q - 1, q + 1, q - w, q + w])
        if (
          r >= 0 &&
          r < w * h &&
          m[r] &&
          !lab[r] &&
          Math.abs((r % w) - x) < 2
        ) {
          lab[r] = 1;
          st.push(r);
        }
    }
    if (x1 - x0 >= 18 && y1 - y0 >= 18 && a > 300) boxes.push([x0, y0, x1, y1]);
  }
  // gambar tunggal tanpa komponen terdeteksi: pakai seluruh gambar
  if (!boxes.length) boxes.push([0, 0, w - 1, h - 1]);
  for (const [x0, y0, x1, y1] of boxes) {
    const X = Math.floor(x0 / sc),
      Y = Math.floor(y0 / sc),
      cw = Math.min(im.width - X, Math.ceil((x1 - x0 + 1) / sc)),
      ch = Math.min(im.height - Y, Math.ceil((y1 - y0 + 1) / sc));
    const k = document.createElement("canvas");
    k.width = cw;
    k.height = ch;
    const cx = k.getContext("2d", { willReadFrequently: true });
    cx.drawImage(im, X, Y, cw, ch, 0, 0, cw, ch);
    const id = cx.getImageData(0, 0, cw, ch),
      D = id.data,
      seen = new Uint8Array(cw * ch),
      st = [];
    const isb = (p) =>
      Math.abs(D[p * 4] - B[0]) +
        Math.abs(D[p * 4 + 1] - B[1]) +
        Math.abs(D[p * 4 + 2] - B[2]) <
      30;
    const push = (p) => {
      if (!seen[p] && isb(p)) {
        seen[p] = 1;
        st.push(p);
      }
    };
    for (let x = 0; x < cw; x++) {
      push(x);
      push((ch - 1) * cw + x);
    }
    for (let y = 0; y < ch; y++) {
      push(y * cw);
      push(y * cw + cw - 1);
    }
    while (st.length) {
      const p = st.pop(),
        x = p % cw;
      D[p * 4 + 3] = 0;
      if (x > 0) push(p - 1);
      if (x < cw - 1) push(p + 1);
      if (p >= cw) push(p - cw);
      if (p < cw * ch - cw) push(p + cw);
    }
    cx.putImageData(id, 0, 0);
    const small = resizeSticker(k);
    const item = addPal(small);
    await saveSticker(small, item);
  }
}
$("su").onchange = async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (!files.length) return;
  setStStatus("Memproses & menyimpan stiker...");
  for (const f of files) await split(f);
  setStStatus(`${pal.length} stiker tersimpan di database.`);
};
$("st").onclick = (e) => {
  if (e.target.closest(".st-del")) return;
  const i = e.target.closest("img");
  if (!i) return;
  stickers.push({
    img: pal[+i.dataset.i].img,
    x: W / 2,
    y: H / 2,
    s: 160,
    r: 0,
  });
  sel = stickers.length - 1;
  draw();
};
$("sd").onclick = () => {
  if (sel >= 0) {
    stickers.splice(sel, 1);
    sel = -1;
    draw();
  }
};
$("sa").onclick = () => {
  stickers = [];
  sel = -1;
  draw();
};
const pt = (e) => {
  const r = cv.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * W) / r.width,
    y: ((e.clientY - r.top) * H) / r.height,
  };
};
const toLocal = (s, p) => {
  const r = s.r || 0,
    dx = p.x - s.x,
    dy = p.y - s.y;
  return {
    lx: dx * Math.cos(r) + dy * Math.sin(r),
    ly: -dx * Math.sin(r) + dy * Math.cos(r),
  };
};
const hitHandle = (s, p) => {
  const { lx, ly } = toLocal(s, p),
    hw = s.s / 2,
    hh = sh(s) / 2;
  if (Math.hypot(lx, ly - (-hh - 36)) <= 22) return "rotate";
  for (const [cx, cy] of [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ])
    if (Math.hypot(lx - cx, ly - cy) <= 22) return "scale";
  return null;
};
let mode = null,
  dragStart = null;
cv.style.touchAction = "none";
cv.onpointerdown = (e) => {
  const p = pt(e);
  if (sel >= 0 && stickers[sel]) {
    const s = stickers[sel],
      h = hitHandle(s, p);
    if (h) {
      mode = h;
      dragStart = {
        s0: s.s,
        d0: Math.max(10, Math.hypot(p.x - s.x, p.y - s.y)),
        r0: s.r || 0,
        a0: Math.atan2(p.y - s.y, p.x - s.x),
      };
      cv.setPointerCapture(e.pointerId);
      draw();
      return;
    }
  }
  sel = -1;
  mode = null;
  for (let i = stickers.length - 1; i >= 0; i--) {
    const s = stickers[i],
      { lx, ly } = toLocal(s, p);
    if (Math.abs(lx) < s.s / 2 && Math.abs(ly) < sh(s) / 2) {
      sel = i;
      mode = "move";
      dragStart = { ox: p.x - s.x, oy: p.y - s.y };
      cv.setPointerCapture(e.pointerId);
      break;
    }
  }
  draw();
};
cv.onpointermove = (e) => {
  const p = pt(e);
  if (!mode) {
    let cur = "default";
    if (sel >= 0 && stickers[sel]) {
      const h = hitHandle(stickers[sel], p);
      if (h === "rotate") cur = "grab";
      else if (h === "scale") cur = "nwse-resize";
    }
    if (cur === "default") {
      for (let i = stickers.length - 1; i >= 0; i--) {
        const s = stickers[i],
          { lx, ly } = toLocal(s, p);
        if (Math.abs(lx) < s.s / 2 && Math.abs(ly) < sh(s) / 2) {
          cur = "move";
          break;
        }
      }
    }
    cv.style.cursor = cur;
    return;
  }
  const s = stickers[sel];
  if (!s) return;
  if (mode === "move") {
    s.x = p.x - dragStart.ox;
    s.y = p.y - dragStart.oy;
  } else if (mode === "scale") {
    const d = Math.max(10, Math.hypot(p.x - s.x, p.y - s.y));
    s.s = Math.max(30, Math.min(560, dragStart.s0 * (d / dragStart.d0)));
  } else if (mode === "rotate") {
    s.r = dragStart.r0 + (Math.atan2(p.y - s.y, p.x - s.x) - dragStart.a0);
  }
  draw();
};
cv.onpointerup = cv.onpointercancel = () => {
  mode = null;
};
// ===== 6. Export PDF (tanpa library) & simpan =====
async function makePdf() {
  draw(false);
  const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.95)),
    jpg = new Uint8Array(await blob.arrayBuffer());
  draw(true);
  const PW = 595.28,
    PH = 841.89,
    k = Math.min((PW - 40) / W, (PH - 40) / H),
    w = W * k,
    h = H * k,
    x = (PW - w) / 2,
    y = (PH - h) / 2;
  const te = new TextEncoder(),
    parts = [],
    off = [];
  let len = 0;
  const add = (d) => {
    const u = typeof d == "string" ? te.encode(d) : d;
    parts.push(u);
    len += u.length;
  };
  const obj = (n, b) => {
    off[n] = len;
    add(n + " 0 obj\n");
    add(b);
    add("\nendobj\n");
  };
  add("%PDF-1.4\n");
  obj(1, "<</Type/Catalog/Pages 2 0 R>>");
  obj(2, "<</Type/Pages/Kids[3 0 R]/Count 1>>");
  obj(
    3,
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PW} ${PH}]/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>`,
  );
  off[4] = len;
  add(
    `4 0 obj\n<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`,
  );
  add(jpg);
  add("\nendstream\nendobj\n");
  const cs = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
  obj(5, `<</Length ${cs.length}>>\nstream\n${cs}\nendstream`);
  const xr = len;
  add("xref\n0 6\n0000000000 65535 f \n");
  for (let i = 1; i <= 5; i++)
    add(String(off[i]).padStart(10, "0") + " 00000 n \n");
  add(`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}
$("pdf").onclick = async () => {
  try {
    const dl = window.claude ? await window.claude.use("downloads") : null;
    const pdf = await makePdf();
    if (dl) await dl.save({ filename: "photobooth.pdf", data: pdf });
    else {
      const u = URL.createObjectURL(pdf),
        a = document.createElement("a");
      a.href = u;
      a.download = "photobooth.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    }
  } catch (e) {
    if (!e || e.code !== "declined")
      alert("Gagal menyimpan PDF: " + ((e && (e.message || e.code)) || e));
  }
};
draw();
ui();
cam();
loadStickers();