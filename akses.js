// Izin per orang, masuk dengan kode email, permintaan akses, dan halaman Akses portal.
// Semua izin diperiksa oleh script Google. Halaman ini hanya menampilkan hasilnya.
(() => {
  const $ = s => document.querySelector(s);
  const IZIN = [["halte", "Voice of Halte"], ["komentar", "Isi komentar pelanggan"], ["timesheet", "Timesheet (pembimbing)"], ["absensi", "Absensinya sendiri"]];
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
  const centang = (izin, tamu, ubah) => {
    const w = el("div", null, { className: "izin" }), nilai = { ...izin };
    const kotak = IZIN.map(([k, nama]) => {
      const i = el("input", null, { type: "checkbox", checked: Boolean(izin[k]) });
      i.addEventListener("change", async () => { nilai[k] = i.checked; if (k === "halte" && !i.checked) nilai.komentar = false; atur(); await ubah?.(nilai, w); });
      w.append(el("label", [i, el("span", nama)])); return [k, i];
    });
    const atur = () => { for (const [k, i] of kotak) { i.checked = Boolean(nilai[k]); if (k === "komentar") i.disabled = tamu || !nilai.halte; } };
    atur(); w.nilai = nilai; w.pasang = v => { Object.assign(nilai, v); atur(); };
    return w;
  };
  // Mencabut dan menolak perlu dua kali tekan, supaya tidak terjadi karena salah sentuh.
  const duaKali = (teks, yakin, kerja) => {
    const b = el("button", teks, { type: "button", className: "teks" }); let siap = 0;
    b.addEventListener("click", async () => {
      if (!siap) { b.textContent = yakin; siap = setTimeout(() => { siap = 0; b.textContent = teks; }, 5000); return; }
      clearTimeout(siap); siap = 0; b.disabled = true; try { await kerja(); } finally { b.disabled = false; b.textContent = teks; }
    });
    return b;
  };
  const kabar = (teks, gagal) => { const k = $("#kelola-kabar"); k.textContent = teks; k.classList.toggle("galat", Boolean(gagal)); };
  // Izin selalu tersimpan di portal dulu. "tunda" berarti timesheet belum menerima daftar pembimbing yang baru.
  const tunda = t => { if (t) $("#tunda").hidden = t !== "tunda"; };
  const coba = async (kerja, teks) => { kabar("Menyimpan…"); try { const r = await kerja(); tunda(r.timesheet); kabar(teks); return r; } catch (e) { console.error(e); kabar(kata(e), true); return null; } };
  const siapa = (o, ket) => el("div", [el("h3", o.nama || o.email), el("p", [o.email, o.akun, o.divisi].filter((x, i, a) => x && a.indexOf(x) === i).join(" · ")), ...ket]);

  let siapKelola = false, berubah = () => {};
  async function layarKelola(status) {
    if (!status.kelola) throw new Error("BUKAN_PENGELOLA");
    if (!siapKelola) {
      siapKelola = true;
      const f = $("#tambah-form"), c = centang({ halte: true }, false); f.querySelector("[data-izin]").append(c);
      formulir(f, async v => { await minta("tambah", { ...v, izin: c.nilai }); tutup(); await muat(); kabar(`${v.nama} sudah ditambahkan dan bisa langsung masuk ke portal.`); });
      const buka = $("#tambah-buka"), lihat = ya => { $("#tambah").hidden = !ya; buka.setAttribute("aria-expanded", ya); };
      const tutup = () => { f.reset(); f.querySelector(".galat").textContent = ""; c.pasang({ halte: true, komentar: false, timesheet: false, absensi: false }); lihat(false); buka.focus({ preventScroll: true }); };
      buka.addEventListener("click", () => { if (!$("#tambah").hidden) return tutup(); lihat(true); f.elements.nama.focus(); });
      $("#tambah-batal").addEventListener("click", tutup);
      $("#tunda-ulang").addEventListener("click", async e => { e.target.disabled = true; const r = await coba(() => minta("sinkron"), ""); if (r) kabar(r.timesheet === "ok" ? "Timesheet sudah menerima daftar terbaru." : "Timesheet masih belum bisa dihubungi. Coba lagi nanti.", r.timesheet !== "ok"); e.target.disabled = false; });
    }
    await muat();
  }
  async function muat() {
    const d = await minta("daftar");
    tunda(d.timesheet || "ok");
    $("#ajuan-judul").textContent = d.ajuan.length ? `Permintaan akses (${d.ajuan.length})` : "Permintaan akses";
    $("#ajuan").replaceChildren(...(d.ajuan.length ? d.ajuan.map(a => {
      const c = centang({ halte: true }, a.tamu), setuju = el("button", "Setujui", { type: "button", className: "btn" });
      setuju.addEventListener("click", async () => { setuju.disabled = true; if (await coba(() => minta("setuju", { id: a.id, izin: c.nilai }), `${a.nama} sudah diberi akses.`)) await muat(); setuju.disabled = false; });
      const waktu = new Date(a.waktu).toLocaleDateString("id-ID", { day: "numeric", month: "long", timeZone: "Asia/Jakarta" });
      return el("div", [siapa(a, [el("p", a.alasan, { className: "alasan" }), el("p", `${waktu}, ${a.tamu ? "tamu luar Transjakarta" : a.akun365 ? "akun Microsoft 365" : "lewat email, belum dibuktikan"}`)]), c,
        el("div", [setuju, duaKali("Tolak", "Tekan lagi untuk menolak", async () => { if (await coba(() => minta("tolak", { id: a.id }), "Permintaan ditolak.")) await muat(); })], { className: "aksi" })], { className: "orang" });
    }) : [el("p", "Belum ada permintaan.", { className: "kosong" })]));
    $("#orang-judul").textContent = `Punya akses (${d.orang.length})`;
    $("#orang").replaceChildren(...d.orang.map(o => {
      let lama = { ...o.izin };
      const c = centang(o.izin, o.tamu, async (nilai, w) => { const r = await coba(() => minta("atur", { id: o.id, izin: nilai }), `Izin ${o.nama || o.email} tersimpan.`); if (r) lama = r.izin; w.pasang(lama); });
      return el("div", [siapa(o, [el("p", o.pengelola ? "Pengelola" : o.tamu ? "Tamu luar Transjakarta" : o.akun365 ? "Akun Microsoft 365" : "Kode email")]), c,
        el("div", o.pengelola ? [] : [duaKali("Cabut akses", "Tekan lagi untuk mencabut", async () => { if (await coba(() => minta("cabut", { id: o.id }), `Akses ${o.nama || o.email} dicabut.`)) await muat(); })], { className: "aksi" })], { className: "orang" });
    }));
    berubah(d.ajuan.length);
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

  window.Akses = { minta, buka, tunggu, siapkanPublik, layarMinta, layarKelola, tautanTimesheet, saatAjuanBerubah: f => { berubah = f; }, saya: () => minta("saya") };
})();
