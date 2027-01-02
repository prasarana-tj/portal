(() => {
  // Sesaat setelah versi baru tayang, browser bisa memakai halaman lama dari simpanannya bersama skrip baru.
  // Kalau nomornya berbeda, halaman diambil ulang satu kali. Samakan RILIS dengan ?v= di index.html.
  const RILIS = "20270102zb";
  if (!(document.currentScript?.src || "").endsWith("?v=" + RILIS) && sessionStorage.getItem("portal-rilis") !== RILIS) {
    sessionStorage.setItem("portal-rilis", RILIS);
    location.reload();
    return;
  }
  const $ = s => document.querySelector(s);

  const el = (tag, teks, kelas) => { const e = document.createElement(tag); if (teks) e.textContent = teks; if (kelas) e.className = kelas; return e; };
  const lihat = (id, nama = id) => { if (id !== "muat") Muat.tutup(); if (id === "publik") $("#nav").hidden = true; for (const s of document.querySelectorAll("[data-layar]")) s.hidden = s.dataset.layar !== id;
    // Footer bersama: nama halaman, dan tanggal data hanya di Voice of Halte.
    $("#kaki-nama").textContent = { halte: "Voice of Halte", kelola: "Akses portal", absensi: "Rekap absensi", gambar: "Standar gambar kerja", link: "URL Shortener", pekerjaan: "Monitoring pekerjaan", tugas: "Tugas tim", datahalte: "Data halte" }[nama] || "Portal Prasarana"; $("#kaki-data").hidden = id !== "halte" || !$("#kaki-data").textContent; };
  const pesan = (judul, isi) => { for (const p of document.querySelectorAll("[data-pesan]")) { p.hidden = !judul; p.children[0].textContent = judul || ""; p.children[1].textContent = isi || ""; p.children[2]?.remove(); } };

  const tautan = v => { const u = v && typeof v === "object" ? v.Url : v; try { const x = new URL(u); return x.protocol === "https:" ? x.href : null; } catch { return null; } };
  const tanggal = v => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? "Data per " + d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }) : ""; };

  const GALAT = {
    IZIN: ["Izin baca data belum disetujui", "Minta TI menyetujui izin Sites.Selected untuk aplikasi portal ini."],
    AKSES: ["Data belum bisa dibuka", "Portal belum diberi izin membaca SharePoint, atau akun Anda belum punya akses ke data ini. Hubungi pengelola portal."],
    TIDAK_ADA: ["Data portal tidak ditemukan", "Periksa alamat situs dan nama daftar SharePoint di config.js."],
    BELUM_ADA: ["Data Voice of Halte belum diisi", "Halaman ini akan terisi setelah datanya dimasukkan."],
    DATAHALTE_KOSONG: ["Data halte belum diisi", "Halaman ini akan terisi setelah datanya dimasukkan."],
    PEKERJAAN_KOSONG: ["Data pekerjaan belum diisi", "Halaman ini akan terisi setelah datanya dimasukkan."],
    TIDAK_TERDAFTAR: ["Akun Anda belum terdaftar", "Kembali ke Beranda untuk meminta akses."],
    TIDAK_BOLEH: ["Anda belum punya akses ke dashboard ini", "Minta pengelola portal menambahkannya untuk akun Anda."],
    BUKAN_PENGELOLA: ["Halaman ini hanya untuk pengelola portal", "Kembali ke Beranda untuk membuka dashboard Anda."],
    LOGIN: ["Login perlu diperbarui", "Tekan Keluar, lalu masuk kembali."],
    DATA_RUSAK: ["Data Voice of Halte belum lengkap", "Pembaruan data mungkin belum selesai. Coba muat ulang beberapa menit lagi, atau hubungi pengelola portal."],
    SKRIP: ["Halaman belum bisa dimuat lengkap", "Jaringan mungkin memblokir cdn.jsdelivr.net. Coba muat ulang halaman ini."]
  };

  // Dipakai selama daftar di SharePoint masih kosong atau belum bisa dibaca.
  const BAWAAN = [
    { izin: "pekerjaan", Title: "Monitoring pekerjaan", Keterangan: "Jadwal proyek, capaian KPI, dan anggaran 2027", Tautan: location.origin + location.pathname + "?d=pekerjaan" },
    { izin: "tugas", ikon: "tugas", Title: "Tugas tim", Keterangan: "PIC pekerjaan, tugas, tenggat, dan hambatan tim", Tautan: location.origin + location.pathname + "?d=tugas" },
    { izin: "halte", Title: "Voice of Halte", Keterangan: "Suara pelanggan tentang halte di media sosial", Tautan: location.origin + location.pathname + "?d=halte" },
    { ikon: "data-halte", Title: "Data halte", Keterangan: "Luas, fasilitas, dan kondisi tiap halte", Tautan: location.origin + location.pathname + "?d=data-halte" },
    { izin: "absensi", Title: "Rekap absensi", Keterangan: "Ketepatan waktu, koreksi, cuti, lembur, dan absen yang perlu ditindak", Tautan: location.origin + location.pathname + "?d=absensi" },
    { ikon: "gambar", Title: "Standar gambar kerja", Keterangan: "Standar, templat AutoCAD, dan contoh gambar prasarana", Tautan: location.origin + location.pathname + "?d=gambar" },
    { ikon: "link", Title: "URL Shortener", Keterangan: "Ubah link panjang jadi pendek, lengkap dengan kode QR", Tautan: location.origin + location.pathname + "?d=link" },
    { izin: "timesheet", Title: "Timesheet magang", Keterangan: "Laporan harian pemagang dan tinjauan pembimbing", Tautan: "https://prasarana-tj.github.io/timesheet-maganghub/" }
  ];
  let orang = null, status = null;
  const buka = u => e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, "", u); arahkan(); };

  // Ikon garis per dashboard. Menu baru cukup menambah `ikon` di BAWAAN dan gambarnya di sini.
  const IKON = {
    halte: "M4 5h16v11h-9l-4.500 4v-4H4zM8 9h8M8 12h5",
    timesheet: "M8 4H6a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-2M9 2.5h6v3H9zM8.500 13l2.500 2.500 4.500-5",
    kpi: "M4 20h16M6 20v-6h3v6M11 20V9h3v11M16 20V4h3v16",
    tugas: "M4 6l1.500 1.500L8 5M4 12l1.500 1.500L8 11M4 18l1.500 1.500L8 17M11 6.500h9M11 12.500h9M11 18.500h9",
    absensi: "M4 5.500h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4",
    pekerjaan: "M4 5h9v4H4zM8 10.500h9v4H8zM12 16h8v4h-8z",
    gambar: "M4 20 20 4v16zM10 17h7v-7M4 20h16",
    "data-halte": "M3 8h18M5 8l2-3h10l2 3M6 8v11M18 8v11M3 19h18M9 12h6v7M9 12v7",
    link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1",
    lain: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"
  };
  const ikon = nama => { const d = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(d.namespaceURI, "path"); d.setAttribute("viewBox", "0 0 24 24"); d.setAttribute("aria-hidden", "true"); p.setAttribute("d", IKON[nama] || IKON.lain); d.append(p); const i = el("i", "", "ikon"); i.append(d); return i; };

  function gambar(baris) {
    const w = $("#daftar"); w.replaceChildren();
    const urut = [...(baris.length ? baris : BAWAAN)].filter(b => !b.izin || status?.izin[b.izin]).sort((a, b) => (a.Urutan ?? 99) - (b.Urutan ?? 99));
    if (!urut.length) { w.append(el("p", "Belum ada dashboard untuk akun Anda. Hubungi pengelola portal.", "kosong kartu")); return; }
    const lain = el("div", "", "lain");
    for (const b of urut) {
      const u = tautan(b.Tautan), k = el(u ? "a" : "div", "", "kartu menu"), dalamPortal = u && u.startsWith(location.origin + location.pathname);
      if (u) k.href = u;
      if (dalamPortal) k.addEventListener("click", buka(u)); else if (u) { k.target = "_blank"; k.rel = "noopener noreferrer"; if (b.izin === "timesheet") Akses.tautanTimesheet(k, orang); }
      const isi = el("div"), judul = el("h2", b.Title); isi.append(judul, el("p", b.Keterangan));
      if (u && !dalamPortal) judul.append(el("span", " (terbuka di tab baru)", "baca"));
      const ket = [b.Kondisi, tanggal(b.DataPer)].filter(Boolean).join(" · "); if (ket) isi.append(el("p", ket, "ket"));
      k.append(ikon(b.ikon || b.izin), isi); if (u) k.append(el("span", dalamPortal ? "›" : "↗", "panah"));
      lain.append(k);
    }
    if (PORTAL_CONFIG.skrip) Beranda.gambar(w, { status, ikon, buka, pergi: u => { history.pushState(null, "", u); arahkan(); }, menu: lain }); else w.append(lain);
  }

  const gagalData = e => { pesan(...(GALAT[e.message] || ["Data belum bisa dimuat", "Periksa koneksi, lalu muat ulang halaman ini."]));
    // Galat yang bisa hilang sendiri diberi tombol, Selama izin belum diketahui, halaman dimuat ulang.
    if (!["IZIN", "TIDAK_ADA", "BELUM_ADA", "PEKERJAAN_KOSONG", "DATAHALTE_KOSONG", "TIDAK_TERDAFTAR", "TIDAK_BOLEH", "BUKAN_PENGELOLA", "LOGIN", "SKRIP"].includes(e.message)) for (const p of document.querySelectorAll("[data-layar] .badan [data-pesan]")) { const b = el("button", "Coba lagi", "btn"); b.type = "button"; b.addEventListener("click", () => status ? arahkan() : location.reload()); p.append(b); }
    console.error(e);
  };

  // Alamat menentukan layar: ?d=halte membuka Voice of Halte, selain itu daftar dashboard.
  let giliran = 0;
  async function arahkan() {
    const d = new URLSearchParams(location.search).get("d"), halte = d === "halte", kelola = d === "akses", absensi = d === "absensi", pekerjaan = d === "pekerjaan", tugas = d === "tugas", dh = d === "data-halte", gbr = d === "gambar", lk = d === "link" && Link.siap(), c = PORTAL_CONFIG.sharepoint, ini = ++giliran;
    pesan(); scrollTo(0, 0); document.title = "Portal Prasarana";
    if (status && !status.terdaftar) { $("#nav").hidden = true; document.body.classList.remove("di-halte"); lihat("publik"); return Akses.layarMinta(status, orang.email); }
    const layar = halte ? "halte" : kelola ? "kelola" : absensi ? "absensi" : pekerjaan ? "pekerjaan" : tugas ? "tugas" : dh ? "datahalte" : gbr ? "gambar" : lk ? "link" : "dalam";
    const tunggu = () => { Muat.buka(layar); lihat("muat", layar); };
    for (const a of document.querySelectorAll("#nav a")) if ((new URL(a.href).searchParams.get("d") || "") === (d || "")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    // Kepala mengikuti halaman, seperti di Timesheet: judul halaman, lalu menunya sendiri.
    $("#judul").textContent = halte ? "Voice of Halte" : "Departemen Pengembangan Prasarana";
    $("#subjudul").textContent = halte ? "Departemen Pengembangan Prasarana" : "Portal terintegrasi";
    $("#nav").hidden = halte; $("#ke-beranda").hidden = !halte;
    $("#halte-info").hidden = false;
    document.body.classList.remove("di-halte");
    if (kelola) {
      if (!status) return tunggu();
      // Daftar dari kunjungan sebelumnya di tab ini langsung tampil, lalu dicocokkan lagi dengan script.
      if (Akses.adaDaftar()) { lihat("kelola"); $("#kelola-isi").hidden = false; } else tunggu();
      try { await Akses.layarKelola(status, BAWAAN.filter(b => !b.izin).map(b => b.Title)); $("#kelola-isi").hidden = false; } catch (e) { if (ini === giliran) { $("#kelola-isi").hidden = true; gagalData(e); } }
      if (ini === giliran) lihat("kelola");
      return;
    }
    // Isinya hanya tautan ke SharePoint, yang memeriksa sendiri siapa yang boleh membuka berkasnya.
    if (lk) {
      if (!status) return tunggu();
      if (Link.adaData()) lihat("link"); else tunggu();
      try { await Link.buka(); } catch (e) { if (ini === giliran) { $("#link-isi").hidden = true; gagalData(e); } }
      if (ini === giliran) lihat("link");
      return;
    }
    if (gbr) return status ? lihat("gambar") : tunggu();
    if (absensi) {
      if (!status) return tunggu();
      if (Absensi.adaData()) lihat("absensi"); else tunggu();
      try { await Absensi.buka(); } catch (e) { if (ini === giliran) gagalData(e); }
      if (ini === giliran) lihat("absensi");
      return;
    }
    if (pekerjaan) {
      if (!status) return tunggu();
      if (Pekerjaan.adaData()) lihat("pekerjaan"); else tunggu();
      try { await Pekerjaan.buka(); } catch (e) { if (ini === giliran) gagalData(e.message === "BELUM_ADA" ? new Error("PEKERJAAN_KOSONG") : e); }
      if (ini === giliran) lihat("pekerjaan");
      return;
    }
    if (dh) {
      if (!status) return tunggu();
      if (DataHalte.adaData()) lihat("datahalte"); else tunggu();
      let sesudah = null;
      try { sesudah = await DataHalte.buka(status.izin); } catch (e) { if (ini === giliran) gagalData(e.message === "BELUM_ADA" ? new Error("DATAHALTE_KOSONG") : e); }
      if (ini === giliran) { lihat("datahalte"); sesudah?.(); }
      return;
    }
    if (tugas) {
      if (!status) return tunggu();
      if (Tugas.adaData()) lihat("tugas"); else tunggu();
      try { await Tugas.buka(); } catch (e) { if (ini === giliran) gagalData(e); }
      if (ini === giliran) lihat("tugas");
      return;
    }
    if (!halte) {
      if (!status) return tunggu();
      lihat("dalam"); $("#daftar").hidden = false; gambar([]); if (!(c && c.daftar)) return;
      try { const b = await Masuk.baris(c.daftar); if (ini === giliran) gambar(b); } catch (e) { if (ini === giliran) gagalData(e); }
      return;
    }
    if (!PORTAL_CONFIG.skrip && !(c && c.halte)) { lihat("halte"); return pesan("Login berhasil", "Data dashboard belum disambungkan."); }
    if (Halte.terbuka()) lihat("halte"); else tunggu();
    try {
      // Data sudah datang: beri layar menunggu satu kesempatan tampil sebelum peta dan grafik digambar.
      await Halte.buka(PORTAL_CONFIG, async () => { if (ini !== giliran) return; await new Promise(f => setTimeout(f, 60)); if (ini === giliran) lihat("halte"); });
      if (ini === giliran) { $("#halte-info").hidden = true; document.body.classList.add("di-halte"); const h = new URLSearchParams(location.search).get("h"); if (h) Halte.pilih(h); }
    } catch (e) { if (ini === giliran) { lihat("halte"); gagalData(e); } }
  }

  function tandaiAkun() {
    // Sapaan menurut jam di Jakarta, apa pun zona waktu perangkatnya.
    const kini = new Date(), jam = +kini.toLocaleString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
    $("#sapa").textContent = `Selamat ${jam < 11 ? "pagi" : jam < 15 ? "siang" : jam < 18 ? "sore" : "malam"}${orang.nama ? ", " + orang.nama.split(" ")[0] : ""}. ${kini.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })}`;
    $("#nama").textContent = $("#nama-lengkap").textContent = orang.nama; $("#email").textContent = orang.email; $("#akun").hidden = !orang.nama;
    const kata = orang.nama.split(/[^\p{L}]+/u).filter(Boolean); $("#inisial").textContent = ((kata[0] || "?")[0] + (kata.length > 1 ? kata[kata.length - 1][0] : "")).toUpperCase();
    $("#akun summary").setAttribute("aria-label", "Akun " + orang.nama);
  }

  // Izin dari kunjungan terakhir di browser ini dipakai dulu supaya beranda langsung tampil, lalu dicocokkan dengan script.
  // Ini hanya menentukan menu yang digambar. Data tetap diperiksa script setiap kali diminta, dan izinnya dihapus saat keluar.
  let tertaut = false;
  function terimaStatus(s) {
    status = s; Masuk.tandai(Boolean(s.terdaftar && s.izin?.timesheet)); try { if (!s.terdaftar) localStorage.removeItem("portal-izin"); else localStorage.setItem("portal-izin", JSON.stringify({ milik: orang.tanda, s: { ...s, ajuan: 0 } })); } catch {}
    if (s.kelola) Akses.siapkanDaftar();
    if (orang.jenis === "kode") { orang.nama = s.nama; orang.email = s.email; tandaiAkun(); }
    $("#nav-halte").hidden = !s.izin?.halte; $("#nav-absensi").hidden = !s.izin?.absensi; if (s.izin?.absensi) Absensi.siapkan(); $("#nav-pekerjaan").hidden = !s.izin?.pekerjaan; if (s.izin?.pekerjaan) Pekerjaan.siapkan(); $("#nav-tugas").hidden = !s.izin?.tugas; if (s.izin?.tugas && !Tugas.adaData()) Tugas.siapkan(n => { $("#nav-tugas").textContent = "Tugas" + (n ? ` (${n})` : ""); }); $("#nav-gambar").hidden = $("#nav-datahalte").hidden = !s.terdaftar; if (s.terdaftar) DataHalte.siapkan(s.izin); $("#nav-link").hidden = !s.terdaftar || !Link.siap(); $("#nav-akses").hidden = !s.kelola; if (s.kelola && !tertaut) { tertaut = true; Akses.tautanTimesheet($("#ke-timesheet"), orang); } jumlahAjuan(s.ajuan);
  }
  const jumlahAjuan = n => { Beranda.ajuan(n || 0); $("#nav-akses").textContent = "Akses portal" + (n ? ` (${n})` : ""); };

  async function dalam() {
    tandaiAkun(); Akses.saatAjuanBerubah(jumlahAjuan);
    const kotak = $("#akun"), salin = $("#salin span"), tutup = () => { kotak.open = false; };
    addEventListener("click", e => { if (!kotak.contains(e.target)) tutup(); });
    kotak.addEventListener("focusout", e => { if (e.relatedTarget && !kotak.contains(e.relatedTarget)) tutup(); });
    addEventListener("keydown", e => { if (e.key === "Escape" && kotak.open) { tutup(); $("#akun summary").focus(); } });
    $("#salin").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(orang.email); salin.textContent = "Alamat tersalin"; }
      catch { getSelection().selectAllChildren($("#email")); salin.textContent = "Tekan Ctrl+C untuk menyalin"; }
      setTimeout(() => { salin.textContent = "Salin alamat login"; }, 2500);
    });
    addEventListener("popstate", arahkan);
    for (const n of document.querySelectorAll("#nav a, #ke-beranda")) n.addEventListener("click", buka(n.href));
    Halte.siapkanData(PORTAL_CONFIG);
    try { const v = JSON.parse(localStorage.getItem("portal-izin")); if (v && orang.tanda && v.milik === orang.tanda) terimaStatus(v.s); } catch {}
    const inti = () => JSON.stringify(status && [status.terdaftar, status.kelola, status.izin]), awal = inti(), tampil = arahkan();
    try { 
      // Tanpa script Google, izin dijaga oleh SharePoint sendiri.
      terimaStatus(PORTAL_CONFIG.skrip ? await Akses.saya() : { terdaftar: true, izin: { halte: true, timesheet: true } });
       if (inti() !== awal && !document.body.classList.contains("di-halte") && !(new URLSearchParams(location.search).get("d") === "halte" && status.terdaftar)) await arahkan(); }
    catch (e) {
      if (e.message === "LOGIN" && orang.jenis === "kode") { Masuk.lupakanSesi(); location.replace(location.pathname); return; }
      if (!status) { const d = new URLSearchParams(location.search).get("d"); if (d !== "halte") { lihat(d === "akses" ? "kelola" : d === "tugas" ? d : d === "data-halte" ? "datahalte" : d === "absensi" || d === "pekerjaan" || d === "gambar" || d === "link" ? d : "dalam"); $("#daftar").hidden = true; gagalData(e); } }
    }
    await tampil;
  }

  function gagalMasuk(e) {
    console.error(e);
    const t = String((e && (e.errorMessage || e.message)) || ""), nomor = (t.match(/AADSTS\d+/) || [e && e.errorCode || ""])[0];
    if (/AADSTS50105/.test(t)) pesan("Akun Anda belum terdaftar untuk portal ini", "Minta pengelola portal menambahkan akun Anda.");
    else if (/AADSTS(65001|90094|90095)/.test(t)) pesan("Akun ini belum diizinkan TI", `Masuk dengan kode lewat email dulu. (${nomor})`);
    else if (/access_denied|AADSTS65004|user_cancelled/.test(t + nomor)) pesan("Login dibatalkan", "Tekan lagi tombolnya, atau pakai kode lewat email.");
    else pesan("Login Microsoft 365 belum berhasil", "Coba lagi, atau pakai kode lewat email." + (nomor ? ` (${nomor})` : ""));
  }

  // Halaman masuk yang masih terbuka ikut masuk saat orangnya masuk di timesheet atau di tab portal lain.
  function tungguTimesheet() {
    const t = Masuk.diTimesheet(); $("#lanjut-timesheet").hidden = !t || Boolean(t.h);
    addEventListener("storage", e => {
      if (!orang && e.newValue && ["portal-masuk", "tsm-pembimbing"].includes(e.key) && !$("#pintu-utama").hidden) { sessionStorage.removeItem("portal-coba"); location.reload(); }
    });
  }

  async function mulai() {
    if (!Masuk.siap()) { Akses.siapkanPublik(); lihat("publik"); $("#masuk").disabled = true; return pesan("Login belum aktif", "Client ID dari Microsoft Entra ID belum diisi di config.js."); }
    // Kembali dari Microsoft: tampilkan bahwa login sedang diperiksa, bukan halaman kosong.
    if (/[#&]code=/.test(location.hash) && !Masuk.jendelaKecil()) { lihat("publik"); Akses.tunggu("Sedang masuk…", "Akun Microsoft sedang diperiksa."); }
    Halte.siapkanAlat();
    let galat = null;
    try { orang = await Masuk.mulai(() => { lihat("publik"); Akses.tunggu("Sedang masuk…", "Login timesheet Anda dipakai juga di portal."); }); } catch (e) { galat = e; }
    let ke = 0;
    const masuk = async () => {
      const ini = ++ke; pesan();
      if (Masuk.pakaiJendela()) Akses.tunggu("Lanjutkan di jendela Microsoft", "Pilih akun kantor Anda di jendela kecil yang terbuka.", true);
      else Akses.tunggu("Membuka Microsoft…", "Setelah masuk, Anda kembali ke portal ini.");
      try { const o = await Masuk.masuk(); if (o && !orang) { orang = o; localStorage.removeItem("portal-ajuan"); await dalam(); } }
      catch (e) { if (ini === ke && !orang) { Akses.buka("pintu-utama", false); gagalMasuk(e); } }
    };
    for (const id of ["#masuk", "#ulang-ms"]) $(id).addEventListener("click", masuk);
    $("#batal-ms").addEventListener("click", () => { ke++; Akses.buka("pintu-utama", false); $("#masuk").focus(); });
    // Kembali ke halaman ini lewat tombol mundur di ponsel: jangan tertahan di layar menunggu.
    addEventListener("pageshow", e => { if (e.persisted && !orang) Akses.buka("pintu-utama", false); });
    $("#keluar").addEventListener("click", () => Masuk.keluar());
    if (orang) await dalam(); else { lihat("publik"); Akses.siapkanPublik(); if (galat) gagalMasuk(galat); tungguTimesheet(); }
  }
  mulai();
})();
