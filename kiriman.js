// Alat bersama Transmital untuk menu portal dan halaman konsultan: mengunggah, mengunduh, tanda status, dan unduhan Excel.
window.Kiriman = (() => {
  const { el } = Pola;
  const STATUS = { A: ["beres", "Disetujui"], B: ["jalan", "Disetujui dengan catatan"], C: ["cek", "Perlu diperbaiki"], P: ["rencana", "Menunggu diperiksa"], I: ["rencana", "Untuk diketahui"], X: ["rencana", "Dibatalkan"] };
  const tanda = s => el("span", [el("i", ["A", "B", "C"].includes(s) ? s : null, "po-" + STATUS[s][0]), STATUS[s][1]], "tr-tanda" + (["A", "B", "C"].includes(s) ? " huruf" : ""));
  const GAMBAR = { berkas: "M6 2.5h8l4.5 4.5v14.5h-12.5zM14 2.5v4.5h4.5", unggah: "M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5", unduh: "M12 4v12m-5-5 5 5 5-5M4 15v5h16v-5", cek: "m5 12.5 4.5 4.5L19 7.5", awas: "M12 4 2.8 20h18.4zM12 10v4.5m0 2.5v.1", kiri: "M14.5 5 8 12l6.5 7", salin: "M9 9V4.5h10.5V15H15M4.5 9H15v10.5H4.5z", hapus: "M6 6l12 12M18 6 6 18", orang: "M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c.500-4 3-6 7-6s6.5 2 7 6", jam: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2" };
  const ikon = n => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "tr-ik"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", GAMBAR[n]); s.append(p); return s; };
  const tombol = (teks, kelas, klik, gbr) => { const b = el("button", [gbr ? ikon(gbr) : null, teks], kelas, { type: "button" }); b.addEventListener("click", klik); return b; };
  const hari = t => t.slice(0, 10), kini = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const tgl = t => new Date(t.length > 10 ? t : t + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const jam = t => new Date(t).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const sisa = t => { const n = Math.round((Date.parse(t) - Date.parse(kini())) / 864e5); return n < 0 ? `Lewat ${-n} hari` : n === 0 ? "Hari ini" : n === 1 ? "Besok" : `${n} hari lagi`; };
  const tenggat = t => el("span", [ikon("jam"), sisa(t)], "tr-jam" + (t < kini() ? " lewat" : Date.parse(t) - Date.parse(kini()) <= 1728e5 ? " dekat" : ""), { title: tgl(t) });
  const besar = n => n >= 1e9 ? (n / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " GB" : n >= 1e6 ? (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";

  async function kirim(isi) {
    const r = await (await fetch(PORTAL_CONFIG.transmital.skrip, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", body: JSON.stringify(isi) })).json();
    if (r.galat) throw new Error(r.galat);
    return r;
  }
  const PESAN = {
    LOGIN: "Login perlu diperbarui. Muat ulang halaman, lalu masuk kembali.", TIDAK_TERDAFTAR: "Akun Anda belum terdaftar di portal.", TIDAK_ADA: "Data ini tidak ditemukan. Muat ulang halaman.", HAK: "Anda tidak punya hak untuk tindakan ini.",
    KODE_SALAH: "Kode tidak cocok atau sudah lewat waktunya. Periksa lagi, atau minta kode baru.", KODE_BATAS: "Terlalu banyak permintaan kode. Coba lagi 30 menit lagi.", SESI: "Waktu masuk Anda habis. Masuk kembali dengan kode baru.",
    KODE_PROYEK: "Kode proyek berbentuk TJ, dua angka tahun, tanda hubung, lalu tiga huruf. Contohnya TJ27-ABC.", KODE_DIPAKAI: "Kode proyek itu sudah dipakai.", ISIAN: "Ada isian yang belum lengkap.", EMAIL: "Ada alamat email yang belum benar.", KONTAK: "Isi paling sedikit satu orang penerima.", ALASAN: "Isi alasannya untuk butir wajib yang dilonggarkan.", TEMPEL: "Belum ada nomor lembar yang dikenali. Salin kolom nomor dan judul dari Excel.", BUTIR_DOBEL: "Butir tambahan itu sudah ada di daftar.", BUTIR_DIPAKAI: "Dokumen itu sudah pernah dikirim, jadi tidak bisa dihapus. Ubah menjadi tidak perlu.", PIC: "Pilih paling sedikit satu PIC.",
    ISI_KIRIMAN: "Ada berkas yang belum sesuai, atau baru saja dikirim orang lain. Muat ulang halaman, lalu periksa lagi.", BELUM_LENGKAP: "Belum semuanya selesai. Periksa lagi yang masih kosong.", SUDAH: "Ini sudah selesai sebelumnya. Muat ulang halaman.", CATATAN: "Isi catatannya dulu.", BERUBAH: "Berkas di Google Drive tidak lagi sama dengan saat diterima, jadi tidak diunduh. Beri tahu pengelola portal.", SURAT: "Kode belum bisa dikirim. Coba lagi nanti.", UNDUH: "Unduhan terputus. Coba lagi.", UNGGAH: "Unggahan terputus. Tekan Kirim lagi untuk mengulang."
  };
  const kata = e => PESAN[e.message] || "Belum berhasil. Periksa koneksi, lalu coba lagi.";

  /* ---------- unggah: langsung ke Google Drive, atau sepotong-sepotong lewat script bila jaringan menahannya ---------- */
  const POTONG = 8 * 1024 * 1024; let titip = false;
  const taruh = (alamat, berkas, maju) => new Promise((ok, gagal) => { const x = new XMLHttpRequest(); x.open("PUT", alamat); x.upload.onprogress = e => maju(e.loaded); x.onload = () => x.status < 300 ? ok() : gagal(new Error("UNGGAH")); x.onerror = () => gagal(new Error("JARINGAN")); x.send(berkas.slice(0, berkas.size, "")); }); // tanpa jenis berkas, supaya jenis yang ditetapkan script tetap berlaku
  const teks64 = b => new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(",") + 1)); r.onerror = () => gagal(new Error("UNGGAH")); r.readAsDataURL(b); });
  async function lewatScript(alamat, berkas, maju, bagian) {
    for (let dari = 0; dari < berkas.size; dari += POTONG) { await bagian({ alamat, dari, total: berkas.size, data: await teks64(berkas.slice(dari, dari + POTONG)) }); maju(Math.min(dari + POTONG, berkas.size)); }
  }
  // alamat = [[urutan, alamat unggah]], ambil(urutan) = berkasnya, bagian = aksi cadangan, maju(terkirim, selesai)
  async function unggah(alamat, ambil, bagian, maju) {
    const antre = alamat.slice(), n = {}; let selesai = 0; const lapor = () => maju(Object.values(n).reduce((a, b) => a + b, 0), selesai);
    const kerja = async () => {
      for (let t; (t = antre.shift());) {
        const [i, u] = t, b = ambil(i), m = x => { n[i] = x; lapor(); };
        if (!titip) try { await taruh(u, b, m); } catch (e) { if (e.message !== "JARINGAN") throw e; n[i] = 0; await lewatScript(u, b, m, bagian); titip = true; } else await lewatScript(u, b, m, bagian);
        n[i] = b.size; selesai++; lapor();
      }
    };
    await Promise.all([kerja(), kerja(), kerja()]);
  }
  /* ---------- unduh: berkas disusun kembali di browser ---------- */
  // Sepotong 4 MB, empat sekaligus. Script Google menolak jawaban yang terlalu besar; ukurannya harus sama dengan BATAS.unduh di script.
  const UNDUH = 4 * 1024 * 1024;
  async function ambil(berkas, aksi, maju) {
    const isi = new Array(Math.ceil(berkas.ukuran / UNDUH)); let urut = 0, selesai = 0;
    const potong = async (i, sisa = 2) => { try { return await aksi({ berkas: berkas.id, dari: i * UNDUH }); } catch (e) { if (!sisa || PESAN[e.message]) throw e; return potong(i, sisa - 1); } };
    const kerja = async () => { for (let i; (i = urut++) < isi.length;) { const d = atob((await potong(i)).data), u = new Uint8Array(d.length); for (let j = 0; j < d.length; j++) u[j] = d.charCodeAt(j); isi[i] = new Blob([u]); maju?.(++selesai / isi.length); } };
    await kerjaSama(kerja); const b = new Blob(isi, { type: /\.pdf$/i.test(berkas.simpan) ? "application/pdf" : "application/octet-stream" });
    if (b.size !== berkas.ukuran) throw new Error("UNDUH"); return b;
  }
  const kerjaSama = k => Promise.all([k(), k(), k(), k()]);
  function simpan(blob, nama) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
  const daftarBerkas = (daftar, aksi, lapor) => el("ul", daftar.map(b => {
    const t = tombol(b.simpan, "tr-unduh", async () => { t.disabled = true; try { simpan(await ambil(b, aksi, p => { ket.textContent = p < 1 ? `Mengunduh ${Math.round(p * 100)}%` : besar(b.ukuran); }), b.simpan); } catch (e) { lapor(kata(e)); } t.disabled = false; ket.textContent = besar(b.ukuran); }, "unduh"), ket = el("small", besar(b.ukuran)); return el("li", [t, ket]);
  }), "tr-berkas");
  function semua(daftar, aksi, lapor) { const t = tombol(`Unduh semua (${daftar.length})`, "btn g", async () => { t.disabled = true; try { for (const [i, b] of daftar.entries()) { t.lastChild.textContent = `Mengunduh ${i + 1} dari ${daftar.length}`; simpan(await ambil(b, aksi), b.simpan); } } catch (e) { lapor(kata(e)); } t.disabled = false; t.lastChild.textContent = `Unduh semua (${daftar.length})`; }, "unduh"); return t; }
  function excel(baris, nama) {
    const sel = v => { const s = String(v ?? "").replace(/[\t\r\n"]/g, " "); return /^[=+\-@]/.test(s) ? "'" + s : s; }, isi = baris.map(b => b.map(sel).join("\t")).join("\r\n"), b = new Uint16Array(isi.length + 1);
    b[0] = 0xFEFF; for (let i = 0; i < isi.length; i++) b[i + 1] = isi.charCodeAt(i); simpan(new Blob([b], { type: "text/csv" }), nama);
  }
  // Kelengkapan satu tahap: yang kurang dulu, yang sudah ada dilipat.
  function kelengkapan(l) {
    const wajib = l.filter(b => b.w === "W" && !b.lewati), ada = wajib.filter(b => b.ada), kurang = Periksa.kurang(l), lain = l.filter(b => b.w !== "W" && !b.ada && !b.lewati), lewat = l.filter(b => b.lewati);
    const baris = (b, k) => el("li", [ikon(k ? "cek" : "awas"), el("span", [b.n, b.lewati ? el("small", b.lewati) : b.kontrak ? el("small", "Diminta kontrak") : null])], k ? "ada" : "");
    return el("div", [el("p", [el("strong", `${ada.length} dari ${wajib.length}`), " butir wajib sudah ada"], "tr-hitung"), Pola.gaya(el("div", el("i"), "tr-maju"), { "--p": wajib.length ? ada.length / wajib.length : 1 }),
      kurang.length ? el("ul", kurang.map(b => baris(b, false)), "tr-butir") : wajib.length ? el("p", "Semua butir wajib sudah lengkap.", "tr-oke") : null,
      ada.length ? el("details", [el("summary", `Sudah ada (${ada.length})`), el("ul", ada.map(b => baris(b, true)), "tr-butir")]) : null,
      lain.length ? el("details", [el("summary", `Cukup garis besar atau bila ada (${lain.length})`), el("ul", lain.map(b => el("li", [el("span", b.n)])), "tr-butir")]) : null,
      lewat.length ? el("details", [el("summary", `Tidak diminta kontrak ini (${lewat.length})`), el("ul", lewat.map(b => baris(b, true)), "tr-butir")]) : null], "tr-lengkap");
  }
  return { el, STATUS, tanda, ikon, tombol, tgl, jam, hari, kini, sisa, tenggat, besar, kirim, kata, unggah, ambil, simpan, daftarBerkas, semua, excel, kelengkapan };
})();
