// Menambah, mengarsipkan, dan memperbarui daftar pekerjaan. Dimuat hanya saat tombolnya ditekan.
// Berkas RKA dibaca di komputer pengguna; yang dikirim ke script Google hanya hasil yang sudah disetujui. Hak diperiksa di server.
window.KelolaKerja = (() => {
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) k in e ? e[k] = sifat[k] : e.setAttribute(k, sifat[k]); return e; };
  const tombol = (teks, kelas, kerja, sifat) => { const b = el("button", teks, kelas, { type: "button", ...sifat }); b.addEventListener("click", () => kerja(b)); return b; };
  const opsi = l => l.map(([v, t]) => el("option", t, "", { value: v })), pilih = (l, kini, sifat) => { const s = el("select", opsi(l), "", sifat); s.value = kini; return s; };
  const dlg = el("dialog", null, "tambah", { id: "kerja-form", "aria-label": "Daftar pekerjaan" }); document.body.append(dlg);
  const ALASAN = { batal: "Dibatalkan", tunda: "Ditunda", gabung: "Digabung dengan pekerjaan lain", selesai: "Sudah selesai, tidak perlu dipantau", ganda: "Tercatat dua kali" };
  const PESAN = {
    ISIAN: "Periksa lagi isiannya. Nilai rupiah tidak boleh ditulis di sini, karena halaman ini dibuka orang tanpa izin Anggaran.", BUKAN_PENGELOLA: "Hanya pengelola portal yang bisa melakukan ini.", TIDAK_BOLEH: "PIC hanya bisa mengusulkan untuk pekerjaannya sendiri.",
    TIDAK_ADA: "Datanya sudah tidak ada. Muat ulang halaman.", SUDAH_ADA: "Usulan atau kode ini sudah dipakai.", BERUBAH: "Data pekerjaan sudah berubah sejak halaman ini dibuka. Muat ulang halaman, lalu ulangi.",
    PENUH: "Ruang penyimpanan penuh.", BATAS: "Terlalu banyak perubahan. Coba lagi satu jam lagi.", LOGIN: "Login perlu diperbarui. Tekan Keluar, lalu masuk kembali."
  };
  const kata = e => PESAN[e.message] || e.baca || "Belum tersimpan. Periksa koneksi, lalu coba lagi.";
  const salahBaca = t => Object.assign(new Error("BACA"), { baca: t });
  const kop = t => el("div", [el("h2", t), tombol("×", "tutup", () => dlg.close(), { "aria-label": "Tutup" })], "dialog-kop");
  const tampil = (f, fokus, lebar) => { dlg.classList.toggle("lebar", Boolean(lebar)); dlg.replaceChildren(f); if (!dlg.open) dlg.showModal(); fokus?.focus(); };

  /** Formulir: tombol dikunci selama menyimpan, galat tampil di atas tombol. periksa() mengembalikan teks galat. */
  function borang(judul, isi, teksKirim, periksa, jalan, fokus) {
    const galat = el("p", "", "galat", { role: "alert" }), kirim = el("button", teksKirim, "btn", { type: "submit" }), f = el("form", [kop(judul), ...isi, galat, kirim], "form", { noValidate: true });
    f.addEventListener("input", () => { galat.textContent = ""; });
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (kirim.disabled) return;
      if (galat.textContent = periksa() || "") return;
      kirim.disabled = true; kirim.textContent = "Menyimpan…";
      try { await jalan(); dlg.close(); } catch (x) { console.error(x); galat.textContent = kata(x); } finally { kirim.disabled = false; kirim.textContent = teksKirim; }
    });
    tampil(f, fokus); return f;
  }

  // ---- kemiripan nama, untuk mengingatkan pekerjaan yang mungkin sama
  const UMUM = new Set("dan di ke dari untuk pekerjaan jasa pembangunan halte transjakarta tahun 2026 2027 2028".split(" "));
  const kataKunci = t => new Set((t.toLowerCase().match(/[a-z0-9]+/g) || []).filter(x => !UMUM.has(x)));
  const mirip = (a, b) => { const A = kataKunci(a), B = kataKunci(b), sama = [...A].filter(x => B.has(x)).length; return sama / Math.max(1, Math.min(A.size, B.size)) * (sama > 1 ? 1 : .6); };
  const termirip = (nama, l) => l.map(p => [mirip(nama, p.n), p]).sort((a, b) => b[0] - a[0])[0] || [0];

  /** awal = pekerjaan tambahan yang diubah, atau usulan yang disetujui. */
  function pekerjaan(c, awal = {}, jenis = "tambah") {
    const usul = jenis === "usul", ubah = jenis === "ubah", kel = [...new Set([...c.proyek, ...c.arsip].map(p => p.g))].sort();
    const nama = el("input", null, "", { maxLength: 120, value: awal.n || "", autocomplete: "off" }), g = pilih([["", "Pilih kelompok"], ...kel.map(x => [x, x])], awal.g || ""), d = pilih([["Pengembangan", "Pengembangan Prasarana"], ["Proyek", "Manajemen Proyek"]], awal.d || "Pengembangan");
    const j = pilih([["Fisik", "Fisik"], ["Rencana", "Perencanaan atau kajian"], ["MK", "Manajemen konstruksi"]], awal.j || "Fisik"), m = el("input", null, "", { type: "month", value: awal.m || "", min: "2020-01", max: "2049-12", placeholder: "2027-03" }), s = el("input", null, "", { type: "month", value: awal.e || "", min: "2020-01", max: "2049-12", placeholder: "2027-09" });
    const t = el("textarea", null, "", { maxLength: 300, rows: 2, value: awal.t || "" }), cat = el("textarea", null, "", { maxLength: 300, rows: 2 }), pic = pilih([["", "Belum ditetapkan"], ...c.orang.map(o => [o.id, o.nama])], awal.o && c.orang.some(o => o.id === awal.o) ? awal.o : ""), ingat = el("p", "", "mut ket", { role: "status" });
    const cek = () => { const [n, p] = termirip(nama.value, [...c.proyek, ...c.arsip].filter(p => p.kunci !== awal.id)); ingat.textContent = nama.value.trim().length > 7 && n >= .75 ? `Mirip dengan “${p.n}” yang sudah ada${p.ar ? " di arsip" : ""}. Pastikan bukan pekerjaan yang sama.` : ""; ingat.hidden = !ingat.textContent; };
    nama.addEventListener("input", cek); cek();
    borang(usul ? "Usulkan pekerjaan" : ubah ? "Ubah pekerjaan" : "Tambah pekerjaan", [
      el("label", ["Nama pekerjaan", nama]), ingat, el("div", [el("label", ["Kelompok", g]), el("label", ["Jenis", j])], "isian"), el("div", [el("label", ["Mulai (boleh kosong)", m]), el("label", ["Selesai (boleh kosong)", s])], "isian"),
      el("div", [el("label", ["Departemen", d]), c.kelola && !ubah ? el("label", ["PIC", pic]) : ""], "isian"), el("label", ["Target (boleh kosong)", t]), usul ? el("label", ["Alasan pengusulan", cat]) : "",
      el("p", usul ? "Pekerjaan muncul di daftar setelah pengelola menyetujuinya." : ubah ? "" : "Kalau pekerjaannya masuk RKA nanti, kodenya disambungkan saat RKA baru diunggah. PIC dan tugasnya tetap.", "mut ket")
    ], usul ? "Kirim usulan" : ubah ? "Simpan" : "Tambahkan", () => {
      if (nama.value.trim().length < 5) { nama.focus(); return "Tulis nama pekerjaannya, minimal 5 huruf."; }
      if (!g.value) { g.focus(); return "Pilih kelompoknya."; }
      if (![m, s].every(x => !x.value || /^20[2-4]\d-(0[1-9]|1[0-2])$/.test(x.value))) return "Tulis bulan seperti 2027-03.";
      if (Boolean(m.value) !== Boolean(s.value)) return "Isi bulan mulai dan selesai, atau kosongkan keduanya.";
      if (m.value > s.value) return "Bulan selesai lebih awal daripada bulan mulai.";
      if (usul && cat.value.trim().length < 5) { cat.focus(); return "Tulis alasannya supaya pengelola bisa memutuskan."; }
    }, async () => {
      const v = { nama: nama.value.trim(), kelompok: g.value, dep: d.value, jenis: j.value, mulai: m.value, selesai: s.value, target: t.value.trim() };
      if (usul) { await Akses.minta("usulKerja", { ...v, catatan: cat.value.trim() }); return c.selesai("Usulan terkirim ke pengelola."); }
      const r = await Akses.minta("simpanKerja", { ...v, ...(ubah ? { kerja: awal.id } : { pic: pic.value, usulan: jenis === "setuju" ? awal.id : "" }) });
      await c.selesai(ubah ? "Perubahan tersimpan." : "Pekerjaan ditambahkan.", r.kerja);
    }, nama);
  }

  function arsip(c, p, usul) {
    const a = pilih([["", "Pilih alasan"], ...Object.entries(ALASAN)], ""), cat = el("textarea", null, "", { maxLength: 300, rows: 2 }), t = window.Tugas?.ringkas?.(p.kunci)?.find(x => x[0] === "Tugas")?.[1];
    borang(usul ? "Usulkan arsip" : "Arsipkan pekerjaan", [el("p", p.n, "ket"), el("label", ["Alasan", a]), el("label", ["Keterangan (boleh kosong)", cat]),
      el("p", "Pekerjaan hilang dari daftar dan hitungan, tetapi catatan, PIC, dan tugasnya tetap tersimpan dan bisa dikembalikan." + (t && t !== "Belum ada" ? ` Masih ada tugas: ${t}.` : "") + (p.k ? " Nilainya di tab Anggaran tidak berubah, karena mengikuti RKA." : ""), "mut ket")],
      usul ? "Kirim usulan" : "Arsipkan", () => { if (!a.value) { a.focus(); return "Pilih alasannya."; } },
      async () => { await Akses.minta(usul ? "usulKerja" : "arsipKerja", { kerja: p.kunci, alasan: a.value, catatan: cat.value.trim() }); await c.selesai(usul ? "Usulan terkirim ke pengelola." : "Pekerjaan diarsipkan."); }, a);
  }

  function tolak(c, u, judul) {
    const x = el("textarea", null, "", { maxLength: 300, rows: 3 });
    borang("Tolak usulan", [el("p", judul, "ket"), el("label", ["Alasan, dibaca pengusulnya", x])], "Tolak usulan", () => { if (x.value.trim().length < 3) { x.focus(); return "Tulis alasannya."; } },
      async () => { await Akses.minta("putusUsulan", { usulan: u.id, tolak: x.value.trim() }); await c.selesai("Usulan ditolak. Pengusul bisa membaca alasannya."); }, x);
  }

  // ---- membaca .xlsx tanpa pustaka luar: berkas zip berisi XML
  async function bukaZip(buf) {
    const v = new DataView(buf), b = new Uint8Array(buf); let i = buf.byteLength - 22;
    if (buf.byteLength < 100 || v.getUint32(0, true) !== 0x04034b50) throw salahBaca("Berkas ini tidak bisa dibaca. Pastikan jenisnya .xlsx dan tidak memakai kata sandi atau label enkripsi.");
    while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw salahBaca("Berkasnya tampak rusak. Unduh ulang, lalu coba lagi.");
    const isi = new Map(); let p = v.getUint32(i + 16, true);
    for (let n = v.getUint16(i + 10, true); n--;) { const pn = v.getUint16(p + 28, true); isi.set(new TextDecoder().decode(b.subarray(p + 46, p + 46 + pn)), [v.getUint16(p + 10, true), v.getUint32(p + 20, true), v.getUint32(p + 42, true)]); p += 46 + pn + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    return async nama => {
      const x = isi.get(nama); if (!x) return "";
      const a = x[2] + 30 + v.getUint16(x[2] + 26, true) + v.getUint16(x[2] + 28, true), d = b.subarray(a, a + x[1]);
      return x[0] ? new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text() : new TextDecoder().decode(d);
    };
  }
  const xml = t => new DOMParser().parseFromString(t, "text/xml"), semua = (d, n) => [...d.getElementsByTagNameNS("*", n)];
  const rapi = v => String(v ?? "").split(/\s+/).filter(Boolean).join(" "), angka = v => typeof v === "number" ? Math.round(v) : 0;

  /** Mencari lembar yang punya kolom ID Pekerjaan, Departemen, dan Nilai RKA 2027, lalu membaca barisnya. Baris yang tersembunyi filter ikut dibaca. */
  async function bacaRka(file) {
    const ambil = await bukaZip(await file.arrayBuffer()), buku = xml(await ambil("xl/workbook.xml")), rel = new Map(semua(xml(await ambil("xl/_rels/workbook.xml.rels")), "Relationship").map(r => [r.getAttribute("Id"), r.getAttribute("Target")]));
    const teks = semua(xml(await ambil("xl/sharedStrings.xml")), "si").map(s => semua(s, "t").filter(t => t.parentNode.localName !== "rPh").map(t => t.textContent).join(""));
    const baris = d => semua(d, "row").map(r => { const o = {}; for (const c of r.children) { const v = [...c.children].find(x => x.localName === "v")?.textContent, t = c.getAttribute("t"); const n = t === "s" ? teks[+v] : t === "inlineStr" ? semua(c, "t").map(x => x.textContent).join("") : v == null || t === "e" ? null : t === "str" || t === "b" ? v : +v; if (n != null && n !== "") o[c.getAttribute("r").replace(/\d+/, "")] = n; } return o; });
    const KOLOM = { dep: /^departemen$/, kat: /^kategori$/, w: /^nilai rka 2027/, n: /^peruntuk+an detail/, t: /^target$/, k: /^id pekerjaan$/ }, calon = [];
    for (const s of semua(buku, "sheet")) {
      if (s.getAttribute("state")) continue;
      const jalur = rel.get(s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id")) || "", t = await ambil(jalur.startsWith("/") ? jalur.slice(1) : "xl/" + jalur);
      const potong = t.search(/<(?:\w+:)?row [^>]*r="9"/), awal = potong < 0 ? t : t.slice(0, potong), mulai = awal.search(/<(?:\w+:)?row /); if (mulai < 0) continue;
      const atas = baris(xml(`<a xmlns:r="r" xmlns:x14ac="x" xmlns:mc="m" xmlns:xr="q">${awal.slice(mulai).replace(/<\/(?:\w+:)?sheetData>[\s\S]*$/, "")}</a>`)); let no = -1, kol;
      atas.some((r, i) => { kol = {}; for (const a in KOLOM) kol[a] = Object.keys(r).find(x => KOLOM[a].test(rapi(r[x]).toLowerCase())); if (Object.values(kol).every(Boolean)) no = i; return no >= 0; });
      if (no < 0) continue;
      const isi = baris(xml(t)).slice(no + 1).map(r => ({ k: rapi(r[kol.k]), dep: rapi(r[kol.dep]), c: rapi(r[kol.kat]), w: angka(r[kol.w]), a: rapi(r[kol.n]), t: rapi(r[kol.t]) }));
      calon.push({ lembar: s.getAttribute("name"), isi, n: isi.filter(x => /^RKA27-\d{3}$/.test(x.k)).length });
    }
    const r = calon.sort((a, b) => b.n - a.n)[0];
    if (!r || !r.n) throw salahBaca("Tidak ada lembar yang memuat kolom Departemen, Kategori, Nilai RKA 2027, Target, dan ID Pekerjaan. Pastikan yang dipilih berkas RKA 2027.");
    const asing = r.isi.filter(x => x.k && !/^RKA27-\d{3}$/.test(x.k)); if (asing.length) throw salahBaca(`Kode pekerjaan “${asing[0].k}” di lembar ${r.lembar} tidak dikenal. Bentuknya harus RKA27-001.`);
    const kode = new Map(); for (const x of r.isi) if (x.k) { const k = x.k.slice(6); if (kode.has(k)) throw salahBaca(`Kode ${x.k} muncul dua kali di lembar ${r.lembar}. Perbaiki dulu di Excel.`); kode.set(k, { ...x, k, t: x.t.length > 3 && !/\brp\.?\s*\d/i.test(x.t) ? x.t : "" }); }
    const ubahan = semua(xml(await ambil("docProps/core.xml") || "<a/>"), "modified")[0]?.textContent;
    return { lembar: r.lembar, kode, lain: r.isi.filter(x => !x.k && x.dep && x.w), nama: rapi(file.name.replace(/\.xlsx$/i, "").replace(/\s*\(\d+\)$/, "").replace(/\s+-\s+/g, " ")).slice(0, 60), tanggal: new Date((Date.parse(ubahan) || Date.now()) + 7 * 36e5).toISOString().slice(0, 10) };
  }

  /** Membandingkan RKA baru dengan data di portal. */
  function banding(c, r) {
    const lama = new Map(c.mentah.uang.kerja.map(x => [x.k, x])), dasar = new Map(c.mentah.umum.proyek.filter(p => p.k).map(p => [p.k, p])), h = { baru: [], hilang: [], nilai: [], target: [], ganti: [], kembali: [] };
    const arsipRka = new Set(c.arsip.filter(p => p.ar.a === "rka" && p.k).map(p => p.k));
    for (const [k, x] of r.kode) {
      const l = lama.get(k); if (!l) { if (dasar.has(k)) h.kembali.push(k); else h.baru.push(x); if (!dasar.has(k)) continue; }
      if (l && l.w !== x.w) h.nilai.push({ k, n: l.n, a: l.w, b: x.w });
      if (dasar.has(k) && dasar.get(k).t !== x.t) h.target.push({ k, n: dasar.get(k).n, a: dasar.get(k).t, b: x.t });
      if (l && (l.a ? l.a !== x.a : mirip(l.n, x.a) === 0)) h.ganti.push({ k, n: l.n, b: x.a });
    }
    const tampil = new Map(c.proyek.filter(p => p.k).map(p => [p.k, p]));
    for (const [k, x] of lama) if (!r.kode.has(k)) h.hilang.push({ k, n: x.n, w: x.w, p: tampil.get(k) });
    h.pulih = h.kembali.filter(k => arsipRka.has(k)); h.a = total(c.mentah.uang.ringkas); h.ringkas = ringkasan(r); h.b = total(h.ringkas);
    h.sama = !h.baru.length && !h.hilang.length && !h.nilai.length && !h.target.length && !h.ganti.length && !h.kembali.length && h.a === h.b;
    return h;
  }
  const total = o => Object.values(o).reduce((a, x) => a + Object.values(x).reduce((p, q) => p + q, 0), 0);
  const ringkasan = r => { const o = {}; for (const x of [...r.kode.values(), ...r.lain]) { const m = o[x.dep] ||= {}; m[x.c] = (m[x.c] || 0) + x.w; } return o; };

  /** Menyusun data baru. pilihan.baru = Map(kode → {nama, kelompok, proyek}). Jadwal kontrak, KPI, dan rencana serap tidak disentuh. */
  function terapkan(c, r, h, pilihan) {
    const umum = structuredClone(c.mentah.umum), uang = structuredClone(c.mentah.uang), teksTgl = c.tgl(r.tanggal), lama = new Map(uang.kerja.map(x => [x.k, x])), rups = new Map(uang.beda.map(x => [x.k, x]));
    const depDari = x => x.dep.startsWith("Pengembangan") ? "Pengembangan" : "Proyek", jenis = n => /^(MK |Manajemen)/.test(n) ? "MK" : /DED|BED|FS|Masterplan|[Pp]erencanaan|ajian|onsultansi|ANDALALIN|NDT/.test(n) ? "Rencana" : "Fisik";
    // Angka RUPS yang tercatat sama dengan RKA lama; begitu RKA berubah, selisihnya perlu muncul di "Perlu dicocokkan".
    for (const x of uang.kerja) { const b = r.kode.get(x.k)?.w ?? null, k = rups.get(x.k); if (k) k.rka = b; else if (!x.br && b !== x.w) rups.set(x.k, { k: x.k, n: x.n, rka: b, rups: x.w }); }
    for (const [k, x] of rups) if (x.rka === x.rups || (x.rka == null && !x.rups)) rups.delete(k);
    uang.beda = [...rups.values()];
    uang.kerja = [...r.kode.values()].map(x => { const l = lama.get(x.k), b = pilihan.baru.get(x.k), p = umum.proyek.find(p => p.k === x.k); return l ? { ...l, d: depDari(x), c: x.c, w: x.w, a: x.a } : { k: x.k, n: b?.nama || p.n, g: b?.kelompok || p.g, d: depDari(x), c: x.c, w: x.w, a: x.a, br: 1 }; });
    for (const p of umum.proyek) if (p.k) { const x = r.kode.get(p.k); if (x) { p.t = x.t; p.d = depDari(x); delete p.xr; } else p.xr = 1; }
    for (const [k, b] of pilihan.baru) if (b.proyek) { const x = r.kode.get(k); umum.proyek.push({ k, n: b.nama, g: b.kelompok, d: depDari(x), j: jenis(b.nama), t: x.t }); }
    uang.ringkas = h.ringkas; umum.sumber.rka = r.tanggal;
    umum.catatan.proyek[0] = umum.catatan.proyek[0].replace(/^Daftar pekerjaan mengikuti .*?\)\./, () => `Daftar pekerjaan mengikuti ${r.nama} (diubah ${teksTgl}).`);
    uang.catatan.ringkas = uang.catatan.ringkas.replace(/^.*?, diubah .*?, termasuk pajak/, () => `${r.nama}, diubah ${teksTgl}, termasuk pajak`);
    return { umum, uang };
  }
  const gz64 = async o => { const b = new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  const sha = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");

  function rka(c) {
    const f = el("input", null, "", { type: "file", accept: ".xlsx" }), kabar = el("p", "", "galat", { role: "alert" }), ket = el("p", "", "mut", { role: "status" });
    f.addEventListener("change", async () => {
      if (!f.files[0]) return; kabar.textContent = ""; ket.textContent = "Membaca dan membandingkan…"; f.disabled = true;
      try { const r = await bacaRka(f.files[0]); tinjau(c, r, banding(c, r)); } catch (e) { console.error(e); kabar.textContent = e.baca || "Berkas ini tidak bisa dibaca."; } finally { ket.textContent = ""; f.disabled = false; f.value = ""; }
    });
    const mundur = c.lama && c.lama === c.waktu ? tombol("Kembalikan data sebelum unggahan terakhir", "teks", async b => {
      if (!b.dataset.yakin) { b.dataset.yakin = 1; b.textContent = "Tekan sekali lagi untuk mengembalikan"; return; }
      b.disabled = true; try { await Akses.minta("kembalikanRka"); dlg.close(); await c.selesai("Data RKA sebelumnya sudah dikembalikan."); } catch (e) { kabar.textContent = kata(e); b.disabled = false; }
    }) : "";
    tampil(el("div", [kop("Unggah RKA baru"), el("p", `Yang dipakai sekarang: ${c.mentah.uang.catatan.ringkas.split(", termasuk")[0]}.`), el("label", ["Berkas Excel RKA 2027 (.xlsx)", f]), ket, kabar,
      el("p", "Berkasnya dibaca di komputer Anda dan tidak diunggah. Anda melihat dulu apa yang berubah sebelum menyetujuinya. Jadwal kontrak, KPI, rencana serap bulanan, PIC, tugas, dan catatan perkembangan tidak berubah.", "mut ket"), mundur], "form"), f);
  }

  function tinjau(c, r, h) {
    const rp = c.rp, selisih = (a, b) => `${b >= a ? "+" : "−"}${rp(Math.abs(b - a))}`, kel = [...new Set(c.proyek.map(p => p.g))].sort(), tb = c.proyek.filter(p => p.tb && !p.k), galat = el("p", "", "galat", { role: "alert" });
    const bagian = (judul, ket, isi, buka) => isi.length ? el("details", [el("summary", [el("b", judul), el("span", isi.length)]), ket ? el("p", ket, "mut") : "", el("ol", isi)], "kk-bagian", { open: buka }) : "";
    const baru = h.baru.map(x => {
      const [nm, serupa] = termirip(x.a, c.proyek), nama = el("input", null, "", { maxLength: 120, value: x.a.slice(0, 120), "aria-label": `Nama RKA27-${x.k}` }), g = pilih([["", "Pilih kelompok"], ...kel.map(k => [k, k])], nm >= .5 ? serupa.g : "", { "aria-label": `Kelompok RKA27-${x.k}` });
      const [nt, cocok] = termirip(x.a, tb), sama = pilih([["baru", "Pekerjaan baru"], ...tb.map(p => [p.kunci, `Sama dengan: ${p.n}`]), ["uang", "Hanya di Anggaran, bukan proyek"]], nt >= .6 ? cocok.kunci : "baru", { "aria-label": `Perlakuan RKA27-${x.k}` });
      const atur = () => { const p = tb.find(p => p.kunci === sama.value); nama.hidden = g.hidden = Boolean(p); }; sama.addEventListener("change", atur); atur();
      return { x, nama, g, sama, li: el("li", [el("span", [el("b", "RKA27-" + x.k), el("em", rp(x.w))]), el("small", x.a), el("div", [sama, nama, g], "kk-isi")]) };
    });
    const hilang = h.hilang.map(x => {
      const ada = x.p, s = ada ? pilih([["arsip", "Arsipkan"], ["tetap", "Tetap ditampilkan"]], ada.kt || ada.tb ? "tetap" : "arsip", { "aria-label": `Perlakuan ${x.n}` }) : null;
      return { x, s, li: el("li", [el("span", [el("b", x.n), el("em", rp(x.w))]), el("small", `RKA27-${x.k}` + (ada?.kt ? ", kontraknya masih tercatat" : "")), s || ""]) };
    });
    const ubahNilai = h.nilai.sort((a, b) => Math.abs(b.b - b.a) - Math.abs(a.b - a.a)).map(x => el("li", [el("span", [el("b", x.n), el("em", selisih(x.a, x.b))]), el("small", `RKA27-${x.k}: ${rp(x.a)} menjadi ${rp(x.b)}`)]));
    const ubahTarget = h.target.map(x => el("li", [el("b", x.n), el("small", `Semula: ${x.a || "kosong"}`), el("small", `Menjadi: ${x.b || "kosong"}`)])), ganti = h.ganti.map(x => el("li", [el("b", x.n), el("small", `RKA27-${x.k} kini tertulis: ${x.b}`)]));
    const kirim = tombol("Setujui dan perbarui", "btn", async b => {
      const kurang = baru.find(y => !y.nama.hidden && (y.nama.value.trim().length < 5 || !y.g.value)); if (kurang) { galat.textContent = `Lengkapi nama dan kelompok RKA27-${kurang.x.k}.`; kurang.li.closest("details").open = true; (kurang.nama.value.trim().length < 5 ? kurang.nama : kurang.g).focus(); return; }
      const pakai = baru.filter(y => y.nama.hidden).map(y => y.sama.value); if (new Set(pakai).size < pakai.length) { galat.textContent = "Satu pekerjaan tambahan hanya bisa disamakan dengan satu kode RKA."; return; }
      galat.textContent = ""; b.disabled = true; b.textContent = "Menyimpan…";
      try {
        const p = { baru: new Map(baru.map(y => { const t = tb.find(t => t.kunci === y.sama.value); return [y.x.k, { nama: t ? t.n : rapi(y.nama.value), kelompok: t ? t.g : y.g.value, proyek: y.sama.value !== "uang" }]; })) }, d = terapkan(c, r, h, p), umum = await gz64(d.umum), uang = await gz64(d.uang);
        await Akses.minta("unggahRka", { dasar: c.waktu, umum, uang, sidik: await sha(umum + "." + uang), sambung: baru.filter(y => y.nama.hidden).map(y => ({ kerja: y.sama.value, kode: y.x.k })), arsip: hilang.filter(y => y.s?.value === "arsip").map(y => y.x.p.kunci), pulih: c.arsip.filter(a => h.pulih.includes(a.k)).map(a => a.kunci) });
        dlg.close(); await c.selesai(`${r.nama} sudah dipakai.`);
      } catch (e) { console.error(e); galat.textContent = kata(e); } finally { b.disabled = false; b.textContent = "Setujui dan perbarui"; }
    });
    tampil(el("div", [kop(h.sama ? "Tidak ada yang berubah" : "Yang berubah di RKA baru"), el("p", `${r.nama}, diubah ${c.tgl(r.tanggal)}, lembar “${r.lembar}”, ${r.kode.size} pekerjaan berkode.`, "mut"),
      el("dl", [["Sekarang", rp(h.a)], ["RKA baru", rp(h.b)], ["Selisih", h.a === h.b ? "Tidak ada" : selisih(h.a, h.b)]].map(([a, b]) => el("div", [el("dt", a), el("dd", b)])), "kk-angka"),
      bagian("Pekerjaan baru", "", baru.map(y => y.li), true), bagian("Tidak ada lagi di RKA", "Yang diarsipkan hilang dari daftar Proyek, tetapi PIC, tugas, dan catatannya tetap dan bisa dikembalikan.", hilang.map(y => y.li), true),
      bagian("Kode sama, tetapi namanya berbeda", "Periksa apakah kodenya dipakai untuk pekerjaan lain. Nama di portal tidak diubah.", ganti, true), bagian("Nilai berubah", "", ubahNilai, ubahNilai.length < 8), bagian("Target berubah", "", ubahTarget), bagian("Kembali ada di RKA", "", h.kembali.map(k => el("li", "RKA27-" + k))),
      galat, el("div", [h.sama ? "" : kirim, tombol(h.sama ? "Tutup" : "Batal", "btn g", () => dlg.close())], "tombol")], "form"), null, true);
  }

  return { pekerjaan, arsip, tolak, rka, ALASAN, _uji: { bacaRka, banding, terapkan } };
})();
