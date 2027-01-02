// Link pendek: membuat, mengatur, dan kode QR. Aturannya diperiksa script Google "Link pendek"; halaman ini hanya menampilkan hasilnya.
(() => {
  const $ = s => document.querySelector(s), K = PORTAL_CONFIG.link;
  // Link yang dibawa tombol bookmark ada di bagian # alamat, jadi tidak pernah terkirim ke server. Disimpan dulu, karena login bisa memindahkan halaman.
  const TITIP = "portal-link-titip";
  if (location.hash.startsWith("#u=")) {
    try { sessionStorage.setItem(TITIP, decodeURIComponent(location.hash.slice(3)).slice(0, 2000)); } catch {}
    history.replaceState(null, "", location.pathname + location.search);
  }
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) e.setAttribute(k, sifat[k]); return e; };
  const PESAN = {
    URL: "Tempel alamat lengkap yang diawali https://.", NAMA: "Pakai 3 sampai 40 huruf kecil, angka, atau tanda hubung.",
    NAMA_DIPAKAI: "Nama itu sudah dipakai. Coba nama lain.", TANGGAL: "Pilih tanggal mulai hari ini. Untuk berkas yang bisa dibuka siapa pun, paling lama satu tahun.",
    PERLU_TANGGAL: "Isi tanggal berakhir, karena berkas ini mungkin bisa dibuka tanpa login.",
    JADI_TERBUKA: "Tujuan baru itu mungkin bisa dibuka tanpa login, sedangkan nama link ini mudah ditebak. Buat link baru untuk berkas itu.",
    BATAS: "Terlalu banyak link dalam satu jam. Coba lagi nanti.", PENUH: "Tempat penyimpanan link penuh. Hapus link yang sudah tidak dipakai.",
    TIDAK_ADA: "Link ini sudah berubah. Muat ulang halaman.", LOGIN: "Login perlu diperbarui. Tekan Keluar, lalu masuk kembali.", TIDAK_TERDAFTAR: "Akun Anda belum terdaftar di portal."
  };
  const kata = e => PESAN[e.message] || "Belum berhasil. Periksa koneksi, lalu coba lagi.";
  const alamat = n => K.alamat + n, tampak = n => alamat(n).replace(/^https:\/\//, "");
  const tgl = t => new Date(t + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const hari = n => { const d = new Date(Date.now() + n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const keadaan = x => x.mati ? "Nonaktif" : x.berakhir && x.berakhir < hari(0) ? "Berakhir" : "";

  async function kirim(isi) {
    const r = await (await fetch(K.skrip, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", body: JSON.stringify(isi) })).json();
    if (r.galat) throw new Error(r.galat);
    return r;
  }
  async function minta(aksi, isi = {}) {
    try { return await kirim({ ...isi, aksi, ...await Masuk.kredensial() }); }
    catch (e) { if (e.message !== "LOGIN") throw e; return kirim({ ...isi, aksi, ...await Masuk.kredensial(true) }); }
  }

  /* ---------- kode QR: koreksi galat tertinggi, logo menutup sekitar 5% ---------- */
  let pustaka = null;
  const muatQr = () => pustaka ||= new Promise((ok, gagal) => { const s = document.createElement("script"); s.src = "qr.js?v=" + K.rilisQr; s.onload = ok; s.onerror = () => { pustaka = null; gagal(new Error("QR")); }; document.head.append(s); });
  const logo = (() => { let j; return () => j ||= new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { j = null; gagal(new Error("QR")); }; i.src = "logo-tj.png"; }); })();
  const NAVY = "#0B1B3A", TEPI = 4;
  async function modul(teks) { await muatQr(); const q = qrcode(0, "H"); q.addData(teks, "Byte"); q.make(); return q; }
  // Kotak logo memakai ukuran dalam satuan titik QR, dibulatkan supaya tidak memotong titik di tepinya.
  const kotak = n => { let l = Math.round(n * .27), t = Math.round(n * .2); if ((n - l) % 2) l++; if ((n - t) % 2) t++; return { x: (n - l) / 2, y: (n - t) / 2, l, t }; };
  async function kanvas(teks, sisi) {
    const q = await modul(teks), g = await logo(), n = q.getModuleCount(), u = Math.max(1, Math.round(sisi / (n + 2 * TEPI))), c = document.createElement("canvas"), x = c.getContext("2d"), k = kotak(n), di = a => (a + TEPI) * u;
    c.width = c.height = (n + 2 * TEPI) * u; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = NAVY;
    for (let r = 0; r < n; r++) for (let s = 0; s < n; s++) if (q.isDark(r, s)) x.fillRect(di(s), di(r), u, u);
    x.fillStyle = "#fff"; x.fillRect(di(k.x), di(k.y), k.l * u, k.t * u); x.fillStyle = NAVY; x.beginPath(); x.roundRect(di(k.x) + u * .5, di(k.y) + u * .5, (k.l - 1) * u, (k.t - 1) * u, u); x.fill();
    const t = (k.t - 2.4) * u, l = Math.min(t * g.width / g.height, (k.l - 2) * u), tt = l * g.height / g.width; x.imageSmoothingQuality = "high"; x.drawImage(g, c.width / 2 - l / 2, c.height / 2 - tt / 2, l, tt);
    return c;
  }
  async function svg(teks) {
    const q = await modul(teks), g = await logo(), n = q.getModuleCount(), k = kotak(n), s = n + 2 * TEPI, c = document.createElement("canvas"); let d = "";
    c.width = g.width; c.height = g.height; c.getContext("2d").drawImage(g, 0, 0);
    for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) if (q.isDark(r, i)) { let p = 1; while (i + p < n && q.isDark(r, i + p)) p++; d += `M${i + TEPI} ${r + TEPI}h${p}v1h-${p}z`; i += p; }
    const l = Math.min((k.t - 2.4) * g.width / g.height, k.l - 2), t = l * g.height / g.width;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="1200" height="1200"><path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="${NAVY}" shape-rendering="crispEdges" d="${d}"/><path fill="#fff" d="M${k.x + TEPI} ${k.y + TEPI}h${k.l}v${k.t}h-${k.l}z"/><rect fill="${NAVY}" x="${k.x + TEPI + .5}" y="${k.y + TEPI + .5}" width="${k.l - 1}" height="${k.t - 1}" rx="1"/><image href="${c.toDataURL()}" x="${s / 2 - l / 2}" y="${s / 2 - t / 2}" width="${l}" height="${t}"/></svg>`;
  }
  function unduh(blob, nama) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }

  /* ---------- halaman ---------- */
  let data = null, jemput = null, cari = "", terbaru = "", jenis = "", urutPeriksa = 0;
  const kabar = t => { const k = $("#link-kabar"); k.textContent = t; k.classList.add("ada"); clearTimeout(kabar.j); kabar.j = setTimeout(() => k.classList.remove("ada"), 3200); };
  async function salin(teks, tombol) {
    try { await navigator.clipboard.writeText(teks); kabar("Link tersalin"); } catch { getSelection().selectAllChildren(tombol.closest("[data-link]").querySelector(".lk-nama")); kabar("Tekan Ctrl+C untuk menyalin"); }
  }
  const tombol = (teks, f, kelas = "teks") => { const b = el("button", teks, kelas, { type: "button" }); b.addEventListener("click", () => f(b)); return b; };
  // Hapus meminta tekan dua kali.
  const yakin = (teks, tanya, f) => tombol(teks, b => { if (b.dataset.yakin) return f(b); b.dataset.yakin = 1; b.textContent = tanya; b.classList.add("yakin"); setTimeout(() => { delete b.dataset.yakin; b.textContent = teks; b.classList.remove("yakin"); }, 4000); });

  function hasil(x) {
    const w = $("#link-hasil"); w.hidden = !x; if (!x) return;
    const q = el("div", null, "lk-qr"), a = alamat(x.nama);
    w.replaceChildren(el("div", [el("h2", "Link siap dibagikan"), el("p", tampak(x.nama), "lk-nama"), x.judul ? el("p", x.judul, "mut") : null,
      el("p", x.jenis === "terbuka" && !x.umum ? `Siapa pun yang menerima link ini bisa membuka berkasnya sampai ${tgl(x.berakhir)}.` : x.jenis === "login" ? "SharePoint tetap meminta login, jadi hanya orang yang Anda beri akses yang bisa membuka berkasnya." : "Siapa pun bisa membuka link ini.", "mut"),
      el("div", [tombol("Salin link", b => salin(a, b), "btn"), tombol("Unduh QR (PNG)", async () => (await kanvas(a, 1200)).toBlob(b => unduh(b, "qr-" + x.nama + ".png")), "btn g"), tombol("SVG untuk cetak", async () => unduh(new Blob([await svg(a)], { type: "image/svg+xml" }), "qr-" + x.nama + ".svg"), "btn g")], "tombol")], "lk-teks"), q);
    w.dataset.link = x.nama;
    kanvas(a, 440).then(c => { c.setAttribute("role", "img"); c.setAttribute("aria-label", "Kode QR " + tampak(x.nama)); q.replaceChildren(c); }).catch(() => q.replaceChildren(el("p", "Kode QR belum bisa dibuat. Muat ulang halaman.")));
  }

  function baris(x) {
    const k = keadaan(x), rinci = [x.judul ? null : new URL(x.url).hostname, x.dibuka ? `Dibuka sekitar ${x.dibuka} kali` : "Belum pernah dibuka", x.berakhir && k !== "Berakhir" ? "Sampai " + tgl(x.berakhir) : "", x.milik ? "" : "Oleh " + (x.oleh || "orang lain")].filter(Boolean).join(" · ");
    return el("li", [el("div", [el("p", [el("b", tampak(x.nama), "lk-nama"), k ? el("em", k) : null]), x.judul ? el("p", x.judul) : null, el("small", rinci)]),
      el("div", [tombol("Salin", b => salin(alamat(x.nama), b)), tombol("QR", () => { hasil(x); $("#link-hasil").scrollIntoView({ block: "center" }); }), tombol("Ubah", () => ubah(x))], "aksi")], k ? "redup" : "", { "data-link": x.nama });
  }
  function daftar() {
    const t = cari.trim().toLowerCase(), l = data.link.filter(x => !t || [x.nama, x.judul, x.oleh, x.url].some(v => String(v).toLowerCase().includes(t)));
    $("#link-judul").textContent = data.kelola ? "Semua link tim" : "Link saya"; $("#link-alat").hidden = data.link.length < 6;
    $("#link-daftar").replaceChildren(...l.length ? l.map(baris) : [el("li", data.link.length ? "Tidak ada link yang cocok." : "Belum ada link. Buat yang pertama di atas.", "kosong")]);
  }
  const terima = x => { const i = data.link.findIndex(y => y.nama === x.nama); if (i < 0) data.link.unshift(x); else data.link[i] = x; daftar(); };

  function ubah(x) {
    const d = $("#link-ubah"), f = el("form", null, "form", { novalidate: "" }), g = el("p", "", "galat", { role: "alert" }), s = el("button", "Simpan", "btn", { type: "submit" });
    const isian = (teks, nama, nilai, sifat) => el("label", [teks, Object.assign(el("input", null, "", { name: nama, ...sifat }), { value: nilai })]);
    const kirimUbah = async isi => { g.textContent = ""; s.disabled = true; try { terima((await minta("ubah", { nama: x.nama, ...isi })).link); d.close(); kabar("Perubahan tersimpan"); if ($("#link-hasil").dataset.link === x.nama) hasil(null); } catch (e) { console.error(e); g.textContent = kata(e); } finally { s.disabled = false; } };
    f.append(el("div", [el("h2", "Ubah link"), Object.assign(el("button", "✕", "tutup", { type: "button", "aria-label": "Tutup" }), { onclick: () => d.close() })], "dialog-kop"), el("p", tampak(x.nama) + " tidak berubah, jadi QR yang sudah dicetak tetap berlaku.", "mut"),
      isian("Link tujuan", "url", x.url, { type: "url", maxlength: 2000, spellcheck: "false" }), isian("Keterangan (boleh kosong)", "judul", x.judul, { maxlength: 100 }), isian("Berlaku sampai (boleh kosong)", "berakhir", x.berakhir, { type: "date", min: hari(0) }), g,
      el("div", [s, tombol(x.mati ? "Aktifkan lagi" : "Nonaktifkan", () => kirimUbah({ mati: !x.mati }), "btn g"), yakin("Hapus", "Tekan lagi untuk menghapus", async () => { try { await minta("hapus", { nama: x.nama }); data.link = data.link.filter(y => y.nama !== x.nama); daftar(); hasil(null); d.close(); kabar("Link dihapus"); } catch (e) { g.textContent = kata(e); } })], "tombol"));
    f.addEventListener("submit", e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); kirimUbah({ judul: v.judul, berakhir: v.berakhir, ...v.url.trim() !== x.url ? { url: v.url } : {} }); });
    d.replaceChildren(f); d.showModal();
  }

  /* ---------- formulir ---------- */
  const F = () => $("#link-form");
  function aturJenis(j) {
    jenis = j; const f = F(), jaga = j === "terbuka" && !f.umum.checked;
    $("#link-aman").hidden = j !== "login"; $("#link-terbuka").hidden = j !== "terbuka"; $("#link-acak").hidden = !jaga;
    if (jaga && !f.berakhir.value) { f.berakhir.value = hari(30); f.berakhir.dataset.bawaan = 1; } else if (!jaga && f.berakhir.dataset.bawaan) { f.berakhir.value = ""; delete f.berakhir.dataset.bawaan; }
    $("#link-sampai").textContent = jaga ? "Berlaku sampai" : "Berlaku sampai (boleh kosong)";
  }
  async function periksa() {
    const ini = ++urutPeriksa, u = F().url.value.trim(), s = $("#link-periksa"); aturJenis(""); s.textContent = "";
    if (!/^https:\/\/[^/]*(sharepoint\.com|1drv\.ms|onedrive\.live\.com)\//i.test(u)) return;
    s.textContent = "Memeriksa siapa yang bisa membuka berkas ini…";
    try { const r = await minta("periksa", { url: u }); if (ini === urutPeriksa) aturJenis(r.jenis); } catch (e) { console.error(e); }
    if (ini === urutPeriksa) s.textContent = "";
  }
  const isiUrl = u => { F().url.value = u; periksa(); F().nama.focus(); };

  function pasang() {
    const f = F(), b = f.querySelector("[type=submit]"), g = f.querySelector(".galat"); let jam;
    $("#link-awal").textContent = K.alamat.replace(/^https:\/\//, "");
    f.url.addEventListener("input", () => { clearTimeout(jam); jam = setTimeout(periksa, 500); }); f.umum.addEventListener("change", () => aturJenis(jenis));
    f.berakhir.addEventListener("input", () => { delete f.berakhir.dataset.bawaan; });
    f.nama.addEventListener("input", () => { const p = f.nama.selectionStart, v = f.nama.value.toLowerCase().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, ""); if (v !== f.nama.value) { const beda = f.nama.value.length - v.length; f.nama.value = v; f.nama.setSelectionRange(p - beda, p - beda); } });
    $("#link-tempel").addEventListener("click", async () => { try { isiUrl((await navigator.clipboard.readText()).trim()); } catch { f.url.focus(); kabar("Tekan Ctrl+V di kotak link"); } });
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (b.disabled) return; g.textContent = ""; b.disabled = true; b.textContent = "Membuat link…";
      try {
        const x = (await minta("buat", { url: f.url.value, nama: f.nama.value.replace(/^-+|-+$/g, "").replace(/-{2,}/g, "-"), judul: f.judul.value, berakhir: f.berakhir.value, umum: f.umum.checked })).link;
        terima(x); f.reset(); delete f.berakhir.dataset.bawaan; aturJenis(""); hasil(x); $("#link-hasil").scrollIntoView({ block: "nearest" });
      } catch (x) { console.error(x); if (x.message === "PERLU_TANGGAL") aturJenis("terbuka"); g.textContent = kata(x); }
      finally { b.disabled = false; b.textContent = "Buat link pendek"; }
    });
    $("#link-cari").addEventListener("input", e => { cari = e.target.value; daftar(); });
    const t = $("#link-bookmark"); t.href = `javascript:(async()=>{let t="";try{t=(await navigator.clipboard.readText()).trim()}catch(e){}open("${location.origin + location.pathname}?d=link#u="+encodeURIComponent(/^https:/.test(t)?t:""),"_blank")})()`;
    t.addEventListener("click", e => { e.preventDefault(); kabar("Seret tombol ini ke bilah bookmark"); });
  }
  let terpasang = false;
  async function buka() {
    if (!terpasang) { terpasang = true; pasang(); }
    if (!data) { jemput ||= minta("daftar").finally(() => { jemput = null; }); data = await jemput; }
    daftar(); $("#link-isi").hidden = false;
    let u = ""; try { u = sessionStorage.getItem(TITIP) || ""; sessionStorage.removeItem(TITIP); } catch {}
    if (u) isiUrl(u);
  }
  window.Link = { buka, adaData: () => Boolean(data), siap: () => Boolean(K && K.skrip) };
})();
