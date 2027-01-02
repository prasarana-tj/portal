// Izin per orang, masuk dengan kode email, permintaan akses, dan halaman Akses portal.
// Semua izin diperiksa oleh script Google. Halaman ini hanya menampilkan hasilnya.
(() => {
  const $ = s => document.querySelector(s);
  // Kunci izin, nama, penjelasan, izin induknya, dan nama pendek. Halaman Akses portal menggambar semuanya dari daftar ini.
  const IZIN = [
    ["pekerjaan", "Monitoring pekerjaan", "Jadwal proyek dan KPI, tanpa nilai rupiah", "", "Monitoring"],
    ["anggaran", "Anggaran", "Nilai RKA di Monitoring pekerjaan", "pekerjaan", "Anggaran"],
    ["tugas", "Tugas tim", "Mengerjakan tugas tim dan bisa dipilih sebagai PIC", "pekerjaan", "Tugas"],
    ["halte", "Voice of Halte", "Suara pelanggan tentang halte", "", "Voice of Halte"],
    ["komentar", "Isi komentar pelanggan", "Teks asli komentar di Voice of Halte", "halte", "Isi komentar"],
    ["absensi", "Rekap absensi", "Hanya absensinya sendiri", "", "Absensi"],
    ["timesheet", "Timesheet (pembimbing)", "Meninjau laporan semua pemagang", "", "Timesheet"]
  ];
  const PESAN = {
    EMAIL: "Periksa lagi alamat emailnya.", EMAIL_KANTOR: "Pakai alamat email @transjakarta.co.id.",
    ISIAN: "Lengkapi nama, divisi, dan alasannya.", BATAS: "Terlalu banyak percobaan. Coba lagi satu jam lagi.",
    SURAT: "Email kode belum bisa dikirim. Coba lagi sebentar.",
    KODE_SALAH: "Kodenya belum cocok. Periksa lagi 6 angka di email.", KODE_HABIS: "Kode sudah tidak berlaku. Minta kode baru.",
    SUDAH_TERTAUT: "Email itu sudah tertaut ke akun Microsoft 365 lain. Hubungi pengelola portal.", SUDAH_ADA: "Orang itu sudah terdaftar.",
    IZIN_KOSONG: "Pilih minimal satu dashboard.", TIDAK_ADA: "Data ini sudah berubah. Muat ulang halaman.",
    BUKAN_PENGELOLA: "Hanya pengelola yang bisa membuka halaman ini.", LOGIN: "Login perlu diperbarui. Tekan Keluar, lalu masuk kembali."
  };
  const kata = e => PESAN[e.message] || "Belum berhasil. Periksa koneksi, lalu coba lagi.";
  const el = (tag, isi, sifat) => { const e = document.createElement(tag); if (typeof isi === "string") e.textContent = isi; else if (isi) e.append(...isi); return Object.assign(e, sifat); };

  async function kirim(isi) {
    const r = await (await fetch(PORTAL_CONFIG.skrip, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", body: JSON.stringify(isi) })).json();
    if (r.galat) throw new Error(r.galat);
    return r;
  }
  // Permintaan atas nama orang yang sedang masuk. Bukti login yang basi diperbarui satu kali.
  async function minta(aksi, isi = {}) {
    try { return await kirim({ ...isi, aksi, ...await Masuk.kredensial() }); }
    catch (e) { if (e.message !== "LOGIN") throw e; return kirim({ ...isi, aksi, ...await Masuk.kredensial(true) }); }
  }

  // Satu cara untuk semua formulir: tombol dikunci selama menunggu, galat tampil di bawah isian.
  function formulir(f, jalankan) {
    const b = f.querySelector("button[type=submit]"), m = f.querySelector(".galat");
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (b.disabled) return;
      const teks = b.textContent; m.textContent = ""; b.disabled = true; b.textContent = b.dataset.tunggu || "Menunggu…";
      try { await jalankan(Object.fromEntries(new FormData(f)), f); } catch (x) { console.error(x); m.textContent = kata(x); }
      finally { b.disabled = false; b.textContent = teks; }
    });
  }

  // Papan masuk: satu panel tampil pada satu waktu, dan Kembali selalu menuju panel sebelumnya.
  let panel = "pintu-utama", awal = "pintu-utama"; const mundur = new Map();
  function buka(id, fokus = true) {
    panel = id; for (const p of document.querySelectorAll(".pintu .lis")) p.hidden = p.id !== id;
    $("#balik").hidden = id === awal || id === "pintu-tunggu" || id === "minta-tunggu"; $("#papan-nama").hidden = !$("#balik").hidden;
    $(".masuk").classList.toggle("langkah", id !== "pintu-utama");
    if (!fokus) return;
    const w = $("#" + id), i = [...w.querySelectorAll("input")].find(x => x.offsetParent), t = w.querySelector("h2");
    if (i) i.focus(); else { t.tabIndex = -1; t.focus(); }
  }
  // Layar menunggu. Dengan tombol hanya selama jendela Microsoft masih terbuka.
  function tunggu(judul, isi, tombol) { $("#tunggu-judul").textContent = judul; $("#tunggu-isi").textContent = isi; $("#tunggu-tombol").hidden = !tombol; buka("pintu-tunggu"); }
  const simpan = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} }, baca = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };

  // Dua langkah kode email: dipakai untuk masuk, dan untuk menautkan akun 365 ke email kantor.
  // Langkah kedua diingat di tab ini, supaya membuka aplikasi email di ponsel tidak mengulang dari awal. Kodenya tidak disimpan.
  function kodeEmail(wadah, ingat, selesai) {
    const satu = wadah.querySelector("[data-langkah=email]"), dua = wadah.querySelector("[data-langkah=kode]"), ulang = dua.querySelector("[data-ulang]"), kabarKode = dua.querySelector("[data-kabar-kode]"), isian = dua.elements.kode;
    let email = "", lagi = 0, jam = 0;
    const ke = n => { satu.hidden = n !== 1; dua.hidden = n !== 2; };
    const hitung = () => { clearTimeout(jam); const s = Math.ceil((lagi - Date.now()) / 1000); ulang.disabled = s > 0; ulang.textContent = s > 0 ? `Kirim ulang (${s} dtk)` : "Kirim ulang"; if (s > 0) jam = setTimeout(hitung, 1000); };
    const langkahDua = () => { dua.querySelector("b").textContent = email; dua.reset(); dua.querySelector(".galat").textContent = kabarKode.textContent = ""; ke(2); hitung(); };
    const terkirim = () => { lagi = Date.now() + 60000; sessionStorage.setItem(ingat, JSON.stringify({ email, lagi, x: Date.now() + 600000 })); };
    formulir(satu, async v => { email = v.email.trim(); await kirim({ aksi: "kode", email }); terkirim(); langkahDua(); buka(wadah.id); });
    formulir(dua, async v => {
      try { await selesai(email, v.kode); sessionStorage.removeItem(ingat); tunggu("Sedang masuk…", "Portal sedang dibuka."); location.reload(); }
      catch (e) { setTimeout(() => { isian.focus(); isian.select(); }); throw e; }
    });
    isian.addEventListener("input", () => { if (isian.value.replace(/\D/g, "").length === 6) dua.requestSubmit(); });
    ulang.addEventListener("click", async () => {
      ulang.disabled = true; kabarKode.textContent = "Mengirim…";
      try { await kirim({ aksi: "kode", email }); terkirim(); kabarKode.textContent = "Pakai kode yang terbaru."; dua.querySelector(".galat").textContent = ""; isian.value = ""; isian.focus(); }
      catch (e) { console.error(e); kabarKode.textContent = kata(e); }
      hitung();
    });
    mundur.set(wadah.id, () => { if (dua.hidden) return false; sessionStorage.removeItem(ingat); ke(1); buka(wadah.id); return true; });
    try { const v = JSON.parse(sessionStorage.getItem(ingat)); if (v && v.x > Date.now()) { ({ email, lagi } = v); satu.elements.email.value = email; langkahDua(); return true; } } catch {}
    return false;
  }

  let siapPapan = false;
  function siapkanPapan() {
    if (siapPapan) return; siapPapan = true;
    for (const b of document.querySelectorAll("[data-pintu]")) b.addEventListener("click", () => buka(b.dataset.pintu));
    $("#balik").addEventListener("click", () => { if (!mundur.get(panel)?.()) buka(awal); });
  }
  function siapkanPublik() {
    const a = $("#pintu-ajukan"), lama = baca("portal-ajuan");
    siapkanPapan(); $("#ajuan-lama").hidden = !lama; $("#ajuan-lama b").textContent = lama;
    $("#pakai-kode").addEventListener("click", () => buka("pintu-kode"));
    const lanjut = kodeEmail($("#pintu-kode"), "portal-kode", async (email, kode) => { Masuk.simpanSesi(await kirim({ aksi: "masuk", email, kode })); simpan("portal-ajuan"); });
    formulir(a.querySelector("form"), async (v, f) => { await kirim({ aksi: "ajukan", ...v }); simpan("portal-ajuan", v.email.trim()); f.reset(); $("#pintu-terkirim b").textContent = v.email.trim(); buka("pintu-terkirim"); });
    buka(lanjut ? "pintu-kode" : "pintu-utama", lanjut);
  }

  // Akun 365 yang belum terdaftar: buktikan email kantor yang sudah terdaftar, atau minta akses.
  let siapMinta = false;
  function layarMinta(status, email) {
    siapkanPapan(); for (const b of document.querySelectorAll("[data-akun]")) b.textContent = email;
    awal = status.tamu ? "pintu-minta" : "pintu-belum"; let lanjut = false;
    if (!siapMinta) {
      siapMinta = true;
      formulir($("#minta-form"), async v => { await minta("ajukan", v); buka("minta-tunggu"); });
      lanjut = kodeEmail($("#minta-taut"), "portal-taut", (email, kode) => minta("tautkan", { email, kode }));
      $("#periksa-lagi").addEventListener("click", e => { e.target.disabled = true; e.target.textContent = "Memeriksa…"; location.reload(); });
    }
    buka(status.menunggu ? "minta-tunggu" : lanjut ? "minta-taut" : awal);
  }

  // ---- Akses portal ----
  // Aturan izin yang saling bergantung: menyalakan anak ikut menyalakan induknya, mematikan induk ikut mematikan anaknya.
  const NAMA = Object.fromEntries(IZIN.map(x => [x[0], x[1]])), anak = k => IZIN.filter(x => x[3] === k).map(x => x[0]);
  const KELOMPOK = IZIN.filter(x => !x[3]).map(x => [x, ...IZIN.filter(y => y[3] === x[0])]);
  // Pengelola selalu memegang izin ini di server, apa pun yang tersimpan.
  const TETAP = ["pekerjaan", "anggaran", "tugas", "absensi"];
  const kunci = (o, k) => o.pengelola && TETAP.includes(k) ? "Selalu aktif untuk pengelola" : o.tamu && k === "komentar" ? "Tidak tersedia untuk tamu luar Transjakarta" : "";
  const punya = (o, k) => Boolean(o.izin[k] || o.pengelola && TETAP.includes(k));
  const rapikan = (o, z) => { const n = {}; for (const [k, , , induk] of IZIN) n[k] = Boolean(z[k]) && !(o.tamu && k === "komentar") && (!induk || Boolean(z[induk])); return n; };
  const ubahSatu = (o, z, k, ya) => { const n = { ...z, [k]: ya }, induk = IZIN.find(x => x[0] === k)[3]; if (ya && induk) n[induk] = true; if (!ya) for (const a of anak(k)) n[a] = false; return rapikan(o, n); };
  const sakelar = (nama, ket, ubah) => {
    const i = el("input", null, { type: "checkbox" }), s = el("small", ket); i.setAttribute("role", "switch"); i.setAttribute("aria-label", nama); i.setAttribute("aria-description", ket);
    i.addEventListener("change", () => ubah(i.checked)); return [el("label", [el("span", [el("b", nama), s]), i]), i, s];
  };
  // Daftar izin satu orang, dikelompokkan per menu. Dipakai di panel orang, permintaan, dan Tambah orang.
  const daftarIzin = (o, ubah) => {
    const w = el("div", null, { className: "izin" }), semua = [];
    for (const kel of KELOMPOK) w.append(el("div", kel.map(([k, nama, ket]) => { const [l, i, s] = sakelar(nama, ket, ya => ubah(k, ya)); semua.push([k, ket, i, s]); return l; })));
    w.tulis = () => { for (const [k, ket, i, s] of semua) { const alasan = kunci(o, k); i.checked = punya(o, k); i.disabled = Boolean(alasan); s.textContent = alasan || ket; } };
    w.tulis(); return w;
  };
  // Pilihan yang belum disimpan, untuk orang baru dan permintaan.
  const pilihan = (o, saat) => { const w = daftarIzin(o, (k, ya) => { o.izin = ubahSatu(o, o.izin, k, ya); w.tulis(); saat?.(); }); return w; };
  // Menyalin izin orang lain, supaya orang dengan tugas yang sama tidak perlu diatur satu per satu.
  const samakan = (kecuali, pakai) => {
    const s = el("select"), isi = (daftar?.orang || []).filter(x => x !== kecuali && !x.pengelola && IZIN.some(([k]) => x.izin[k]));
    s.append(el("option", "Pilih orang", { value: "" }), ...isi.map(x => el("option", x.nama || x.email, { value: x.id })));
    s.addEventListener("change", () => { const x = isi.find(y => y.id === s.value); if (x) pakai(x); s.value = ""; });
    return el("label", ["Samakan izinnya dengan", s], { className: "samakan", hidden: !isi.length });
  };
  // Mencabut dan menolak perlu dua kali tekan, supaya tidak terjadi karena salah sentuh.
  const duaKali = (teks, yakin, kerja) => {
    const b = el("button", teks, { type: "button", className: "teks" }); let siap = 0;
    b.addEventListener("click", async () => {
      if (!siap) { b.textContent = yakin; b.classList.add("yakin"); siap = setTimeout(() => { siap = 0; b.textContent = teks; b.classList.remove("yakin"); }, 5000); return; }
      clearTimeout(siap); siap = 0; b.disabled = true; try { await kerja(); } finally { b.disabled = false; b.textContent = teks; b.classList.remove("yakin"); }
    });
    return b;
  };
  // Kabar di bawah layar. Yang berhasil hilang sendiri, galat tetap tampil sampai ada kabar berikutnya.
  let jamKabar = 0, urung = null;
  const kabar = (teks, gagal, batalkan) => {
    const k = $("#kelola-kabar"); k.firstElementChild.textContent = teks; k.classList.toggle("galat", Boolean(gagal)); k.classList.toggle("ada", Boolean(teks));
    urung = batalkan || null; $("#kabar-urung").hidden = !urung; clearTimeout(jamKabar); if (teks && !gagal && teks !== "Menyimpan…") jamKabar = setTimeout(() => kabar(""), urung ? 9000 : 6000);
  };
  // Izin selalu tersimpan di portal dulu. "tunda" berarti timesheet belum menerima daftar pembimbing yang baru.
  const tunda = t => { if (t) $("#tunda").hidden = t !== "tunda"; };
  let ubahan = 0;
  const coba = async (kerja, teks, batalkan) => { ubahan++; kabar("Menyimpan…"); try { const r = await kerja(); tunda(r.timesheet); if (teks !== null) kabar(teks, false, batalkan); return r; } catch (e) { console.error(e); kabar(kata(e), true); return null; } finally { ubahan++; } };
  // Sakelar langsung berubah di layar. Tekanan berikutnya selagi menyimpan digabung menjadi satu kiriman.
  const sama = (a, b) => IZIN.every(([k]) => Boolean(a[k]) === Boolean(b[k]));
  async function atur(o, mau, kembali) {
    const nama = o.nama || o.email, awal = o.awal ||= { ...o.izin }; o.izin = rapikan(o, mau); tulisUlang(); if (o.sibuk) return;
    o.sibuk = true; let simpanan = awal, r;
    do { const kirimnya = o.izin; r = await coba(() => minta("atur", { id: o.id, izin: kirimnya }), null); if (r) simpanan = { ...r.izin }; if (r && o.izin === kirimnya) break; } while (r);
    o.izin = simpanan; o.sibuk = false; o.awal = null; tulisUlang();
    if (r) kabar(kembali ? `Izin ${nama} dikembalikan.` : `Izin ${nama} tersimpan.`, false, kembali || sama(awal, o.izin) ? null : () => atur(o, awal, true));
  }
  const inisial = n => { const k = n.split(/[^\p{L}]+/u).filter(Boolean); return ((k[0] || "?")[0] + (k.length > 1 ? k[k.length - 1][0] : "")).toUpperCase(); };
  const unik = l => l.filter((x, i, a) => x && a.indexOf(x) === i);
  const siapa = (o, ket, judul = "h3") => { const h = el(judul, o.nama || o.email); if (o.pengelola) h.append(el("em", "Pengelola")); return el("div", [el("i", inisial(o.nama || o.email), { className: "bulat", ariaHidden: "true" }), el("div", [h, ...ket.filter(Boolean).map(x => el("p", x))])], { className: "siapa" }); };
  const tanggal = w => new Date(w).toLocaleDateString("id-ID", { day: "numeric", month: "long", timeZone: "Asia/Jakarta" });

  // Satu panel untuk semua: izin satu orang, pemegang satu menu, permintaan, dan orang baru.
  let tulisPanel = null, asal = null;
  function panelBuka(judul, badan, kaki, tulis) {
    const w = $("#panel"); asal ||= document.activeElement?.dataset?.kunci || null; $("#panel-judul").textContent = judul;
    $("#panel-isi").replaceChildren(...badan); $("#panel-kaki").replaceChildren(...kaki); $("#panel-kaki").hidden = !kaki.length; tulisPanel = tulis; kabar("");
    if (!w.open) { w.append($("#kelola-kabar")); w.showModal(); } $("#panel-isi").scrollTop = 0; $("#panel-judul").focus();
  }
  const panelTutup = () => $("#panel").open && $("#panel").close();
  function panelOrang(o) {
    const d = daftarIzin(o, (k, ya) => atur(o, ubahSatu(o, o.izin, k, ya)));
    panelBuka("Izin orang", [siapa(o, [o.divisi, unik([o.email, o.akun]).join(", "), o.tamu ? "Tamu luar Transjakarta" : o.akun365 ? "Masuk dengan Microsoft 365" : "Masuk dengan kode email"]), el("h3", "Boleh membuka"), d, umum(), ...(o.pengelola ? [] : [samakan(o, x => atur(o, x.izin))])],
      o.pengelola ? [] : [duaKali("Cabut akses ke portal", "Tekan lagi untuk mencabut", async () => { if (await coba(() => minta("cabut", { id: o.id }), `Akses ${o.nama || o.email} dicabut.`)) { const t = $("#kelola-kabar p").textContent; panelTutup(); await muat(); kabar(t); } })], d.tulis);
  }
  function panelMenu(k) {
    const [, nama, ket, induk] = IZIN.find(x => x[0] === k), hitung = el("p", "", { className: "mut" }), dulu = new Set(daftar.orang.filter(o => punya(o, k)));
    const baris = [...daftar.orang].sort((a, b) => dulu.has(b) - dulu.has(a)).map(o => { const [l, i, s] = sakelar(o.nama || o.email, o.divisi || o.email || "", ya => atur(o, ubahSatu(o, o.izin, k, ya))); return [o, l, i, s]; });
    const cari = el("input", null, { type: "search", placeholder: "Cari nama atau divisi", ariaLabel: "Cari orang untuk menu ini", autocomplete: "off" });
    cari.addEventListener("input", () => { const q = cari.value.trim().toLowerCase(); for (const [o, l] of baris) l.hidden = !`${o.nama} ${o.email} ${o.divisi}`.toLowerCase().includes(q); });
    const tulis = () => { for (const [o, , i, s] of baris) { const a = kunci(o, k); i.checked = punya(o, k); i.disabled = Boolean(a); s.textContent = a || o.divisi || o.email || ""; } hitung.textContent = `${daftar.orang.filter(o => punya(o, k)).length} dari ${daftar.orang.length} orang bisa membuka.`; };
    tulis(); panelBuka(nama, [el("p", ket + "."), ...(induk ? [el("p", `Menyalakannya ikut menyalakan ${NAMA[induk]}.`, { className: "mut" })] : []), hitung, ...(baris.length > 8 ? [cari] : []), el("div", [el("div", baris.map(b => b[1]))], { className: "izin rata" })], [], tulis);
  }
  function panelAjuan(a) {
    const o = { ...a, izin: rapikan(a, { halte: true }) }, setuju = el("button", "Setujui", { type: "button", className: "btn" }), atas = pilihan(o, () => periksa()), periksa = () => { setuju.disabled = !IZIN.some(([k]) => o.izin[k]); };
    const selesai = async teks => { panelTutup(); await muat(); kabar(teks); };
    setuju.addEventListener("click", async () => { setuju.disabled = true; if (await coba(() => minta("setuju", { id: a.id, izin: o.izin }), null)) await selesai(`${a.nama} sudah diberi akses.`); setuju.disabled = false; });
    panelBuka("Permintaan akses", [siapa(a, [a.divisi, a.email, `${tanggal(a.waktu)}, ${BUKTI(a)}`]), el("blockquote", a.alasan), el("h3", "Beri izin membuka"), atas, umum(), samakan(null, x => { o.izin = rapikan(o, x.izin); atas.tulis(); periksa(); })],
      [setuju, duaKali("Tolak", "Tekan lagi untuk menolak", async () => { if (await coba(() => minta("tolak", { id: a.id }), null)) await selesai("Permintaan ditolak."); })], null);
  }
  const BUKTI = a => a.tamu ? "tamu luar Transjakarta" : a.akun365 ? "akun Microsoft 365" : "lewat email, belum dibuktikan";
  const umum = () => el("p", TERBUKA.length ? `${TERBUKA.join(", ").replace(/, ([^,]*)$/, " dan $1")} terbuka untuk semua orang terdaftar.` : "", { className: "mut umum" });
  let TERBUKA = [];

  let siapKelola = false, berubah = () => {}, daftar = null, sisi = "orang";
  function pilihSisi(s) { sisi = s; for (const b of document.querySelectorAll("#pilah button")) b.setAttribute("aria-pressed", b.dataset.sisi === s); $("#orang-bagian").hidden = s !== "orang"; $("#menu-bagian").hidden = s !== "menu"; $("#orang-cari").parentElement.hidden = s !== "orang"; }
  async function layarKelola(status, terbuka = []) {
    if (!status.kelola) throw new Error("BUKAN_PENGELOLA"); TERBUKA = terbuka;
    if (!siapKelola) {
      siapKelola = true;
      const w = $("#tambah"), f = $("#tambah-form"), o = { izin: {} }, c = pilihan(o), tempat = f.querySelector("[data-izin]");
      formulir(f, async v => { const baru = v.email.trim().toLowerCase(); await minta("tambah", { ...v, izin: o.izin }); w.close(); pilihSisi("orang"); $("#orang-cari").value = ""; await muat(); kabar(`${v.nama} sudah ditambahkan dan bisa langsung masuk ke portal.`); sorot(baru); });
      $("#tambah-buka").addEventListener("click", () => { kabar(""); f.reset(); f.querySelector(".galat").textContent = ""; o.izin = rapikan(o, { halte: true }); c.tulis(); tempat.replaceChildren(samakan(null, x => { o.izin = rapikan(o, x.izin); c.tulis(); }), c, umum()); w.showModal(); f.elements.nama.focus(); });
      $("#tambah-batal").addEventListener("click", () => w.close());
      $("#panel-tutup").addEventListener("click", panelTutup);
      $("#panel").addEventListener("click", e => { if (e.target === e.currentTarget) panelTutup(); });
      $("#panel").addEventListener("close", () => { $("#kelola-isi").after($("#kelola-kabar")); tulisPanel = null; if (asal) document.querySelector(`[data-kunci="${asal}"]`)?.focus(); asal = null; });
      for (const b of document.querySelectorAll("#pilah button")) b.addEventListener("click", () => pilihSisi(b.dataset.sisi));
      $("#orang-cari").addEventListener("input", saring);
      $("#kabar-urung").addEventListener("click", () => urung?.());
      $("#tunda-ulang").addEventListener("click", async e => { e.target.disabled = true; const r = await coba(() => minta("sinkron"), ""); if (r) kabar(r.timesheet === "ok" ? "Timesheet sudah menerima daftar terbaru." : "Timesheet masih belum bisa dihubungi. Coba lagi nanti.", r.timesheet !== "ok"); e.target.disabled = false; });
    }
    // Daftar yang sudah disiapkan sejak login dipakai langsung. Kalau sudah ada di layar, pembaruan yang gagal cukup dikabarkan.
    try { await (siapan || muat()); } catch (e) { if (!daftar || e.message === "BUKAN_PENGELOLA") throw e; console.error(e); kabar(kata(e), true); }
  }
  // Untuk pengelola: daftar orang diambil di belakang layar begitu login dikenali. Hanya disimpan di memori tab ini.
  let siapan = null;
  function siapkanDaftar() { if (!daftar && !siapan) { siapan = muat().finally(() => { siapan = null; }); siapan.catch(() => {}); } }
  function saring() {
    const q = $("#orang-cari").value.trim().toLowerCase(); let n = 0;
    for (const b of $("#orang").querySelectorAll(".orang")) { b.hidden = !b.dataset.cari.includes(q); if (!b.hidden) n++; }
    $("#orang .kosong")?.remove(); if (!n) $("#orang").append(el("p", `Tidak ada yang cocok dengan “${q}”.`, { className: "kosong" }));
  }
  function sorot(email) {
    const b = [...$("#orang").children].find(x => x.dataset.email === email); if (!b) return;
    b.scrollIntoView({ block: "center" }); b.classList.add("baru"); setTimeout(() => b.classList.remove("baru"), 2500);
  }
  async function muat() {
    const mulai = ubahan, d = await minta("daftar");
    // Izin yang diubah selagi daftar ini diambil lebih baru daripada jawabannya. Panel yang terbuka juga jangan diganti isinya.
    if (daftar && (mulai !== ubahan || daftar.orang.some(o => o.sibuk) || $("#panel").open)) return;
    daftar = d; tunda(d.timesheet || "ok"); gambarAjuan(d.ajuan); tulisUlang(); berubah(d.ajuan.length);
  }
  const tulisUlang = () => { gambarOrang(daftar.orang); gambarMenu(daftar.orang); tulisPanel?.(); };
  function gambarAjuan(ajuan) {
    $("#ajuan-bagian").hidden = !ajuan.length; $("#ajuan-judul").textContent = `Permintaan akses (${ajuan.length})`;
    $("#ajuan").replaceChildren(...ajuan.map(a => {
      const b = el("button", "Tinjau", { type: "button", className: "btn" }); b.dataset.kunci = a.id; b.setAttribute("aria-label", "Tinjau permintaan " + a.nama); b.addEventListener("click", () => panelAjuan(a));
      return el("article", [siapa(a, [unik([a.divisi, tanggal(a.waktu)]).join(", ")]), el("p", a.alasan, { className: "alasan" }), b], { className: "orang" });
    }));
  }
  // Tabel baca: satu kolom per izin. Mengubahnya lewat panel, dengan menekan barisnya atau judul kolomnya.
  function gambarOrang(orang) {
    $("#orang-jumlah").textContent = orang.length; $("#menu-jumlah").textContent = IZIN.length; $("#orang").style.setProperty("--banyak-izin", IZIN.length); $("#orang-kop").style.setProperty("--banyak-izin", IZIN.length);
    const fokus = document.activeElement?.dataset?.kunci;
    $("#orang-kop").replaceChildren(el("span", "Orang"), ...IZIN.map(([k, , , , pendek]) => { const b = el("button", [pendek, el("small", String(orang.filter(o => punya(o, k)).length))], { type: "button", title: `Atur siapa yang boleh membuka ${NAMA[k]}` }); b.dataset.kunci = "kop-" + k; b.addEventListener("click", () => panelMenu(k)); return b; }), el("span"));
    $("#orang").replaceChildren(...orang.map(o => {
      const ada = IZIN.filter(([k]) => punya(o, k)), b = el("div", [siapa(o, [o.divisi || o.email]), ...IZIN.map(([k]) => el("i", "", { className: punya(o, k) ? "ada" : "", ariaHidden: "true" })), el("p", ada.map(x => x[4]).join(", ") || "Belum ada izin", { className: "ringkas" })], { className: "orang" });
      const t = el("button", "", { type: "button", className: "lihat" }); t.dataset.kunci = o.id; t.setAttribute("aria-label", `Atur izin ${o.nama || o.email}. Sekarang: ${ada.map(x => x[1]).join(", ") || "belum ada izin"}`); t.addEventListener("click", () => panelOrang(o)); b.append(t);
      b.dataset.id = o.id; b.dataset.email = (o.email || "").toLowerCase(); b.dataset.cari = [o.nama, o.email, o.akun, o.divisi].join(" ").toLowerCase(); return b;
    }));
    saring(); if (fokus) document.querySelector(`[data-kunci="${fokus}"]`)?.focus();
  }
  function gambarMenu(orang) {
    $("#menu").replaceChildren(...KELOMPOK.map(kel => el("div", kel.map(([k, nama, ket]) => {
      const n = orang.filter(o => punya(o, k)).length, pita = el("i", "", { className: "pita" }), b = el("button", [el("span", [el("b", nama), el("small", ket)]), el("span", [el("span", `${n} dari ${orang.length} orang`), pita], { className: "isi" })], { type: "button" });
      pita.style.setProperty("--isi", orang.length ? n / orang.length * 100 + "%" : "0%"); b.dataset.kunci = "menu-" + k; b.addEventListener("click", () => panelMenu(k)); return b;
    }), { className: "kartu" })), umum());
  }

  // Timesheet memeriksa sendiri siapa yang boleh masuk. Portal hanya menitipkan nama akun, atau tiket sekali pakai.
  const titip = o => localStorage.setItem("tsm-portal", JSON.stringify({ ...o, x: Date.now() + 120000 }));
  function tautanTimesheet(a, orang) {
    if (orang.jenis === "365") { for (const j of ["click", "auxclick"]) a.addEventListener(j, () => titip({ h: orang.email })); return; }
    a.addEventListener("click", async e => {
      e.preventDefault(); const w = open("about:blank", "_blank");
      try { titip({ p: (await minta("tiket")).tiket }); } catch (x) { console.error(x); }
      if (w) { w.opener = null; w.location.replace(a.href); } else location.assign(a.href);
    });
  }

  window.Akses = { duaKali, minta, buka, tunggu, siapkanPublik, layarMinta, layarKelola, siapkanDaftar, adaDaftar: () => Boolean(daftar), tautanTimesheet, saatAjuanBerubah: f => { berubah = f; }, saya: () => minta("saya") };
})();
