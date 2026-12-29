// Izin per orang, masuk dengan kode email, permintaan akses, dan halaman kelola akses.
// Semua izin diperiksa oleh script Google. Halaman ini hanya menampilkan hasilnya.
(() => {
  const $ = s => document.querySelector(s);
  const IZIN = [["halte", "Voice of Halte"], ["komentar", "Isi komentar pelanggan"], ["timesheet", "Timesheet"]];
  const PESAN = {
    EMAIL: "Periksa lagi alamat emailnya.", EMAIL_KANTOR: "Pakai alamat email @transjakarta.co.id.",
    ISIAN: "Lengkapi nama, divisi, dan alasannya.", BATAS: "Terlalu banyak percobaan. Coba lagi satu jam lagi.",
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
      const teks = b.textContent; m.textContent = ""; b.disabled = true; b.textContent = "Menunggu…";
      try { await jalankan(Object.fromEntries(new FormData(f)), f); } catch (x) { console.error(x); m.textContent = kata(x); }
      finally { b.disabled = false; b.textContent = teks; }
    });
  }

  // Dua langkah kode email: dipakai untuk masuk, dan untuk menautkan akun 365 ke email kantor.
  function kodeEmail(wadah, selesai) {
    const satu = wadah.querySelector("[data-langkah=email]"), dua = wadah.querySelector("[data-langkah=kode]"); let email = "";
    const ke = (n, fokus = true) => { satu.hidden = n !== 1; dua.hidden = n !== 2; if (fokus) (n === 1 ? satu : dua).querySelector("input").focus(); };
    formulir(satu, async v => { email = v.email.trim(); await kirim({ aksi: "kode", email }); dua.querySelector("b").textContent = email; dua.reset(); ke(2); });
    formulir(dua, async v => { await selesai(email, v.kode); });
    dua.querySelector("[data-ganti]").addEventListener("click", () => { dua.querySelector(".galat").textContent = ""; ke(1); });
  }

  function siapkanPublik() {
    const k = $("#pintu-kode"), a = $("#pintu-ajukan"), buka = w => { for (const x of [$("#pintu-utama"), k, a]) x.hidden = x !== w; w.querySelector("input,button")?.focus(); };
    $("#pakai-kode").addEventListener("click", () => buka(k));
    for (const b of document.querySelectorAll("[data-pintu]")) b.addEventListener("click", () => buka($("#" + b.dataset.pintu)));
    kodeEmail(k, async (email, kode) => { const r = await kirim({ aksi: "masuk", email, kode }); Masuk.simpanSesi(r); location.reload(); });
    formulir(a.querySelector("form"), async (v, f) => { await kirim({ aksi: "ajukan", ...v }); f.replaceChildren(el("p", "Permintaan terkirim. Setelah pengelola menyetujuinya, masuk dengan kode ke email itu.", { role: "status" })); });
  }

  // Akun 365 yang belum terdaftar: minta akses, atau buktikan email kantor yang sudah terdaftar.
  let siapMinta = false;
  function layarMinta(status) {
    const f = $("#minta-form"), t = $("#minta-tunggu");
    f.hidden = status.menunggu; t.hidden = !status.menunggu; $("#minta-taut").hidden = status.tamu;
    if (siapMinta) return; siapMinta = true;
    formulir(f, async v => { await minta("ajukan", v); f.hidden = true; t.hidden = false; });
    kodeEmail($("#minta-taut"), async (email, kode) => { await minta("tautkan", { email, kode }); location.reload(); });
  }

  // ---- Kelola akses ----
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
  const coba = async (kerja, teks) => { kabar("Menyimpan…"); try { const r = await kerja(); kabar(teks); return r; } catch (e) { console.error(e); kabar(kata(e), true); return null; } };
  const siapa = (o, ket) => el("div", [el("h3", o.nama || o.email), el("p", [o.email, o.divisi].filter((x, i, a) => x && a.indexOf(x) === i).join(" · ")), ...ket]);

  let siapKelola = false, berubah = () => {};
  async function layarKelola(status) {
    if (!status.kelola) throw new Error("BUKAN_PENGELOLA");
    if (!siapKelola) {
      siapKelola = true;
      const f = $("#tambah-form"), c = centang({ halte: true }, false); f.querySelector("[data-izin]").append(c);
      formulir(f, async v => { await minta("tambah", { ...v, izin: c.nilai }); f.reset(); c.pasang({ halte: true, komentar: false, timesheet: false }); $("#tambah").open = false; await muat(); kabar("Orang baru sudah ditambahkan."); });
    }
    await muat();
  }
  async function muat() {
    const d = await minta("daftar");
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

  window.Akses = { minta, siapkanPublik, layarMinta, layarKelola, tautanTimesheet, saatAjuanBerubah: f => { berubah = f; }, saya: () => minta("saya") };
})();
