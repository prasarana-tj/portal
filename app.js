(() => {
  const $ = s => document.querySelector(s);
  const COR = ["#D62126","#2F489C","#FDCB1C","#512C62","#D46425","#1BAC47","#914900","#DD3393","#45A49E","#9B1F21","#312F92","#7ABF7C","#7A357B","#F58929"];
  for (const w of COR) { const i = document.createElement("i"); i.style.background = w; $("#strip").append(i); }

  const el = (tag, teks, kelas) => { const e = document.createElement(tag); if (teks) e.textContent = teks; if (kelas) e.className = kelas; return e; };
  const lihat = id => { for (const s of document.querySelectorAll("[data-layar]")) s.hidden = s.dataset.layar !== id; };
  const pesan = (judul, isi) => { for (const p of document.querySelectorAll("[data-pesan]")) { p.hidden = !judul; p.children[0].textContent = judul || ""; p.children[1].textContent = isi || ""; p.children[2]?.remove(); } };

  const tautan = v => { const u = v && typeof v === "object" ? v.Url : v; try { const x = new URL(u); return x.protocol === "https:" ? x.href : null; } catch { return null; } };
  const tanggal = v => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? "Data per " + d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }) : ""; };

  const GALAT = {
    IZIN: ["Izin baca data belum disetujui", "Minta TI menyetujui izin Sites.Selected untuk aplikasi portal ini."],
    AKSES: ["Data belum bisa dibuka", "Portal belum diberi izin membaca SharePoint, atau akun Anda belum punya akses ke data ini. Hubungi pengelola portal."],
    TIDAK_ADA: ["Data portal tidak ditemukan", "Periksa alamat situs dan nama daftar SharePoint di config.js."],
    BELUM_ADA: ["Data Voice of Halte belum diisi", "Halaman ini akan terisi setelah datanya dimasukkan."],
    TIDAK_TERDAFTAR: ["Akun Anda belum terdaftar untuk Voice of Halte", "Minta pengelola portal menambahkan alamat login Anda: "],
    LOGIN: ["Login perlu diperbarui", "Tekan Keluar, lalu masuk kembali."],
    DATA_RUSAK: ["Data Voice of Halte belum lengkap", "Pembaruan data mungkin belum selesai. Coba muat ulang beberapa menit lagi, atau hubungi pengelola portal."],
    SKRIP: ["Halaman belum bisa dimuat lengkap", "Jaringan mungkin memblokir cdn.jsdelivr.net. Coba muat ulang halaman ini."]
  };

  // Dipakai selama daftar di SharePoint masih kosong atau belum bisa dibaca.
  const BAWAAN = [
    { Title: "Voice of Halte", Keterangan: "Suara pelanggan tentang halte di media sosial", Tautan: location.origin + location.pathname + "?d=halte" },
    { Title: "Timesheet magang", Keterangan: "Laporan harian pemagang dan tinjauan pembimbing", Tautan: "https://prasarana-tj.github.io/timesheet-maganghub/" }
  ];
  const buka = u => e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, "", u); arahkan(); };

  function gambar(baris) {
    const w = $("#daftar"); w.replaceChildren();
    const urut = [...(baris.length ? baris : BAWAAN)].sort((a, b) => (a.Urutan ?? 99) - (b.Urutan ?? 99));
    for (const b of urut) {
      const u = tautan(b.Tautan), k = el(u ? "a" : "div", "", "baris"), dalamPortal = u && u.startsWith(location.origin + location.pathname);
      if (u) k.href = u;
      if (dalamPortal) k.addEventListener("click", buka(u)); else if (u) { k.target = "_blank"; k.rel = "noopener noreferrer"; }
      const kiri = el("div"), kanan = el("div", "", "isi");
      kiri.append(el("h2", b.Title), el("p", b.Keterangan)); kanan.append(el("span", b.Kondisi), el("p", tanggal(b.DataPer)));
      k.append(kiri, kanan); if (u) k.append(el("span", dalamPortal ? "›" : "↗", "panah"));
      w.append(k);
    }
  }

  const gagalData = e => { pesan(...(GALAT[e.message] || ["Data belum bisa dimuat", "Periksa koneksi, lalu muat ulang halaman ini."])); if (e.message === "TIDAK_TERDAFTAR") for (const p of document.querySelectorAll("[data-pesan] p")) p.textContent += $("#email").textContent + ".";
    // Galat yang bisa hilang sendiri diberi tombol, supaya tidak perlu memuat ulang seluruh halaman.
    if (!["IZIN", "TIDAK_ADA", "BELUM_ADA", "TIDAK_TERDAFTAR", "LOGIN", "SKRIP"].includes(e.message)) for (const p of document.querySelectorAll("[data-layar] .badan [data-pesan]")) { const b = el("button", "Coba lagi", "btn"); b.type = "button"; b.addEventListener("click", arahkan); p.append(b); }
    console.error(e);
  };

  // Alamat menentukan layar: ?d=halte membuka Voice of Halte, selain itu daftar dashboard.
  let giliran = 0;
  async function arahkan() {
    const c = PORTAL_CONFIG.sharepoint, halte = new URLSearchParams(location.search).get("d") === "halte", ini = ++giliran;
    pesan(); scrollTo(0, 0); lihat(halte ? "halte" : "dalam");
    // Kepala mengikuti halaman, seperti di Timesheet: judul halaman, lalu menunya sendiri.
    $("#judul").textContent = halte ? "Voice of Halte" : "Departemen Pengembangan Prasarana";
    $("#subjudul").textContent = halte ? "Departemen Pengembangan Prasarana" : "Portal terintegrasi";
    $("#nav").hidden = halte; $("#ke-beranda").hidden = !halte;
    $("#halte-info").hidden = false;
    document.body.classList.remove("di-halte");
    if (!halte) gambar([]);
    if (!halte && !(c && c.daftar)) return;
    if (halte && !PORTAL_CONFIG.skrip && !(c && c.halte)) return pesan("Login berhasil", "Data dashboard belum disambungkan.");
    const tunggu = $(halte ? "#halte-memuat" : "#memuat"); tunggu.hidden = false;
    try {
      if (halte) { await Halte.buka(PORTAL_CONFIG); if (ini === giliran) { $("#halte-info").hidden = true; document.body.classList.add("di-halte"); } }
      else { const b = await Masuk.baris(c.daftar); if (ini === giliran) gambar(b); }
    } catch (e) { if (ini === giliran) gagalData(e); }
    finally { tunggu.hidden = true; }
  }

  async function dalam(orang) {
    $("#nama").textContent = $("#nama-lengkap").textContent = orang.nama; $("#akun").hidden = false;
    const kata = orang.nama.split(/[^\p{L}]+/u).filter(Boolean); $("#inisial").textContent = ((kata[0] || "?")[0] + (kata.length > 1 ? kata[kata.length - 1][0] : "")).toUpperCase();
    const kotak = $("#akun"), salin = $("#salin span"), tutup = () => { kotak.open = false; };
    $("#akun summary").setAttribute("aria-label", "Akun " + orang.nama);
    addEventListener("click", e => { if (!kotak.contains(e.target)) tutup(); });
    kotak.addEventListener("focusout", e => { if (e.relatedTarget && !kotak.contains(e.relatedTarget)) tutup(); });
    addEventListener("keydown", e => { if (e.key === "Escape" && kotak.open) { tutup(); $("#akun summary").focus(); } });
    $("#salin").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(orang.email); salin.textContent = "Alamat tersalin"; }
      catch { getSelection().selectAllChildren($("#email")); salin.textContent = "Tekan Ctrl+C untuk menyalin"; }
      setTimeout(() => { salin.textContent = "Salin alamat login"; }, 2500);
    });
    $("#email").textContent = orang.email;
    
    addEventListener("popstate", arahkan);
    for (const n of document.querySelectorAll("#nav a, #ke-beranda")) n.addEventListener("click", buka(n.href));
    Halte.siapkanData(PORTAL_CONFIG);
    await arahkan();
  }

  function gagalMasuk(e) {
    console.error(e);
    const t = String((e && (e.errorMessage || e.message)) || "");
    if (/AADSTS50105/.test(t)) pesan("Akun Anda belum terdaftar untuk portal ini", "Minta pengelola portal menambahkan akun Anda.");
    else if (/access_denied|AADSTS65004/.test(t)) pesan("Login dibatalkan", "Tekan tombol masuk untuk mencoba lagi.");
    else pesan("Login belum berhasil", "Coba lagi. Bila berulang, kirim kode ini ke TI: " + ((t.match(/AADSTS\d+/) || [e && e.errorCode || "tidak diketahui"])[0]));
  }

  async function mulai() {
    const tombol = $("#masuk");
    if (!Masuk.siap()) { lihat("publik"); tombol.disabled = true; return pesan("Login belum aktif", "Client ID dari Microsoft Entra ID belum diisi di config.js."); }
    Halte.siapkanAlat();
    let orang = null;
    try { orang = await Masuk.mulai(); } catch (e) { gagalMasuk(e); }
    tombol.addEventListener("click", async () => { tombol.disabled = true; pesan(); try { await Masuk.masuk(); } catch (e) { gagalMasuk(e); tombol.disabled = false; } });
    $("#keluar").addEventListener("click", () => Masuk.keluar());
    if (orang) await dalam(orang); else lihat("publik");
  }
  mulai();
})();
