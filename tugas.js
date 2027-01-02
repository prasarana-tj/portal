// Tugas tim: siapa mengerjakan apa, tenggatnya, dan hambatannya. Menempel ke daftar pekerjaan di pekerjaan.js.
// Hak mengubah diperiksa script Google; tombol di sini hanya mengikuti hak yang sama. Data hanya ada di memori tab.
(() => {
  const $ = s => document.querySelector(s), BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) k in e ? e[k] = sifat[k] : e.setAttribute(k, sifat[k]); return e; };
  const tombol = (teks, kelas, kerja, sifat) => { const b = el("button", teks, kelas, { type: "button", ...sifat }); b.addEventListener("click", () => kerja(b)); return b; };
  const kartu = (...isi) => el("section", isi, "pk-bg");
  const STATUS = { baru: "Belum mulai", jalan: "Dikerjakan", hambat: "Terhambat", selesai: "Selesai" };
  const PESAN = {
    ISIAN: "Periksa lagi isiannya.", TIDAK_BOLEH: "Anda tidak punya hak untuk perubahan ini.", TIDAK_ADA: "Tugas ini sudah dihapus. Muat ulang halaman.",
    BATAS: "Terlalu banyak perubahan. Coba lagi satu jam lagi.", PENUH: "Penyimpanan tugas penuh. Hapus dulu tugas lama yang sudah selesai.",
    LOGIN: "Login perlu diperbarui. Tekan Keluar, lalu masuk kembali.", BUKAN_PENGELOLA: "Hanya pengelola yang bisa menetapkan PIC pekerjaan."
  };
  const kata = e => PESAN[e.message] || "Belum tersimpan. Periksa koneksi, lalu coba lagi.";

  // ---- tanggal
  const geser = n => new Date(Date.now() + 7 * 36e5 + n * 864e5).toISOString().slice(0, 10), hariIni = () => geser(0);
  const wib = iso => new Date(Date.parse(iso) + 7 * 36e5).toISOString().slice(0, 10);
  const hari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const tgl = t => `${+t.slice(8, 10)} ${BLN[+t.slice(5, 7) - 1]}${t.slice(0, 4) === hariIni().slice(0, 4) ? "" : " " + t.slice(0, 4)}`;

  // ---- data
  let data = null, janji = null, waktu = 0, kerja = [], tab = "", kabarBadge = () => {};
  let semuaTugas = false, semuaTindak = false;
  const saring = { q: "", p: "", s: "aktif" }, sPic = { q: "", g: "", s: "" }, terbuka = new Set(), konsep = new Map();
  const ambil = () => janji ||= Promise.all([Akses.minta("tugas"), Pekerjaan.daftar().catch(() => [])]).then(([d, k]) => { if (data && JSON.stringify([d.orang, d.pic, k]) !== JSON.stringify([data.orang, data.pic, kerja])) cepat = null; data = d; kerja = k; waktu = Date.now(); lencana(); return d; }).finally(() => { janji = null; });
  const nama = id => data.orang.find(o => o.id === id)?.nama || "Sudah tidak di tim";
  const namaKerja = k => k ? kerja.find(x => x.kunci === k)?.n || "Pekerjaan " + (/^\d/.test(k) ? "RKA27-" + k : k.slice(2).replace(/-/g, " ")) : "";
  // Pekerjaan yang diarsipkan hilang dari pilihan dan hitungan, tetapi namanya tetap dikenali untuk tugas lama.
  const hidup = () => kerja.filter(k => !k.arsip), diarsipkan = k => Boolean(kerja.find(x => x.kunci === k)?.arsip);
  const lewat = t => t.s !== "selesai" && t.t < hariIni(), aktif = t => t.s !== "selesai";
  const utama = t => data.kelola || t.u === data.saya || Boolean(t.k && data.pic[t.k] === data.saya), bolehStatus = t => utama(t) || t.p === data.saya;
  const bolehTunjuk = k => data.kelola || Boolean(k && data.pic[k] === data.saya);
  const urut = (a, b) => aktif(b) - aktif(a) || (aktif(a) ? a.t.localeCompare(b.t) : (b.f || "").localeCompare(a.f || "")) || a.j.localeCompare(b.j);
  const jumlah = (l, f) => l.filter(f).length;
  function lencana() { kabarBadge(jumlah(data.tugas, t => t.p === data.saya && lewat(t))); }

  // ---- gambar: satu kotak = satu tugas, warnanya status. Nama tugas muncul saat ditunjuk.
  const inisial = n => { const k = n.split(/[^\p{L}]+/u).filter(Boolean); return ((k[0] || "?")[0] + (k.length > 1 ? k[k.length - 1][0] : "")).toUpperCase(); };
  const muka = n => el("i", inisial(n), "muka", { "aria-hidden": "true" });
  const kotak = l => el("span", [...l].sort(urut).map(t => el("i", null, "k-" + t.s, { title: `${t.j}, ${nama(t.p)}, ${STATUS[t.s].toLowerCase()}, tenggat ${tgl(t.t)}` })), "ktk", { "aria-hidden": "true" });
  const kunciWarna = (...s) => el("ul", [el("li", "Satu kotak satu tugas:"), ...s].map(k => typeof k !== "string" ? k : el("li", [el("i", null, "k-" + k), STATUS[k]])), "pk-kunci ktk-kunci");
  const KOLOM = [["Lewat", n => n < 0], ["7 hari", n => n >= 0 && n <= 7], ["8–14 hari", n => n > 7 && n <= 14], ["15–30 hari", n => n > 14 && n <= 30], ["Setelahnya", n => n > 30]];
  const PO = { baru: "rencana", jalan: "jalan", hambat: "cek", selesai: "beres" };
  // Setiap tugas masuk satu bagian saja: yang lewat atau terhambat didahulukan.
  const bagian = l => { const cek = l.filter(t => lewat(t) || t.s === "hambat"), sisa = l.filter(t => !cek.includes(t)); return [{ s: "cek", nama: "Lewat atau terhambat", n: cek.length }, { s: "jalan", nama: "Dikerjakan", n: jumlah(sisa, t => t.s === "jalan") }, { s: "rencana", nama: "Belum mulai", n: jumlah(sisa, t => t.s === "baru") }]; };
  const tempo = l => l.map(t => ({ nama: t.j, ket: tgl(t.t), hari: hari(hariIni(), t.t), s: lewat(t) ? "cek" : PO[t.s] })).filter(x => x.hari >= 0 && x.hari <= 45).sort((a, b) => a.hari - b.hari);
  // Perkembangan yang diisi PIC. Terpisah dari data Excel, dan didahulukan darinya.
  const SK = { rencana: ["Belum mulai", "rencana", "Target selesai"], jalan: ["Berjalan", "jalan", "Target selesai"], hambat: ["Terhambat", "cek", "Target selesai"], pelihara: ["Masa pemeliharaan", "beres", "Jatuh tempo BAST 2"], selesai: ["Selesai", "beres", "Tanggal selesai"] };
  const bolehPerbarui = k => Boolean(data && (data.kelola || data.pic[k] === data.saya));
  const ketKerja = v => [SK[v.s][0] + (v.n != null ? ` ${v.n}%` : ""), v.t && `${SK[v.s][2].toLowerCase()} ${tgl(v.t)}`].filter(Boolean).join(", ");

  let jam = 0;
  const kabar = (teks, gagal, aksi) => { const k = $("#tugas-kabar"); k.replaceChildren(teks, ...(aksi ? [aksi] : [])); k.className = (teks ? "ada" : "") + (gagal ? " galat" : ""); clearTimeout(jam); if (teks && teks !== "Menyimpan…") jam = setTimeout(() => kabar(""), gagal || aksi ? 9000 : 4000); };
  const ganti = t => { const i = data.tugas.findIndex(x => x.id === t.id); if (i < 0) data.tugas.push(t); else data.tugas[i] = t; lencana(); };

  // Perubahan status tampil seketika, lalu dicocokkan dengan jawaban server. Kalau ditolak, kembali seperti semula.
  async function ubah(t, isi, teks, tampil, balik) {
    const dulu = data.tugas.find(x => x.id === t.id);
    if (tampil) { ganti({ ...dulu, ...tampil }); gambar(); }
    kabar("Menyimpan…");
    try {
      const r = await Akses.minta("ubahTugas", { id: t.id, ...isi }); ganti(r.tugas);
      if (r.berikut) ganti(r.berikut); if (r.hapus) data.tugas = data.tugas.filter(x => x.id !== r.hapus);
      kabar(r.berikut ? `Selesai. Tugas berikutnya dibuat, tenggat ${tgl(r.berikut.t)}.` : teks, false, balik && tombol("Urungkan", "teks", () => { kabar(""); ubah(r.tugas, balik, "Dikembalikan seperti semula."); })); return true;
    }
    catch (e) { console.error(e); if (tampil) ganti(dulu); kabar(kata(e), true); return false; }
    finally { gambar(); }
  }

  // Selesai sekali tekan. Kalau salah tekan, Urungkan mengembalikan status dan hambatannya.
  const beres = t => aktif(t) ? ubah(t, { status: "selesai" }, "Tugas selesai.", { s: "selesai", h: "", f: new Date().toISOString() }, { status: t.s, ...(t.h ? { hambatan: t.h } : {}) })
    : ubah(t, { status: "jalan" }, "Tugas dibuka lagi.", { s: "jalan", f: "" });
  const ULANG = { minggu: "Setiap minggu", bulan: "Setiap bulan" };

  // ---- satu tugas
  const tanda = s => el("span", [el("i"), STATUS[s]], "pk-st t-" + s);
  function tenggat(t) {
    if (t.s === "selesai") return el("span", "Selesai " + (t.f ? tgl(wib(t.f)) : ""), "tg");
    const n = hari(hariIni(), t.t);
    return el("span", [el("b", tgl(t.t)), el("small", n < 0 ? `Lewat ${-n} hari` : n === 0 ? "Hari ini" : n === 1 ? "Besok" : `${n} hari lagi`, n < 0 ? "buruk" : "")], "tg");
  }
  const KEJADIAN = { buat: () => "membuat tugas ini", baru: () => "mengembalikan ke Belum mulai", jalan: () => "mulai mengerjakan", hambat: r => "melaporkan hambatan: " + r.t, selesai: () => "menandai selesai", tenggat: r => "mengubah tenggat ke " + tgl(r.t), pic: r => "mengalihkan ke " + nama(r.t), isi: () => "mengubah isi tugas", catatan: r => r.t };
  function butir(t, pakaiNama) {
    const d = el("details", null, "tt", { open: terbuka.has(t.id) }); d.dataset.id = t.id;
    d.append(el("summary", [el("span", [el("b", t.j), el("small", [[namaKerja(t.k) || "Tugas umum", t.c && `${jumlah(t.c, x => x.d)} dari ${t.c.length} langkah`, ULANG[t.l]].filter(Boolean).join(" · "), t.s === "hambat" ? el("span", "Hambatan: " + t.h, "hb") : ""])], "nm"), pakaiNama ? el("span", [muka(nama(t.p)), nama(t.p)], "pj") : "", tenggat(t), tanda(t.s)], pakaiNama ? "dgn" : ""));
    const isi = () => { if (d.open && !d.children[1]) d.append(rincian(t)); };
    d.addEventListener("toggle", () => { d.open ? terbuka.add(t.id) : terbuka.delete(t.id); isi(); }); isi();
    return el("div", [bolehStatus(t) ? tombol("", "cek", () => beres(t), { "aria-label": (aktif(t) ? "Tandai selesai: " : "Buka lagi: ") + t.j, "aria-pressed": String(!aktif(t)), title: aktif(t) ? "Tandai selesai" : "Buka lagi" }) : el("span", null, "cek"), d], "tt-brs");
  }
  function rincian(t) {
    const w = el("div", null, "tt-isi");
    if (bolehStatus(t)) {
      const form = el("form", [el("label", [el("span", "Apa hambatannya, dan butuh bantuan siapa?"), el("input", null, "", { name: "h", maxLength: 300, value: t.h || "", autocomplete: "off" })]), el("button", "Simpan hambatan", "btn", { type: "submit" })], "tt-form", { hidden: t.s !== "hambat" });
      form.addEventListener("submit", e => { e.preventDefault(); const h = form.elements.h.value.trim(); if (h.length < 3) return form.elements.h.focus(); ubah(t, { status: "hambat", hambatan: h }, "Hambatan tersimpan.", { s: "hambat", h }); });
      w.append(el("div", Object.entries(STATUS).map(([s, n]) => tombol(n, "", () => {
        if (s === "hambat") { form.hidden = false; form.elements.h.focus(); return; }
        if (s === t.s) return;
        s === "selesai" ? beres(t) : ubah(t, { status: s }, "Status tersimpan.", { s, h: "", f: "" });
      }, { "aria-pressed": String(s === t.s) })), "pk-sub", { role: "group", "aria-label": "Status" }), form);
      const langkah = (teks, aksi, c) => ubah(t, { langkah: { teks, aksi } }, aksi === "tambah" ? "Langkah ditambahkan." : aksi === "hapus" ? "Langkah dihapus." : "Langkah tersimpan.", { c }), l = t.c || [];
      const baru = el("form", [el("label", [el("span", l.length ? "Langkah berikutnya" : "Pecah menjadi langkah kecil (boleh kosong)"), el("input", null, "", { name: "l", maxLength: 100, autocomplete: "off", "aria-label": "Langkah untuk " + t.j })]), el("button", "Tambah langkah", "btn g", { type: "submit" })], "tt-form");
      baru.addEventListener("submit", e => { e.preventDefault(); const v = baru.elements.l.value.trim(); if (v && !l.some(x => x.t === v)) langkah(v, "tambah", [...l, { t: v }]); });
      w.append(el("div", [l.length ? el("ul", l.map(x => { const c = el("input", null, "", { type: "checkbox", checked: Boolean(x.d), "aria-label": `${x.t}, langkah ${t.j}` }); c.addEventListener("change", () => langkah(x.t, c.checked ? "beres" : "belum", l.map(y => y === x ? { t: x.t, ...(c.checked ? { d: 1 } : {}) } : y))); return el("li", [el("label", [c, el("span", x.t)]), tombol("×", "buang", () => langkah(x.t, "hapus", l.filter(y => y !== x)), { "aria-label": "Hapus langkah " + x.t })]); })) : "", l.length < 15 ? baru : ""], "tt-langkah"));
    }
    if (utama(t) && aktif(t)) { const a = t.t < hariIni() ? hariIni() : t.t, maju = n => new Date(Date.parse(a) + n * 864e5).toISOString().slice(0, 10);
      w.append(el("div", [el("span", "Geser tenggat"), ...[["+1 hari", 1], ["+3 hari", 3], ["+1 minggu", 7]].map(([n, h]) => tombol(n, "kecil-btn", () => ubah(t, { tenggat: maju(h) }, `Tenggat menjadi ${tgl(maju(h))}.`, { t: maju(h) }, { tenggat: t.t }), { title: "Menjadi " + tgl(maju(h)) }))], "tt-geser")); }
    w.append(el("ol", t.r.map(r => el("li", [el("b", nama(r.o)), " ", r.a === "catatan" ? el("span", r.t, "ct") : KEJADIAN[r.a]?.(r) || "", el("small", tgl(wib(r.w)))])), "tt-riwayat", { "aria-label": "Riwayat dan catatan" }));
    const c = el("form", [el("label", [el("span", "Catatan untuk tim"), el("input", null, "", { name: "c", maxLength: 500, value: konsep.get(t.id) || "", autocomplete: "off" })]), el("button", "Kirim", "btn g", { type: "submit" })], "tt-form");
    c.elements.c.addEventListener("input", e => konsep.set(t.id, e.target.value));
    c.addEventListener("submit", async e => { e.preventDefault(); const v = c.elements.c.value.trim(), b = c.querySelector("button"); if (!v || b.disabled) return; b.disabled = true; konsep.delete(t.id); if (!await ubah(t, { catatan: v }, "Catatan terkirim.")) { konsep.set(t.id, v); gambar(); } });
    w.append(c);
    const aksi = el("div", null, "tt-aksi");
    if (utama(t)) aksi.append(tombol("Ubah tugas", "teks", () => formulir(t)));
    if (data.kelola || t.u === data.saya) aksi.append(Akses.duaKali("Hapus", "Tekan lagi untuk menghapus", async () => { try { await Akses.minta("hapusTugas", { id: t.id }); data.tugas = data.tugas.filter(x => x.id !== t.id); lencana(); kabar("Tugas dihapus."); gambar(); } catch (e) { console.error(e); kabar(kata(e), true); } }));
    if (aksi.children.length) w.append(aksi);
    return w;
  }
  const daftar = (l, pakaiNama, kosong) => l.length ? el("div", l.map(t => butir(t, pakaiNama)), "kartu") : el("p", kosong, "kartu kosong");

  // ---- formulir tambah dan ubah
  const pilih = (isi, kini, sifat) => { const s = el("select", isi, "", sifat); s.value = kini; return s; };
  const opsi = (v, t) => el("option", t, "", { value: v });
  const perKelompok = l => { const m = new Map(); for (const k of l) m.set(k.g, [...(m.get(k.g) || []), k]); return [...m].sort((a, b) => a[0].localeCompare(b[0])); };
  function formulir(t, awal = {}) {
    const d = $("#tugas-form"), a = t ? { judul: t.j, kerja: t.k, pic: t.p, tenggat: t.t, ulang: t.l || "" } : { ulang: "", judul: "", kerja: "", pic: data.saya, tenggat: geser(7), ...awal };
    const judul = el("input", null, "", { name: "judul", maxLength: 140, value: a.judul, autocomplete: "off", required: true }), batas = el("input", null, "", { name: "tenggat", type: "date", value: a.tenggat, min: t && t.t < hariIni() ? t.t : hariIni(), max: "2049-12-31", required: true });
    const pk = pilih([opsi("", "Tugas umum, tidak terikat pekerjaan"), ...perKelompok(hidup()).map(([g, l]) => el("optgroup", l.map(k => opsi(k.kunci, k.n)), "", { label: g }))], a.kerja, { name: "kerja" }), siapa = el("select", null, "", { name: "pic" }), ket = el("p", "", "mut ket");
    if (a.kerja && !pk.value) { pk.append(opsi(a.kerja, namaKerja(a.kerja))); pk.value = a.kerja; }
    const isiOrang = () => { const kini = siapa.value || a.pic, bebas = bolehTunjuk(pk.value), l = data.orang.filter(o => bebas || o.id === data.saya || t && o.id === t.p); siapa.replaceChildren(...l.map(o => opsi(o.id, o.id === data.saya ? o.nama + " (saya)" : o.nama)));
      if (t && !l.some(o => o.id === t.p)) siapa.append(opsi(t.p, nama(t.p))); siapa.value = kini; if (!siapa.value) siapa.value = data.saya;
      const pj = data.pic[pk.value]; ket.textContent = (pk.value ? `PIC pekerjaan: ${pj ? nama(pj) : "belum ditetapkan"}. ` : "") + (bebas ? "" : "Menugaskan orang lain hanya bisa oleh pengelola atau PIC pekerjaannya."); ket.hidden = !ket.textContent; };
    pk.addEventListener("change", isiOrang); isiOrang();
    const ulang = pilih([opsi("", "Tidak berulang"), ...Object.entries(ULANG).map(([k, n]) => opsi(k, n))], a.ulang, { name: "ulang" }), langkah = el("textarea", null, "", { name: "langkah", rows: 3, placeholder: "Satu baris satu langkah" });
    const catatan = el("textarea", null, "", { name: "catatan", maxLength: 500, rows: 2 }), galat = el("p", "", "galat", { role: "alert" }), kirim = el("button", t ? "Simpan" : "Tambahkan", "btn", { type: "submit" });
    const f = el("form", [el("div", [el("h2", t ? "Ubah tugas" : "Tambah tugas"), tombol("×", "tutup", () => d.close(), { "aria-label": "Tutup" })], "dialog-kop"), el("label", ["Apa yang harus selesai", judul]), el("label", ["Bagian dari pekerjaan", pk]), el("div", [el("label", ["Penanggung jawab", siapa]), el("label", ["Tenggat", batas])], "isian"), ket, el("label", ["Berulang", ulang]), t ? "" : el("details", [el("summary", "Langkah dan catatan (boleh kosong)"), el("label", ["Langkah kerja", langkah]), el("label", ["Catatan", catatan])], "lanjut"), galat, kirim], "form", { noValidate: true });
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (kirim.disabled) return;
      const v = { judul: judul.value.trim(), kerja: pk.value, pic: siapa.value, tenggat: batas.value, ulang: ulang.value };
      if (v.judul.length < 3) { galat.textContent = "Tulis dulu apa yang harus selesai."; return judul.focus(); }
      if (!v.tenggat) { galat.textContent = "Pilih tenggatnya."; return batas.focus(); }
      kirim.disabled = true; kirim.textContent = "Menyimpan…"; galat.textContent = "";
      try { const r = (await Akses.minta(t ? "ubahTugas" : "tambahTugas", t ? { id: t.id, ...v } : { ...v, catatan: catatan.value.trim(), langkah: langkah.value.split("\n").map(x => x.replace(BULIR, "").trim()).filter(Boolean).slice(0, 15) })).tugas; ganti(r); if (!t) { cepat?.kosongkan(); } d.close(); kabar(t ? "Perubahan tersimpan." : r.p === data.saya ? "Tugas ditambahkan." : `Tugas ditambahkan untuk ${nama(r.p)}.`); if (!$("#tugas-isi").closest("section").hidden) gambar(); }
      catch (x) { console.error(x); galat.textContent = kata(x); } finally { kirim.disabled = false; kirim.textContent = t ? "Simpan" : "Tambahkan"; }
    });
    d.replaceChildren(f); d.showModal(); judul.focus();
  }

  // ---- tulis cepat: orang dan tenggat dibaca dari kalimatnya, lalu tampil di pilihan di bawahnya supaya bisa diperiksa
  const BULIR = /^\s*(?:[-*•–]|\d{1,2}[.)]|\[[ x]?\])\s+/i, HARI = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
  const TANGGAL = new RegExp("(?:^|[\\s,;(]+)(?:(?:tenggat|sebelum|paling lambat|sampai|pada|tanggal|tgl|deadline)\\s*:?\\s*)*(hari ini|besok|lusa|minggu depan|akhir bulan|hari minggu|\\d{1,3} (?:hari|minggu) lagi|(?:hari )?(?:senin|selasa|rabu|kamis|jum'?at|sabtu)(?: depan)?|\\d{1,2} (?:jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)[a-z]*(?: 20\\d\\d)?|\\d{1,2}/\\d{1,2}(?:/20\\d\\d)?)[\\s).,!]*$", "i");
  function tanggalDari(s) {
    s = s.toLowerCase().replace("'", ""); const kini = hariIni(), hr = new Date(kini).getUTCDay(); let m;
    if (s === "hari ini") return kini; if (s === "besok") return geser(1); if (s === "lusa") return geser(2); if (s === "minggu depan") return geser(7);
    if (s === "akhir bulan") return new Date(Date.UTC(+kini.slice(0, 4), +kini.slice(5, 7), 0)).toISOString().slice(0, 10);
    if (m = s.match(/^(\d+) (hari|minggu) lagi$/)) return geser(m[1] * (m[2] === "hari" ? 1 : 7));
    const i = HARI.findIndex(h => s.replace(/^hari /, "").startsWith(h));
    if (i >= 0) return / depan$/.test(s) ? geser((8 - (hr || 7)) + (i || 7) - 1) : geser((i - hr + 7) % 7 || 7);
    m = s.match(/^(\d+)[ /](\d+|[a-z]+)[a-z]*(?:[ /](\d{4}))?$/); const b = /\d/.test(m[2]) ? +m[2] : BLN.findIndex(x => m[2].startsWith(x.toLowerCase())) + 1, buat = y => `${y}-${String(b).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    let t = buat(m[3] || kini.slice(0, 4)); if (!m[3] && t < kini) t = buat(+kini.slice(0, 4) + 1);
    const d = new Date(t); return !isNaN(d) && d.toISOString().slice(0, 10) === t && t >= kini ? t : "";
  }
  const cariOrang = q => { q = q.toLowerCase().trim(); if (q === "saya") return data.saya; if (q.length < 2) return ""; const pas = data.orang.filter(o => o.nama.toLowerCase() === q), l = pas.length ? pas : data.orang.filter(o => o.nama.toLowerCase().split(/\s+/).some((_, i, k) => k.slice(i).join(" ").startsWith(q))); return l.length === 1 ? l[0].id : ""; };
  function baca(teks) {
    let j = teks.replace(BULIR, "").replace(/\s+/g, " ").trim(), pic = "", t = "", asing = "", m;
    const orang = () => {
      const at = j.match(/(^|\s)@([^@]*)/); if (at) { const k = at[2].split(" "); for (let n = Math.min(5, k.length); n; n--) { const p = cariOrang(k.slice(0, n).join(" ").replace(/[,.;:)]+$/, "")); if (p) { pic = p; j = (j.slice(0, at.index) + " " + k.slice(n).join(" ")).trim(); return; } } asing = k[0]; return; }
      if (m = j.match(/^([^:]{2,60}):\s+(.+)$/)) { const p = cariOrang(m[1].replace(/^(pic|oleh)\s+/i, "")); if (p) { pic = p; j = m[2]; return; } }
      if ((m = j.match(/^(.+?)[\s,;(]+(?:pic|oleh)\s*:?\s*([^()]{2,60})\)?$/i)) || (m = j.match(/^(.+?)\s*\(([^()]{2,60})\)$/))) { const p = cariOrang(m[2]); if (p) { pic = p; j = m[1]; } }
    };
    const kapan = () => { if (!t && (m = j.match(TANGGAL)) && m.index >= 3) { t = tanggalDari(m[1]); if (t) j = j.slice(0, m.index); } };
    kapan(); orang(); kapan();
    j = j.replace(/[\s,;(]+$/, "").slice(0, 140);
    return { judul: j.charAt(0).toUpperCase() + j.slice(1), pic, tenggat: t, asing };
  }
  const opsiKerja = () => [opsi("", "Tugas umum"), ...perKelompok(hidup()).map(([g, l]) => el("optgroup", l.map(k => opsi(k.kunci, k.n)), "", { label: g }))];
  let cepat = null;
  function buatCepat() {
    const i = el("input", null, "", { type: "text", maxLength: 300, autocomplete: "off", placeholder: "Tulis tugas baru, misalnya: Kirim undangan rapat Senin", "aria-label": "Tulis tugas baru" }), kirim = el("button", "Tambah", "btn", { type: "submit" }), kata2 = el("p", null, "ck-ket mut", { role: "status" });
    const siapa = pilih(data.orang.map(o => opsi(o.id, o.id === data.saya ? "Saya" : o.nama)), data.saya, { "aria-label": "Untuk siapa" }), batas = el("input", null, "", { type: "date", value: geser(7), min: hariIni(), max: "2049-12-31", "aria-label": "Tenggat tugas baru" }), pk = pilih(opsiKerja(), "", { "aria-label": "Bagian dari pekerjaan" });
    // Pilihan yang diubah tangan tidak ditimpa lagi oleh bacaan kalimat.
    let tangan = {}, b = { judul: "" };
    const tolak = () => siapa.value !== data.saya && !bolehTunjuk(pk.value);
    const atur = () => { b = baca(i.value); if (!tangan.s) { const pj = data.pic[pk.value]; siapa.value = b.pic || (pk.value && pj && bolehTunjuk(pk.value) && data.orang.some(o => o.id === pj) ? pj : data.saya); } if (!tangan.t) batas.value = b.tenggat || geser(7);
      const n = batas.value ? hari(hariIni(), batas.value) : null; f.classList.toggle("galat-ket", Boolean(i.value && (tolak() || b.asing)));
      kata2.textContent = !i.value.trim() ? "Sebut orangnya dengan @nama dan tenggatnya di akhir kalimat, atau pilih di atas." : tolak() ? "Menugaskan orang lain hanya bisa oleh pengelola atau PIC pekerjaannya." : b.asing ? `Nama "${b.asing}" belum dikenali. Pilih orangnya di atas.` : `"${b.judul}" untuk ${siapa.value === data.saya ? "Anda" : nama(siapa.value)}` + (n == null ? "" : `, tenggat ${tgl(batas.value)} (${n === 0 ? "hari ini" : n === 1 ? "besok" : n + " hari lagi"})`); };
    const kosongkan = () => { i.value = ""; tangan = {}; pk.value = ""; atur(); };
    i.addEventListener("input", atur); pk.addEventListener("change", atur); siapa.addEventListener("change", () => { tangan.s = true; atur(); }); batas.addEventListener("change", () => { tangan.t = true; atur(); });
    i.addEventListener("paste", e => { const x = e.clipboardData?.getData("text") || ""; if (x.split(/\r?\n/).filter(y => y.trim()).length > 1) { e.preventDefault(); banyak(x, pk.value); } });
    const f = el("form", [el("div", [i, kirim], "ck-atas"), el("div", [siapa, batas, pk], "ck-pilih"), kata2, el("div", [tombol("Isian lengkap", "teks", () => { atur(); formulir(null, { judul: b.judul, kerja: pk.value, pic: siapa.value, tenggat: batas.value || geser(7) }); }), tombol("Tempel dari notulen", "teks", () => banyak("", pk.value))], "ck-lain")], "kartu ck", { noValidate: true });
    f.addEventListener("focusin", () => f.classList.add("buka"));
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (kirim.disabled) return; atur();
      if (b.judul.length < 3) { kata2.textContent = "Tulis dulu apa yang harus selesai."; return i.focus(); } if (tolak()) return siapa.focus(); if (b.asing && !tangan.s) return siapa.focus(); if (!batas.value) return batas.focus();
      kirim.disabled = true; kabar("Menyimpan…");
      try { const r = (await Akses.minta("tambahTugas", { judul: b.judul.replace(b.asing ? /(^|\s)@/ : /$^/, "$1"), kerja: pk.value, pic: siapa.value, tenggat: batas.value })).tugas; ganti(r); kosongkan(); kabar(`Ditambahkan untuk ${r.p === data.saya ? "Anda" : nama(r.p)}, tenggat ${tgl(r.t)}.`); gambar(); i.focus(); }
      catch (x) { console.error(x); kabar(kata(x), true); } finally { kirim.disabled = false; }
    });
    f.kosongkan = kosongkan; atur(); return f;
  }

  // ---- banyak tugas sekaligus dari notulen: setiap baris dibaca, lalu diperiksa orangnya sebelum disimpan
  function banyak(teks, kerjaAwal = "") {
    const d = $("#tugas-form"), galat = el("p", "", "galat", { role: "alert" }), kop = j => el("div", [el("h2", j), tombol("×", "tutup", () => d.close(), { "aria-label": "Tutup" })], "dialog-kop"), pk = pilih(opsiKerja(), kerjaAwal, { name: "kerja" });
    const tulis = el("textarea", null, "", { name: "notulen", rows: 9, value: teks, placeholder: "Budi: kirim undangan rapat, 5 Jan\nCek gambar potongan @ani besok\nSusun jadwal survei" });
    const periksa = () => {
      const semua = tulis.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(baca).filter(x => x.judul.length >= 3), l = semua.slice(0, 30); if (!l.length) { galat.textContent = "Belum ada baris yang bisa dijadikan tugas."; return tulis.focus(); }
      const bebas = () => bolehTunjuk(pk.value), ket = el("p", "", "mut ket"), kirim = el("button", "", "btn", { type: "submit" }), baris = el("div", null, "nt");
      const orang = (s, v) => { s.replaceChildren(...data.orang.filter(o => bebas() || o.id === data.saya).map(o => opsi(o.id, o.id === data.saya ? "Saya" : o.nama))); s.value = v; if (!s.value) s.value = data.saya; };
      for (const x of l) { const s = el("select", null, "", { name: "siapa", "aria-label": "Untuk siapa: " + x.judul }), r = el("div", [el("input", null, "", { name: "judul", value: x.judul, maxLength: 140, "aria-label": "Tugas" }), s, el("input", null, "", { name: "batas", type: "date", value: x.tenggat || geser(7), min: hariIni(), max: "2049-12-31", "aria-label": "Tenggat: " + x.judul }), tombol("×", "buang", () => { r.remove(); hitung(); }, { "aria-label": "Jangan masukkan " + x.judul })], ""); r.dibaca = x.pic; orang(s, x.pic || data.saya); baris.append(r); }
      const hitung = () => { const n = baris.children.length; kirim.textContent = `Tambahkan ${n} tugas`; kirim.disabled = !n; ket.textContent = (semua.length > 30 ? "Paling banyak 30 tugas sekali tambah; baris sesudahnya belum ikut. " : "") + "Periksa orang dan tenggatnya. Yang tidak tertulis diisi Anda dan 7 hari lagi." + (bebas() ? "" : " Menugaskan orang lain hanya bisa oleh pengelola atau PIC pekerjaannya."); }; hitung();
      pk.onchange = () => { for (const r of baris.children) orang(r.children[1], r.children[1].value !== data.saya ? r.children[1].value : r.dibaca || data.saya); hitung(); };
      const f = el("form", [kop("Periksa sebelum ditambahkan"), ket, el("label", ["Bagian dari pekerjaan", pk]), baris, galat, el("div", [kirim, tombol("Kembali", "teks", langkah1)], "nt-aksi")], "form", { noValidate: true }); galat.textContent = "";
      f.addEventListener("submit", async e => { e.preventDefault(); if (kirim.disabled) return; const isi = [...baris.children].map(r => ({ judul: r.children[0].value.trim(), kerja: pk.value, pic: r.children[1].value, tenggat: r.children[2].value })), salah = isi.findIndex(x => x.judul.length < 3 || !x.tenggat); if (salah >= 0) { galat.textContent = "Ada baris yang judul atau tenggatnya kosong."; return baris.children[salah].children[isi[salah].tenggat ? 0 : 2].focus(); }
        kirim.disabled = true; kirim.textContent = "Menyimpan…"; try { (await Akses.minta("tambahBanyak", { daftar: isi })).tugas.forEach(ganti); cepat?.kosongkan(); d.close(); kabar(`${isi.length} tugas ditambahkan.`); gambar(); } catch (x) { console.error(x); hitung(); galat.textContent = kata(x); } });
      d.replaceChildren(f);
    };
    function langkah1() { const f = el("form", [kop("Tempel dari notulen"), el("p", "Satu baris menjadi satu tugas. Nama orang dan tenggat di tiap baris dibaca otomatis.", "mut ket"), el("label", ["Daftar tindak lanjut", tulis]), galat, el("button", "Periksa", "btn", { type: "submit" })], "form", { noValidate: true }); f.addEventListener("submit", e => { e.preventDefault(); periksa(); }); d.replaceChildren(f); }
    langkah1(); if (!d.open) d.showModal(); if (teks) periksa(); else tulis.focus();
  }

  // ---- mengirim teks: WhatsApp membuka pilihan orang atau grupnya sendiri, portal tidak menyimpan nomor
  const wa = (teks, label, kelas, sifat) => el("a", label, kelas, { href: "https://wa.me/?text=" + encodeURIComponent(teks), target: "_blank", rel: "noopener noreferrer", ...sifat });
  const perluTindak = t => lewat(t) || t.s === "hambat";
  const barisTeks = t => `- ${t.j} (${lewat(t) ? `lewat ${hari(t.t, hariIni())} hari` : "tenggat " + tgl(t.t)}${t.s === "hambat" ? ", terhambat: " + t.h : ""})`;
  const ingatkan = (o, l) => `Halo ${o.nama.split(" ")[0]}, mohon kabar untuk ${l.length > 1 ? "tugas-tugas" : "tugas"} ini:\n${l.map(barisTeks).join("\n")}\n\nPerbarui statusnya di ${location.origin + location.pathname}?d=tugas`;
  function rapat() {
    const d = $("#tugas-form"), a = data.tugas.filter(aktif).sort(urut), dgn = t => `${barisTeks(t)}, ${nama(t.p)}`, per = [["Selesai 7 hari terakhir", data.tugas.filter(t => t.f && hari(wib(t.f), hariIni()) <= 7).sort(urut).map(t => `- ${t.j}, ${nama(t.p)}`)], ["Lewat tenggat", a.filter(lewat).map(dgn)], ["Terhambat, perlu bantuan", a.filter(t => t.s === "hambat" && !lewat(t)).map(dgn)], ["Tenggat 7 hari ke depan", a.filter(t => !perluTindak(t) && t.t <= geser(7)).map(dgn)],
      ["Perkembangan pekerjaan 7 hari terakhir", Object.entries(data.kerja || {}).filter(([, v]) => hari(wib(v.w), hariIni()) <= 7).map(([k, v]) => `- ${namaKerja(k)}: ${ketKerja(v)}${v.h ? ". Kendala: " + v.h : ""}`)]];
    const teks = `*Tugas tim per ${tgl(hariIni())}*\n\n` + per.map(([j, l]) => `*${j} (${l.length})*\n${l.join("\n") || "- Tidak ada"}`).join("\n\n"), pendek = encodeURIComponent(teks).length < 6000;
    const b = tombol("Salin teks", "btn", async () => { try { await navigator.clipboard.writeText(teks); b.textContent = "Tersalin"; } catch (e) { console.error(e); b.textContent = "Browser menolak menyalin"; } });
    d.replaceChildren(el("div", [el("div", [el("h2", "Bahan rapat"), tombol("×", "tutup", () => d.close(), { "aria-label": "Tutup" })], "dialog-kop"), el("div", per.map(([j, l]) => el("section", [el("h3", `${j} (${l.length})`), l.length ? el("ul", l.map(x => el("li", x.slice(2)))) : el("p", "Tidak ada", "mut")])), "rp-isi", { tabIndex: 0, role: "group", "aria-label": "Isi bahan rapat" }), el("div", [b, pendek ? wa(teks, "Kirim lewat WhatsApp", "btn g") : ""], "nt-aksi")], "form")); d.showModal();
  }

  // ---- formulir perkembangan pekerjaan
  function perbarui(kunci) {
    if (!bolehPerbarui(kunci)) return;
    const d = $("#tugas-form"), lama = data.kerja?.[kunci] || {}, galat = el("p", "", "galat", { role: "alert" }), kirim = el("button", "Simpan", "btn", { type: "submit" });
    const st = pilih(Object.entries(SK).map(([k, x]) => opsi(k, x[0])), lama.s || "jalan", { name: "status" }), t = el("input", null, "", { name: "tanggal", type: "date", value: lama.t || "", min: "2020-01-01", max: "2049-12-31" }), namaT = el("span"), n = el("input", null, "", { name: "progres", type: "number", min: 0, max: 100, step: 1, inputMode: "numeric", value: lama.n ?? "" });
    const h = el("textarea", null, "", { name: "kendala", maxLength: 300, rows: 2, value: lama.h || "" }), lh = el("label", ["Apa kendalanya, dan butuh bantuan siapa", h]), c = el("textarea", null, "", { name: "catatan", maxLength: 300, rows: 2 });
    const atur = () => { namaT.textContent = SK[st.value][2] + " (boleh kosong)"; lh.hidden = st.value !== "hambat"; if (st.value === "selesai") n.value = 100; }; st.addEventListener("change", atur); namaT.textContent = ""; atur();
    const riwayat = [...(lama.r || [])].reverse().slice(0, 8);
    const f = el("form", [el("div", [el("h2", "Perbarui perkembangan"), tombol("×", "tutup", () => d.close(), { "aria-label": "Tutup" })], "dialog-kop"), el("p", namaKerja(kunci), "mut ket"), el("div", [el("label", ["Status", st]), el("label", ["Progres, persen (boleh kosong)", n])], "isian"), el("label", [namaT, t]), lh, el("label", ["Catatan (boleh kosong)", c]), galat, kirim,
      riwayat.length ? el("ol", riwayat.map(r => el("li", [el("b", nama(r.o)), " " + ketKerja(r) + (r.h ? `. Kendala: ${r.h}` : "") + (r.c ? `. ${r.c}` : ""), el("small", tgl(wib(r.w)))])), "tt-riwayat", { "aria-label": "Riwayat perkembangan" }) : ""], "form", { noValidate: true });
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (kirim.disabled) return;
      if (n.value !== "" && !(Number.isInteger(+n.value) && +n.value >= 0 && +n.value <= 100) || n.validity.badInput) { galat.textContent = "Progres diisi angka bulat 0 sampai 100."; return n.focus(); }
      if (st.value === "hambat" && h.value.trim().length < 3) { galat.textContent = "Jelaskan dulu kendalanya."; return h.focus(); }
      kirim.disabled = true; kirim.textContent = "Menyimpan…"; galat.textContent = "";
      try { const v = (await Akses.minta("aturKerja", { kerja: kunci, status: st.value, tanggal: t.value, progres: n.value, kendala: h.value.trim(), catatan: c.value.trim() })).kerja; (data.kerja ||= {})[kunci] = v; d.close(); window.Pekerjaan?.terima?.(kunci, { s: v.s, t: v.t, n: v.n, h: v.h, w: v.w, oleh: nama(v.o) }); kabar("Perkembangan tersimpan."); if (!$("#tugas-isi").closest("section").hidden) gambar(); }
      catch (x) { console.error(x); galat.textContent = kata(x); } finally { kirim.disabled = false; kirim.textContent = "Simpan"; }
    });
    d.replaceChildren(f); d.showModal(); st.focus();
  }

  // ---- Tugas saya
  function saya() {
    const l = data.tugas.filter(t => t.p === data.saya).sort(urut), a = l.filter(aktif), batas = geser(7), dekat = tempo(a).slice(0, 5), urutan = [["Lewat tenggat", a.filter(lewat)], ["7 hari ke depan", a.filter(t => !lewat(t) && t.t <= batas)], ["Setelah itu", a.filter(t => t.t > batas)]].filter(x => x[1].length), selesai = l.filter(t => !aktif(t));
    const picSaya = hidup().filter(k => data.pic[k.kunci] === data.saya);
    const isi = urutan.length ? urutan.map(([j, x]) => el("div", [el("h3", `${j} (${x.length})`), daftar(x)], "tt-grup")) : [el("p", "Tugas untuk Anda akan muncul di sini. Tulis di kotak di atas untuk menambah tugas sendiri.", "kartu kosong")];
    return [
      kartu(el("h2", a.length ? `${a.length} tugas perlu Anda selesaikan` : "Tidak ada tugas yang menunggu Anda"), cepat ||= buatCepat(), el("div", [el("div", isi, "tt-kiri"), a.length ? el("aside", [el("h3", "Ringkasan"), el("div", [Pola.pita(bagian(a)), ...(dekat.length ? [el("h3", "Tenggat terdekat"), Pola.trayek(dekat)] : [])], "kartu tt-ring")]) : ""], a.length ? "tt-dua" : "")),
      picSaya.length ? kartu(el("h2", `Anda PIC ${picSaya.length} pekerjaan`), el("p", "Tekan Perbarui setiap ada perkembangan. Isinya langsung tampil di menu Monitoring.", "mut"), el("div", picSaya.map(barisPic), "kartu")) : "",
      selesai.length ? lipat(`Sudah selesai (${selesai.length})`, () => daftar(selesai.slice(0, 50))) : ""];
  }
  const lipat = (judul, isi) => { const d = el("details", el("summary", judul), "pk-cara"); d.addEventListener("toggle", () => { if (d.open && !d.children[1]) d.append(isi()); }); return d; };

  // ---- Seluruh tim
  const isian = (judul, kini, ubah) => { const i = el("input", null, "", { type: "search", placeholder: judul, "aria-label": judul, value: kini, autocomplete: "off" }); i.addEventListener("input", () => ubah(i.value)); return el("label", [el("span", "Cari"), i], "pk-cari"); };
  const saringan = (judul, isi, kini, ubah) => { const s = pilih(isi.map(([v, t]) => opsi(v, t)), kini, { "aria-label": judul }); s.addEventListener("change", () => ubah(s.value)); return el("label", [el("span", judul), s]); };
  const SARING = { aktif: ["Belum selesai", aktif], lewat: ["Lewat tenggat", lewat], hambat: ["Terhambat", t => t.s === "hambat"], minggu: ["7 hari ke depan", t => aktif(t) && !lewat(t) && t.t <= geser(7)], usai: ["Selesai 30 hari", t => Boolean(t.f) && hari(wib(t.f), hariIni()) <= 30], selesai: ["Sudah selesai", t => !aktif(t)], "": ["Semua", () => true] };
  function tim() {
    const a = data.tugas.filter(aktif), lw = jumlah(a, lewat), hb = jumlah(a, t => t.s === "hambat"), wadah = el("div"), hitung = el("p", null, "mut", { role: "status" }), atur = el("div", null, "pk-atur");
    const orang = [...data.orang].map(o => ({ ...o, l: a.filter(t => t.p === o.id), k: jumlah(Object.entries(data.pic), ([k, x]) => x === o.id && !diarsipkan(k)) })).sort((x, y) => y.l.length - x.l.length || x.nama.localeCompare(y.nama));
    const isi = () => { const q = saring.q.trim().toLowerCase(), l = data.tugas.filter(t => (!saring.p || t.p === saring.p) && SARING[saring.s][1](t) && (!q || (t.j + " " + namaKerja(t.k) + " " + nama(t.p)).toLowerCase().includes(q))).sort(urut); hitung.textContent = `${l.length} dari ${data.tugas.length} tugas`; const awal = semuaTugas || l.length <= 15 ? l : l.slice(0, 12); wadah.replaceChildren(daftar(awal, true, data.tugas.length ? "Tidak ada tugas yang cocok." : "Belum ada tugas. Mulai dengan Tambah tugas."), awal.length < l.length ? tombol(`Tampilkan semua (${l.length})`, "teks", () => { semuaTugas = true; isi(); }) : "");
      for (const b of document.querySelectorAll(".tt-beban button")) b.setAttribute("aria-pressed", String(b.dataset.p === saring.p)); for (const b of angka.children) b.setAttribute("aria-pressed", String(b.dataset.s === saring.s)); };
    const angka = el("div", null, "tt-angka"), pakai = (k, v) => { saring[k] = v; isi(); };
    const sOrang = saringan("Penanggung jawab", [["", "Semua orang"], ...data.orang.map(o => [o.id, o.nama])], saring.p, v => pakai("p", v)), sStatus = saringan("Status", Object.entries(SARING).map(([k, v]) => [k, v[0]]), saring.s, v => pakai("s", v)); atur.append(isian("Tugas, pekerjaan, atau nama", saring.q, v => pakai("q", v)), sOrang, sStatus);
    for (const [s, ket, kelas] of [["lewat", "Perlu dikejar", "t-lewat"], ["hambat", "Menunggu bantuan", "t-hambat"], ["minggu", "Tenggatnya dekat", "t-jalan"], ["usai", "Sudah beres", "t-selesai"]]) { const n = jumlah(data.tugas, SARING[s][1]), b = tombol([el("span", [el("i"), SARING[s][0]], "pk-st " + kelas), el("strong", String(n)), el("small", ket)], "", () => { saring.s = saring.s === s ? "aktif" : s; sStatus.querySelector("select").value = saring.s; isi(); }); b.dataset.s = s; angka.append(b); }
    const ringkas = [lw && `${lw} lewat tenggat`, hb && `${hb} terhambat`].filter(Boolean).join(" dan ");
    // Perbandingan per orang hanya untuk pengelola. Anggota tetap bisa mencari tugas siapa pun di daftar.
    const kepadatan = o => { const n = o.l.map(t => hari(hariIni(), t.t)); return KOLOM.map(([, f]) => o.l.filter((_, i) => f(n[i]))); };
    const beban = data.kelola ? el("div", [el("div", ["Orang", ...KOLOM.map(x => x[0]), "Jumlah"].map(x => el("span", x)), "tt-bk", { "aria-hidden": "true" }), ...orang.map(o => {
      const kol = kepadatan(o), b = tombol([el("span", [muka(o.nama), el("span", [el("b", o.nama), el("small", o.k ? `PIC ${o.k} pekerjaan` : "Belum menjadi PIC")])], "org"), ...kol.map((l, i) => el("span", kotak(l), i ? "" : "lwt")), el("strong", String(o.l.length))], "", () => { saring.p = saring.p === o.id ? "" : o.id; sOrang.querySelector("select").value = saring.p; isi(); }, { "aria-label": `${o.nama}: ${o.l.length} belum selesai, ` + KOLOM.map(([n], i) => `${kol[i].length} ${n.toLowerCase()}`).join(", ") }); b.dataset.p = o.id; return b; })], "kartu tt-beban") : "";
    // Pengelola menindak per orang: semua yang lewat atau terhambat, dengan satu tombol pengingat.
    const desak = data.kelola ? orang.map(o => [o, o.l.filter(perluTindak).sort(urut)]).filter(x => x[1].length).sort((x, y) => y[1].length - x[1].length) : [], tampil = semuaTindak ? desak : desak.slice(0, 3);
    const tindak = desak.length ? kartu(el("h2", "Perlu ditindak"), el("div", tampil.map(([o, l]) => el("section", [el("div", [muka(o.nama), el("h3", o.nama)], "td-kop"), el("ul", [...l.slice(0, 4).map(t => el("li", [el("i", null, "k-" + (t.s === "hambat" ? "hambat" : "lewat")), el("span", [el("b", t.j), el("small", [lewat(t) ? el("span", `Lewat ${hari(t.t, hariIni())} hari`, "buruk") : `Tenggat ${tgl(t.t)}`, t.s === "hambat" ? `. ${t.h}` : ""])])])), l.length > 4 ? el("li", `dan ${l.length - 4} lagi`, "mut") : ""]), o.id === data.saya ? "" : wa(ingatkan(o, l), "Ingatkan lewat WhatsApp", "teks", { "aria-label": `Ingatkan ${o.nama} lewat WhatsApp` })], "kartu td")), "tt-tindak"), desak.length > tampil.length ? tombol(`Tampilkan semua orang (${desak.length})`, "teks", () => { semuaTindak = true; gambar(); }) : "") : "";
    queueMicrotask(isi); isi();
    return [
      kartu(el("div", [el("h2", a.length ? `${a.length} tugas belum selesai` + (ringkas ? `, ${ringkas}` : "") : "Belum ada tugas yang berjalan"), data.tugas.length ? tombol("Bahan rapat", "btn g", rapat) : ""], "pk-baris"), cepat ||= buatCepat(), angka),
      tindak,
      beban ? kartu(el("div", [el("h2", "Beban tim menurut tenggat"), kunciWarna("baru", "jalan", "hambat")], "pk-baris"), beban) : "",
      kartu(el("h2", "Semua tugas"), atur, hitung, wadah)];
  }

  // ---- PIC pekerjaan
  const meter = (n, dari, sebut = `${n} dari ${dari} punya PIC`) => { const m = el("span", el("i"), "tt-meter", { role: "img", "aria-label": sebut }); m.firstChild.style.width = n / dari * 100 + "%"; return m; };
  const opsiPic = () => [opsi("", "Belum ada PIC"), ...data.orang.map(o => opsi(o.id, o.nama))];
  async function pasangPic(kunci, p) {
    const dulu = data.pic; data.pic = { ...dulu }; for (const k of kunci) p ? data.pic[k] = p : delete data.pic[k];
    gambar(); kabar("Menyimpan…");
    try { data.pic = (await Akses.minta("aturPic", { kerja: kunci, pic: p })).pic; kabar(p ? `${nama(p)} menjadi PIC ${kunci.length > 1 ? kunci.length + " pekerjaan" : namaKerja(kunci[0])}.` : "PIC dilepas."); }
    catch (e) { console.error(e); data.pic = dulu; kabar(kata(e), true); } gambar();
  }
  function barisPic(k) {
    const p = data.pic[k.kunci] || "", v = data.kerja?.[k.kunci], n = jumlah(data.tugas, t => t.k === k.kunci && aktif(t)); let kanan;
    if (data.kelola) { kanan = pilih(opsiPic(), p, { "aria-label": "PIC " + k.n }); if (p && !kanan.value) { kanan.append(opsi(p, nama(p))); kanan.value = p; } kanan.addEventListener("change", () => pasangPic([k.kunci], kanan.value)); } else kanan = el("span", p ? nama(p) : "Belum ada PIC", p ? "" : "mut");
    return el("div", [el("span", [el("b", k.n), el("small", [v ? ketKerja(v) : k.st, n ? `, ${n} tugas belum selesai` : ""]), v?.h ? el("small", "Kendala: " + v.h, "hb") : "", v ? el("small", `Diperbarui ${tgl(wib(v.w))} oleh ${nama(v.o)}`) : "", v?.n != null ? meter(v.n, 100, `Progres ${v.n}%`) : "", kotak(data.tugas.filter(t => t.k === k.kunci))]), kanan, el("span", [bolehPerbarui(k.kunci) ? tombol("Perbarui", "teks", () => perbarui(k.kunci), { "aria-label": "Perbarui perkembangan " + k.n }) : "", tombol("Tambah tugas", "teks", () => formulir(null, { kerja: k.kunci, pic: bolehTunjuk(k.kunci) && p && data.orang.some(o => o.id === p) ? p : data.saya }), { "aria-label": "Tambah tugas untuk " + k.n })], "tt-tb")], "tt-pic");
  }
  function pic() {
    const kerja = hidup(), ada = jumlah(kerja, k => data.pic[k.kunci]), wadah = el("div", null, "pk-daftar"), atur = el("div", null, "pk-atur");
    if (!kerja.length) return [el("p", "Daftar pekerjaan belum bisa dimuat. Muat ulang halaman ini.", "kartu kosong")];
    const isi = () => { const q = sPic.q.trim().toLowerCase(), l = kerja.filter(k => (!sPic.g || k.g === sPic.g) && (!sPic.s || (sPic.s === "lama" ? data.pic[k.kunci] && data.kerja?.[k.kunci]?.s !== "selesai" && !(data.kerja?.[k.kunci] && hari(wib(data.kerja[k.kunci].w), hariIni()) <= 14) : sPic.s === "tanpa" ? !data.pic[k.kunci] : data.pic[k.kunci] === sPic.s)) && (!q || (k.n + " " + k.g).toLowerCase().includes(q))), saringAktif = Boolean(q || sPic.g || sPic.s);
      wadah.replaceChildren(...perKelompok(l).map(([g, x]) => { const kosong = x.filter(k => !data.pic[k.kunci]), d = el("details", el("summary", [el("h3", g), el("span", `${x.length} pekerjaan` + (kosong.length ? `, ${kosong.length} belum ada PIC` : "")), meter(x.length - kosong.length, x.length)]), "kartu pk-kel", { open: saringAktif || terbuka.has("g:" + g) });
        const buka = () => { if (!d.open || d.children[1]) return; const b = el("div", x.map(barisPic));
          if (data.kelola && kosong.length > 1) { const s = pilih([opsi("", "Pilih orang"), ...data.orang.map(o => opsi(o.id, o.nama))], "", { "aria-label": `PIC untuk ${kosong.length} pekerjaan yang kosong di ${g}` }); s.addEventListener("change", () => { if (s.value) pasangPic(kosong.map(k => k.kunci), s.value); }); b.prepend(el("label", [el("span", `Isi ${kosong.length} yang masih kosong sekaligus`), s], "tt-semua")); } d.append(b); };
        d.addEventListener("toggle", () => { if (!saringAktif) d.open ? terbuka.add("g:" + g) : terbuka.delete("g:" + g); buka(); }); buka(); return d; }));
      if (!l.length) wadah.append(el("p", "Tidak ada pekerjaan yang cocok.", "kartu kosong")); };
    const pakai = (k, v) => { sPic[k] = v; isi(); };
    atur.append(isian("Nama pekerjaan", sPic.q, v => pakai("q", v)), saringan("Kelompok", [["", "Semua kelompok"], ...perKelompok(kerja).map(([g]) => [g, g])], sPic.g, v => pakai("g", v)), saringan("PIC", [["", "Semua"], ["tanpa", "Belum ada PIC"], ["lama", "Belum diperbarui 14 hari"], ...data.orang.map(o => [o.id, o.nama])], sPic.s, v => pakai("s", v))); isi();
    return [kartu(el("h2", `${ada} dari ${kerja.length} pekerjaan punya PIC`), meter(ada, kerja.length), el("p", data.kelola ? "PIC bertanggung jawab atas satu pekerjaan dan boleh membagi tugasnya ke anggota tim lain." : "PIC pekerjaan ditetapkan pengelola portal.", "mut"), atur, kunciWarna("baru", "jalan", "hambat", "selesai"), wadah)];
  }

  function gambar() {
    const TAB = { saya: ["Tugas saya", saya], tim: ["Tugas tim", tim], pic: ["PIC pekerjaan", pic] }; if (!TAB[tab]) tab = data.kelola ? "tim" : "saya";
    // Yang sedang diketik atau dipilih tidak boleh hilang fokusnya saat daftar digambar ulang.
    const f = document.activeElement, kunci = f?.closest?.("#tugas-isi") && f.getAttribute("aria-label");
    const nav = el("div", Object.entries(TAB).map(([k, [n]]) => tombol(n, "", () => { if (tab === k) return; tab = k; gambar(); $("#tugas-alat [aria-pressed=true]").focus(); }, { "aria-pressed": String(k === tab) })), "pk-pilih", { role: "group", "aria-label": "Bagian" });
    $("#tugas-alat").replaceChildren(nav, tombol("Tambah tugas", "btn putih" + (tab === "pic" ? "" : " tk"), () => formulir()));
    $("#tugas-isi").replaceChildren(el("div", TAB[tab][1](), "in pk-in"));
    if (kunci) [...$("#tugas-isi").querySelectorAll("[aria-label]")].find(x => x.getAttribute("aria-label") === kunci)?.focus({ preventScroll: true });
  }

  window.Tugas = {
    siapkan(lapor) { kabarBadge = lapor; ambil().catch(() => {}); },
    adaData: () => Boolean(data),
    // Data dari kunjungan sebelumnya di tab ini langsung tampil; diperbarui di belakang bila sudah lebih dari satu menit.
    async buka() {
      if (!data) await ambil();
      else { const k = await Pekerjaan.daftar().catch(() => kerja); if (JSON.stringify(k) !== JSON.stringify(kerja)) { kerja = k; cepat = null; } }
      gambar();
      if (Date.now() - waktu > 6e4) { const lama = JSON.stringify([data.tugas, data.pic, data.orang, data.kerja]); ambil().then(d => { if (JSON.stringify([d.tugas, d.pic, d.orang, d.kerja]) !== lama && !$("#tugas-isi").closest("section").hidden && !$("#tugas-isi").contains(document.activeElement)) gambar(); }).catch(e => { console.error(e); kabar("Data terbaru belum bisa diambil. Yang tampil adalah data sebelumnya.", true); }); }
    },
    bolehPerbarui, perbarui,
    // Untuk kartu di Beranda. Pengelola mendapat angka seluruh tim; tenggatnya selalu tenggat orang itu sendiri.
    async sorotan() { if (!data) await ambil(); const milik = data.tugas.filter(t => aktif(t) && t.p === data.saya), l = data.kelola ? data.tugas.filter(aktif) : milik; return { angka: l.length, teks: data.kelola ? "tugas tim belum selesai" : "tugas perlu Anda selesaikan", bagian: bagian(l), tempo: tempo(milik) }; },
    // Dipanggil halaman Pekerjaan sesudah daftar atau PIC berubah di sana. Gagal di sini tidak menggagalkan perubahannya.
    segarkan: () => data ? ambil().catch(() => {}) : null,
    // Untuk rincian di halaman Pekerjaan. Kosong bila orangnya tidak punya izin Tugas.
    ringkas(k) { if (!data) return []; const n = jumlah(data.tugas, t => t.k === k && aktif(t)); return [["PIC", data.pic[k] ? nama(data.pic[k]) : "Belum ditetapkan"], ["Tugas", n ? `${n} belum selesai` : "Belum ada"]]; }
  };
})();
