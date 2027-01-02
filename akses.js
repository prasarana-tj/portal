// Izin per orang, masuk dengan kode email, permintaan akses, dan halaman Akses portal.
// Semua izin diperiksa oleh script Google. Halaman ini hanya menampilkan hasilnya.
(() => {
  const $ = s => document.querySelector(s);
  // Kunci izin, namanya, dan penjelasan singkat. Halaman Akses portal menggambar semua kolomnya dari daftar ini.
  const IZIN = [
    ["halte", "Voice of Halte", "Dashboard suara pelanggan tentang halte"],
    ["komentar", "Isi komentar pelanggan", "Teks asli komentar di Voice of Halte"],
    ["timesheet", "Timesheet (pembimbing)", "Meninjau laporan semua pemagang"],
      ["absensi", "Rekap absensi", "Hanya absensinya sendiri"],
    ["pekerjaan", "Pekerjaan prasarana", "Jadwal proyek dan KPI, tanpa nilai rupiah"],
    ["anggaran", "Anggaran", "Nilai RKA di Pekerjaan prasarana"],
    ["tugas", "Tugas tim", "Melihat dan mengerjakan tugas tim, serta PIC pekerjaan"]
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
  // Satu tombol geser per izin. Di layar lebar menjadi kolom tabel, di ponsel menjadi daftar berketerangan.
  const centang = (izin, tamu, ubah) => {
    const w = el("div", null, { className: "izin" }), nilai = { ...izin };
    const kotak = IZIN.map(([k, nama, ket]) => {
      const i = el("input", null, { type: "checkbox", checked: Boolean(izin[k]) }); for (const [a, v] of [["role", "switch"], ["aria-label", nama], ["aria-description", ket]]) i.setAttribute(a, v);
      i.addEventListener("change", async () => { nilai[k] = i.checked; if (k === "halte" && !i.checked) nilai.komentar = false; if (k === "pekerjaan" && !i.checked) nilai.anggaran = nilai.tugas = false; atur(); await ubah?.({ ...nilai }, w); });
      const l = el("label", [el("span", [el("b", nama), el("small", ket)]), i]); w.append(l); return [k, i, l];
    });
    const atur = () => { for (const [k, i, l] of kotak) { i.checked = Boolean(nilai[k]); if (k === "anggaran" || k === "tugas") { i.disabled = !nilai.pekerjaan; l.title = nilai.pekerjaan ? "" : "Nyalakan Pekerjaan prasarana dulu"; } if (k === "komentar") { i.disabled = tamu || !nilai.halte; l.title = tamu ? "Tidak tersedia untuk tamu luar Transjakarta" : nilai.halte ? "" : "Nyalakan Voice of Halte dulu"; } } };
    atur(); w.nilai = nilai; w.pasang = v => { Object.assign(nilai, v); atur(); };
    return w;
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
  const coba = async (kerja, teks, batalkan) => { ubahan++; kabar("Menyimpan…"); try { const r = await kerja(); tunda(r.timesheet); kabar(teks, false, batalkan); return r; } catch (e) { console.error(e); kabar(kata(e), true); return null; } finally { ubahan++; } };
  const inisial = n => { const k = n.split(/[^\p{L}]+/u).filter(Boolean); return ((k[0] || "?")[0] + (k.length > 1 ? k[k.length - 1][0] : "")).toUpperCase(); };
  const unik = l => l.filter((x, i, a) => x && a.indexOf(x) === i);
  const siapa = (o, ket) => el("div", [el("i", inisial(o.nama || o.email), { className: "bulat", ariaHidden: "true" }), el("div", [el("h3", o.nama || o.email), ...ket])], { className: "siapa" });

  let siapKelola = false, berubah = () => {}, daftar = null;
  async function layarKelola(status) {
    if (!status.kelola) throw new Error("BUKAN_PENGELOLA");
    if (!siapKelola) {
      siapKelola = true;
      document.documentElement.style.setProperty("--banyak-izin", IZIN.length);
      $("#orang-kop").append(el("span", "Orang"), ...IZIN.map(([, nama, ket]) => el("span", [el("b", nama), el("small", ket)])), el("span"));
      const w = $("#tambah"), f = $("#tambah-form"), c = centang({ halte: true }, false), awal = { ...Object.fromEntries(IZIN.map(([k]) => [k, false])), halte: true }; f.querySelector("[data-izin]").append(c);
      formulir(f, async v => { const baru = v.email.trim().toLowerCase(); await minta("tambah", { ...v, izin: c.nilai }); w.close(); $("#orang-cari").value = ""; await muat(); kabar(`${v.nama} sudah ditambahkan dan bisa langsung masuk ke portal.`); sorot(baru); });
      $("#tambah-buka").addEventListener("click", () => { kabar(""); f.reset(); f.querySelector(".galat").textContent = ""; c.pasang(awal); w.showModal(); f.elements.nama.focus(); });
      $("#tambah-batal").addEventListener("click", () => w.close());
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
    // Izin yang diubah selagi daftar ini diambil lebih baru daripada jawabannya.
    if (daftar && mulai !== ubahan) return;
    daftar = d; tunda(d.timesheet || "ok"); gambarAjuan(d.ajuan); gambarOrang(d.orang); berubah(d.ajuan.length);
  }
  function gambarAjuan(ajuan) {
    $("#ajuan-judul").textContent = ajuan.length ? `Permintaan akses (${ajuan.length})` : "Permintaan akses";
    $("#ajuan").className = ajuan.length ? "ajuan" : "";
    $("#ajuan").replaceChildren(...(ajuan.length ? ajuan.map(a => {
      const c = centang({ halte: true }, a.tamu), setuju = el("button", "Setujui", { type: "button", className: "btn" });
      setuju.addEventListener("click", async () => { setuju.disabled = true; if (await coba(() => minta("setuju", { id: a.id, izin: c.nilai }), `${a.nama} sudah diberi akses.`)) await muat(); setuju.disabled = false; });
      const waktu = new Date(a.waktu).toLocaleDateString("id-ID", { day: "numeric", month: "long", timeZone: "Asia/Jakarta" });
      return el("article", [siapa(a, [el("p", unik([a.email, a.divisi]).join(" · ")), el("p", `${waktu}, ${a.tamu ? "tamu luar Transjakarta" : a.akun365 ? "akun Microsoft 365" : "lewat email, belum dibuktikan"}`)]),
        el("blockquote", a.alasan), c,
        el("div", [setuju, duaKali("Tolak", "Tekan lagi untuk menolak", async () => { if (await coba(() => minta("tolak", { id: a.id }), "Permintaan ditolak.")) await muat(); })], { className: "aksi" })], { className: "orang kartu" });
    }) : [el("p", "Belum ada permintaan. Yang baru akan muncul di sini dan di menu.", { className: "mut" })]));
  }
  function gambarOrang(orang) {
    $("#orang-judul").textContent = `Punya akses (${orang.length})`;
    const terbuka = new Set([...$("#orang").querySelectorAll(".orang.buka")].map(b => b.dataset.id));
    $("#orang").replaceChildren(...orang.map(o => {
      let lama = { ...o.izin }; const nama = o.nama || o.email;
      const ringkas = el("p", "", { className: "ringkas" }), tulis = () => { ringkas.textContent = IZIN.filter(([k]) => lama[k]).map(x => x[1]).join(", ") || "Belum ada izin"; }; tulis();
      const simpan = async (nilai, urungkan) => {
        const dulu = lama, r = await coba(() => minta("atur", { id: o.id, izin: nilai }), urungkan ? `Izin ${nama} dikembalikan.` : `Izin ${nama} tersimpan.`, urungkan ? null : () => simpan(dulu, true));
        if (r) { lama = { ...r.izin }; o.izin = lama; tulis(); } c.pasang(lama);
      };
      const c = centang(o.izin, o.tamu, nilai => simpan(nilai));
      const s = siapa(o, [el("p", unik([o.email, o.akun, o.divisi]).join(" · ")), el("p", o.tamu ? "Tamu luar Transjakarta" : o.akun365 ? "Masuk dengan Microsoft 365" : "Masuk dengan kode email"), ringkas]);
      if (o.pengelola) s.querySelector("h3").append(el("em", "Pengelola"));
      const b = el("div", [s, c, el("div", o.pengelola ? [] : [duaKali("Cabut akses", "Tekan lagi untuk mencabut", async () => { if (await coba(() => minta("cabut", { id: o.id }), `Akses ${nama} dicabut.`)) await muat(); })], { className: "aksi" })], { className: "orang" });
      // Ponsel: baris ringkas, izinnya dibuka dengan menekan baris.
      const lipat = el("button", "", { type: "button", className: "lihat" }); lipat.setAttribute("aria-label", "Atur izin " + nama);
      const buka = ya => { b.classList.toggle("buka", ya); lipat.setAttribute("aria-expanded", ya); }; lipat.addEventListener("click", () => buka(!b.classList.contains("buka"))); s.append(lipat);
      b.dataset.id = o.id; b.dataset.email = (o.email || "").toLowerCase(); b.dataset.cari = [o.nama, o.email, o.akun, o.divisi].join(" ").toLowerCase(); buka(terbuka.has(o.id)); return b;
    }));
    saring();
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
