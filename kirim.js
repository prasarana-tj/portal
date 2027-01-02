// Halaman konsultan dan penerima transmital. Dibuka dengan link rahasia dan kode ke email; semua aturan diperiksa lagi di script Google.
(() => {
  const { el, tombol, ikon, tanda, tgl, jam, tenggat, besar, kata } = Kiriman, $ = s => document.querySelector(s), kunci = location.hash.slice(1), INGAT = "transmital-" + kunci.slice(0, 8);
  for (const w of ["#D62126", "#2F489C", "#FDCB1C", "#512C62", "#D46425", "#1BAC47", "#914900", "#DD3393", "#45A49E", "#9B1F21", "#312F92", "#7ABF7C", "#7A357B", "#F58929"]) { const i = document.createElement("i"); i.style.background = w; $("#strip").append(i); }
  let tamu = null, data = null, daftar = [], tahap = "", tujuan = "periksa", permintaan = "", catatan = "", sibuk = false, urut = 0;
  try { tamu = localStorage.getItem(INGAT); } catch {}
  let jamKabar = 0; const kabar = t => { const k = $("#kabar"); k.textContent = t; k.classList.add("ada"); clearTimeout(jamKabar); jamKabar = setTimeout(() => k.classList.remove("ada"), 6000); };
  const minta = async (aksi, isi = {}) => { try { return await Kiriman.kirim({ ...isi, aksi, kunci, tamu }); } catch (e) { if (e.message === "SESI") { lupa(); masuk(kata(e)); } throw e; } };
  const lupa = () => { tamu = null; try { localStorage.removeItem(INGAT); } catch {} $("#keluar").hidden = true; };
  const layar = (judul, lead, isi) => $("#isi").replaceChildren(el("div", el("div", [el("h1", judul), lead ? el("p", lead, "lead") : null], "in"), "hero"), el("div", isi, "in badan tr-in"));

  /* ---------- masuk ---------- */
  function masuk(pesan) {
    const f = el("form", [el("label", ["Email kerja Anda", el("input", null, "", { type: "email", name: "email", autocomplete: "email", required: "" })]), el("p", pesan || null, "galat", { role: "alert" }), el("button", "Kirim kode ke email", "btn", { type: "submit" })], "form", { novalidate: "" });
    layar("Masuk ke Transmital", "Tidak perlu membuat akun. Kami kirim kode 6 angka ke email Anda.", el("div", f, "kartu tr-masuk"));
    f.addEventListener("submit", async e => {
      e.preventDefault(); const t = f.querySelector(".btn"), g = f.querySelector(".galat"), email = f.email.value.trim(); if (!email) return f.email.focus(); t.disabled = true; g.textContent = "";
      try { await Kiriman.kirim({ aksi: "kode", kunci, email }); kode(email); } catch (x) { g.textContent = x.message === "TIDAK_ADA" ? "Link ini tidak berlaku lagi. Minta link baru ke PIC Transjakarta." : kata(x); t.disabled = false; }
    });
    f.email.focus();
  }
  function kode(email) {
    const f = el("form", [el("p", ["Kode sudah dikirim ke ", el("b", email), " bila email itu terdaftar di proyek ini. Periksa juga folder spam."]), el("label", ["Kode 6 angka", el("input", null, "kode", { name: "kode", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "7" })]), el("p", null, "galat", { role: "alert" }), el("div", [el("button", "Masuk", "btn", { type: "submit" }), tombol("Ganti email atau minta kode baru", "teks", () => masuk())], "tombol")], "form", { novalidate: "" });
    layar("Masukkan kode", "", el("div", f, "kartu tr-masuk"));
    f.addEventListener("submit", async e => { e.preventDefault(); const t = f.querySelector(".btn"), g = f.querySelector(".galat"); t.disabled = true; g.textContent = ""; try { const r = await Kiriman.kirim({ aksi: "masuk", kunci, email, kode: f.kode.value }); tamu = r.tamu; try { localStorage.setItem(INGAT, tamu); } catch {} buka(r); } catch (x) { g.textContent = kata(x); t.disabled = false; f.kode.select(); } });
    f.kode.addEventListener("input", () => { if (/^\d{6}$/.test(f.kode.value)) f.requestSubmit(); }); f.kode.focus();
  }
  function buka(r) { data = r; if (r.jenis === "kirim") data.standar = Periksa.untuk(r.standar, r.proyek); $("#keluar").hidden = false; if (r.jenis === "terima") return terima(); const p = r.proyek; tahap = p.tahap; layar(p.nama, `${p.kode} · ${p.perusahaan}`, [el("div", null, "", { id: "tunggu" }), el("div", null, "", { id: "kirim" }), el("div", null, "", { id: "riwayat" })]); gambarTunggu(); gambarKirim(); gambarRiwayat(); }

  /* ---------- menerima transmital dari Transjakarta ---------- */
  function terima() {
    const k = data.kirim, unduh = isi => minta("unduh", isi);
    layar(k.no, `${data.proyek.kode} ${data.proyek.nama}`, [el("div", [el("dl", [["Dari", k.oleh.n || k.oleh.e], ["Dikirim", jam(k.waktu)], ["Untuk", k.tujuan]].map(x => el("div", [el("dt", x[0]), el("dd", x[1])])), "tr-fakta"), k.catatan ? el("p", k.catatan, "tr-kutip") : null], "kartu tr-isi"),
      el("div", [el("div", [el("h2", `${k.berkas.length} berkas`), Kiriman.semua(k.berkas, unduh, kabar)], "judul"), el("div", Kiriman.daftarBerkas(k.berkas, unduh, kabar), "kartu tr-isi")]),
      k.lembar.length ? el("div", [el("h2", "Lembar gambar"), el("div", el("ul", k.lembar.map(l => el("li", [el("b", l.nomor), el("span", l.j), el("span", "R" + l.r), l.s && l.s !== "I" ? tanda(l.s) : el("span")])), "tr-lembar"), "kartu")], "tr-seksi") : null]);
  }

  /* ---------- yang ditunggu: permintaan dan lembar yang perlu diperbaiki ---------- */
  function gambarTunggu() {
    const p = data.proyek, buka = p.minta.filter(m => !m.kirim).sort((a, b) => a.jatuh < b.jatuh ? -1 : 1), baiki = Object.entries(p.dok).map(([n, d]) => ({ n, d, v: d.v[d.v.length - 1] })).filter(x => !x.d.batal && x.v.s === "C");
    const isi = [...buka.map(m => el("li", [el("div", [el("b", m.judul), el("p", [`Tahap ${namaTahap(m.tahap)}, paling lambat ${tgl(m.jatuh)}`, m.catatan ? ". " + m.catatan : ""])]), tenggat(m.jatuh), tombol("Kirim untuk ini", "btn g", () => { permintaan = m.id; tahap = m.tahap; gambarKirim(); $("#kirim").scrollIntoView({ behavior: "smooth" }); })])),
      baiki.length ? el("li", el("details", [el("summary", [el("b", `${baiki.length} lembar perlu diperbaiki`), el("span", "Lihat catatannya, lalu kirim revisi berikutnya")]), el("ul", baiki.map(x => el("li", [el("b", `${x.n} → R${x.v.r + 1}`), el("span", x.d.j), el("p", x.v.c)])), "tr-baiki")]), "penuh") : null];
    $("#tunggu").replaceChildren(...(isi.filter(Boolean).length ? [el("h2", "Yang ditunggu dari Anda"), el("ul", isi, "kartu tr-antre")] : [])); $("#tunggu").className = isi.filter(Boolean).length ? "tr-seksi" : ""; $("#tunggu").hidden = !isi.filter(Boolean).length;
  }
  const namaTahap = t => (data.standar.tahap.find(x => x[0] === t) || [0, t])[1];

  /* ---------- mengirim ---------- */
  function tambah(berkas) {
    for (const f of berkas) { if (/^(\.|~\$|thumbs\.db)/i.test(f.name)) continue; const p = Periksa.baca(data.standar, f.name); daftar.push({ ...p, id: ++urut, f, ukuran: f.size, judul: p.jenis === "lembar" || p.jenis === "dok" ? Periksa.judul(data.standar, data.proyek.dok, p.nomor) : "" }); }
    // Pasangan DWG dan PDF lembar yang sama memakai judul yang sama.
    const t = daftar.find(p => p.tahap && data.standar.tahap.some(x => x[0] === p.tahap)); if (t && !permintaan && daftar.filter(p => p.f).length === berkas.length) tahap = t.tahap;
    gambarKirim();
  }
  function tempel(teks) {
    let n = 0; for (const b of teks.split(/\r?\n/)) { const s = b.split(/[\t;]/).map(x => x.trim()), i = s.findIndex(x => Periksa.nomorSah(data.standar, x.toUpperCase())); if (i < 0) continue; const nomor = s[i].toUpperCase(), judul = s[i + 1] || Periksa.judul(data.standar, data.proyek.dok, nomor), ada = daftar.filter(p => p.jenis === "lembar" && p.nomor === nomor); n++; if (ada.length) { for (const p of ada) p.judul = judul; continue; }
      const d = data.proyek.dok[nomor], set = daftar.find(p => p.jenis === "set" && p.nomor === Periksa.disiplin(nomor)); daftar.push({ id: ++urut, nama: nomor, a: "", tanpa: true, jenis: "lembar", nomor, judul, kode: "", tahap: "", ukuran: 0, rev: set && set.rev !== null ? set.rev : d ? d.v[d.v.length - 1].r + 1 : 0 }); }
    gambarKirim(); kabar(n ? `${n} lembar dikenali.` : "Belum ada nomor lembar yang dikenali. Salin kolom nomor dan judul dari Excel.");
  }
  const temuan = () => Periksa.berkas(data.standar, data.proyek, tahap, daftar);
  function gambarKirim() {
    const p = data.proyek, K = $("#kirim"), pilih = el("input", null, "", { type: "file", multiple: "", hidden: "" }); pilih.addEventListener("change", () => { tambah([...pilih.files]); });
    if (p.arsip) return K.replaceChildren(el("p", "Proyek ini sudah ditutup. Riwayat kirimannya tetap bisa dibuka.", "pesan"));
    const jatuh = el("div", [ikon("unggah"), el("b", daftar.length ? "Tambah berkas lagi" : "Geser berkas gambar ke sini"), el("span", daftar.length ? null : "DWG, PDF, SketchUp, Excel, dan Word. Nomor lembar dan revisinya dibaca dari nama berkas."), tombol("Pilih berkas", "btn" + (daftar.length ? " g" : ""), () => pilih.click()), pilih], "tr-jatuh" + (daftar.length ? " kecil" : ""));
    jatuh.addEventListener("dragover", e => { e.preventDefault(); jatuh.classList.add("atas"); }); jatuh.addEventListener("dragleave", () => jatuh.classList.remove("atas")); jatuh.addEventListener("drop", e => { e.preventDefault(); jatuh.classList.remove("atas"); tambah([...e.dataTransfer.files]); });
    if (!daftar.length) { K.className = "tr-seksi"; return K.replaceChildren(el("h2", "Kirim gambar"), jatuh); }
    const pTahap = el("select", data.standar.tahap.map(t => Object.assign(el("option", t[1], "", { value: t[0] }), { selected: t[0] === tahap })), "", { "aria-label": "Tahap" }); pTahap.addEventListener("change", () => { tahap = pTahap.value; gambarKirim(); });
    const pTujuan = el("select", [["periksa", "Untuk diperiksa"], ["info", "Untuk diketahui saja"]].map(t => Object.assign(el("option", t[1], "", { value: t[0] }), { selected: t[0] === tujuan }))); pTujuan.addEventListener("change", () => { tujuan = pTujuan.value; });
    const buka = p.minta.filter(m => !m.kirim), pMinta = el("select", [["", "Tidak ada"], ...buka.map(m => [m.id, m.judul])].map(t => Object.assign(el("option", t[1], "", { value: t[0] }), { selected: t[0] === permintaan }))); pMinta.addEventListener("change", () => { permintaan = pMinta.value; });
    const cat = Object.assign(el("textarea", null, "", { rows: 3, maxlength: 1000, placeholder: "Misalnya perubahan utama di kiriman ini" }), { value: catatan }); cat.addEventListener("input", () => { catatan = cat.value; });
    const tabel = el("ul", null, "tr-pilihan"), sisi = el("div", null, "tr-sisi"), kaki = el("div", null, "tr-kaki");
    K.className = "tr-seksi"; K.replaceChildren(el("h2", "Kirim gambar"), el("div", [
      el("div", [jatuh, el("div", [el("label", ["Tahap", pTahap]), el("label", ["Tujuan", pTujuan]), buka.length ? el("label", ["Menjawab permintaan", pMinta]) : null], "tr-tiga form"), tabel,
        el("details", [el("summary", "PDF gabungan? Tempel daftar gambarnya dari Excel"), tempelan()], "tr-tempel"), el("div", el("label", ["Catatan untuk pemeriksa", cat]), "form")], "tr-utama"), sisi], "kartu tr-kirim"), kaki);
    segarkan();
    function tempelan() { const t = el("textarea", null, "", { rows: 4, spellcheck: "false", placeholder: "AR-H01-0301   Denah lantai 1" }); return el("div", [el("p", "Salin kolom nomor dan judul, lalu tempel di sini. Judul berkas yang sudah dipilih ikut terisi.", "mut"), t, tombol("Pakai daftar ini", "btn g", () => tempel(t.value))], "form"); }
    // Hanya bagian yang berubah digambar ulang, supaya kursor di isian tidak hilang saat mengetik.
    function segarkan() {
      const T = temuan(), salah = T.filter(t => t.some(x => x[0] === "salah")).length, urutan = daftar.map((b, i) => [b, T[i]]).sort((a, b) => nilai(b[1]) - nilai(a[1]) || (a[0].nomor + a[0].a < b[0].nomor + b[0].a ? -1 : 1));
      tabel.replaceChildren(...urutan.map(([b, t]) => baris(b, t))); ringkas(T, salah);
    }
    function nilai(t) { return t.some(x => x[0] === "salah") ? 2 : t.length ? 1 : 0; }
    function ringkas(T, salah) {
      const ada = [...new Map([...Object.entries(p.dok).filter(([, d]) => !d.batal).map(([n, d]) => [n, { nomor: n, j: d.j }]), ...daftar.filter(b => b.jenis === "lembar" || b.jenis === "dok").map(b => [b.nomor, { nomor: b.nomor, j: b.judul }])]).values()], l = Periksa.lengkap(data.standar, tahap, ada), k = Periksa.kurang(l);
      sisi.replaceChildren(el("h3", "Kelengkapan " + namaTahap(tahap)), l.length ? Kiriman.kelengkapan(l) : el("p", "Shop drawing diperiksa per lembar, jadi tidak ada daftar kelengkapannya.", "mut"), l.length && k.length ? el("p", "Yang belum ada boleh menyusul. Kiriman ini dicatat sebagai kiriman sebagian.", "mut kecil2") : null);
      const n = daftar.filter(b => !b.tanpa), awas = T.filter(t => t.length && !t.some(x => x[0] === "salah")).length, ok = tombol(salah ? `Perbaiki ${salah} berkas dulu` : `Kirim ${n.length} berkas`, "btn", () => kirimkan(ok), "unggah"); ok.disabled = salah > 0 || !n.length || sibuk;
      kaki.replaceChildren(el("div", [el("b", `${n.length} berkas, ${besar(n.reduce((a, b) => a + b.ukuran, 0))}`), el("span", salah ? `${salah} perlu diperbaiki` : awas ? `Siap dikirim, ${awas} perlu diperhatikan` : "Semua siap dikirim")]), tombol("Kosongkan", "teks", () => { daftar = []; gambarKirim(); }), ok);
    }
    function baris(b, t) {
      const n = nilai(t), set = { lembar: "Lembar gambar", set: "PDF gabungan", dok: "Dokumen", lain: "Lampiran" }, buang = tombol("", "tr-buang", () => { daftar = daftar.filter(x => x !== b); daftar.length ? segarkan() : gambarKirim(); }, "hapus"); buang.setAttribute("aria-label", "Batalkan " + b.nama);
      const isi = (nama, nilai, lebar, ubah, sifat = {}) => { const i = Object.assign(el("input", null, lebar, { "aria-label": nama, placeholder: nama, autocomplete: "off", spellcheck: "false", ...sifat }), { value: nilai }); i.addEventListener("change", () => { ubah(i.value.trim()); segarkan(); }); return i; };
      const jenis = el("select", [["", "Pilih jenis"], ...Object.entries(set)].map(x => Object.assign(el("option", x[1], "", { value: x[0] }), { selected: x[0] === b.jenis })), "", { "aria-label": "Jenis berkas" });
      jenis.addEventListener("change", () => { b.jenis = jenis.value; if (b.jenis === "dok" && !data.standar.dokumen[b.nomor]) b.nomor = Object.keys(data.standar.dokumen)[0]; if (b.jenis === "set" && !data.standar.disiplin[b.nomor]) b.nomor = "AR"; if (b.rev === null && b.jenis !== "lain") b.rev = 0; b.judul ||= Periksa.judul(data.standar, p.dok, b.nomor); segarkan(); });
      const pilihan = (o, nama) => { const s = el("select", Object.entries(o).map(x => Object.assign(el("option", x[1], "", { value: x[0] }), { selected: x[0] === b.nomor })), "", { "aria-label": nama }); s.addEventListener("change", () => { b.nomor = s.value; if (b.jenis === "dok") b.judul = data.standar.dokumen[b.nomor]; segarkan(); }); return s; };
      const samakan = k => v => { for (const x of daftar) if (x === b || x.jenis === "lembar" && b.jenis === "lembar" && x.nomor === b.nomor && b.nomor) x[k] = v; };
      const baku = b.jenis && b.rev !== null || b.jenis === "lain" ? Periksa.namaBaku(b, p.kode, tahap, Kiriman.kini()) : "";
      return el("li", [el("span", [b.tanpa ? "PDF" : b.a.toUpperCase() || "?"], "tr-jenis j-" + b.a), el("div", [
        el("div", [b.jenis === "lembar" ? isi("Nomor lembar", b.nomor, "no", v => { b.nomor = v.toUpperCase(); b.judul ||= Periksa.judul(data.standar, p.dok, b.nomor); }) : b.jenis === "set" ? pilihan(data.standar.disiplin, "Disiplin") : b.jenis === "dok" ? pilihan(data.standar.dokumen, "Dokumen") : null,
          b.jenis && b.jenis !== "lain" ? isi("Revisi", b.rev === null ? "" : "R" + b.rev, "rev", v => { const r = /(\d{1,2})/.exec(v); samakan("rev")(r ? Number(r[1]) : null); }) : null, b.jenis === "lembar" ? isi("Judul lembar", b.judul, "jdl", samakan("judul")) : null, !b.jenis || b.jenis === "lain" ? jenis : null], "tr-isian"),
        el("p", b.tanpa ? "Ada di dalam PDF gabungan" : baku && baku !== b.nama ? [b.nama, " disimpan sebagai ", el("b", baku)] : b.nama, "tr-nama"),
        t.length ? el("ul", t.map(x => el("li", [ikon("awas"), x[1]], x[0])), "tr-temuan") : null], "tr-baris"), buang], ["", "awas", "salah"][n]);
    }
  }
  async function kirimkan(t) {
    if (sibuk) return; sibuk = true; const total = daftar.reduce((a, b) => a + b.ukuran, 0), kirimDaftar = daftar.slice(), maju = el("div", [el("b", "Menyiapkan…"), Pola.gaya(el("div", el("i"), "tr-maju"), { "--p": 0 }), el("span", "Jangan tutup halaman ini.")], "tr-proses", { role: "status" }), K = document.querySelector(".tr-kaki"); K.replaceChildren(maju); document.querySelector(".tr-kirim").inert = true;
    try {
      const isi = kirimDaftar.map(b => ({ nama: b.nama, jenis: b.jenis, nomor: b.nomor, rev: b.rev, judul: b.judul, ukuran: b.ukuran, tanpa: b.tanpa }));
      const r = await minta("mulai", { tahap, tujuan, catatan, minta: permintaan, berkas: isi });
      await Kiriman.unggah(r.alamat, i => kirimDaftar[i].f, x => minta("bagian", { ...x, draf: r.draf }), (n, s) => { maju.children[0].textContent = `Mengunggah ${s} dari ${r.alamat.length} berkas`; maju.children[1].style.setProperty("--p", total ? n / total : 1); });
      maju.children[0].textContent = "Mencatat kiriman…"; const h = await minta("selesai", { draf: r.draf }); data.proyek = h.proyek; daftar = []; catatan = ""; permintaan = ""; sibuk = false; gambarTunggu(); gambarRiwayat(); struk(h.no);
    } catch (e) { sibuk = false; if (!tamu) return; gambarKirim(); kabar(kata(e)); }
  }
  function struk(no) {
    const k = data.proyek.kirim.find(x => x.no === no);
    $("#kirim").replaceChildren(el("div", [el("span", ikon("cek"), "tr-bulat"), el("h2", "Kiriman diterima"), el("p", no, "tr-no"), el("p", [`${k.lembar.length} lembar, ${k.berkas.length} berkas, ${jam(k.waktu)}. `, k.batas ? `Hasil pemeriksaan paling lambat ${tgl(k.batas)}.` : "", " Tanda terima juga dikirim ke email Anda."]), el("div", [tombol("Salin nomor", "btn g", () => navigator.clipboard.writeText(no).then(() => kabar("Nomor disalin."), () => {}), "salin"), tombol("Kirim lagi", "teks", gambarKirim)], "tombol")], "kartu tr-struk")); $("#kirim").scrollIntoView({ block: "center" });
  }

  /* ---------- riwayat ---------- */
  function gambarRiwayat() {
    const l = data.proyek.kirim.slice().reverse(); $("#riwayat").className = "tr-seksi"; $("#riwayat").replaceChildren(...(l.length ? [el("h2", "Kiriman Anda"), el("ul", l.map(k => {
      const d = el("details", [el("summary", [el("span", [el("b", k.no), el("span", `${namaTahap(k.tahap)}, ${k.lembar.length} lembar, ${tgl(k.waktu)}`)]), keadaan(k)])]);
      d.addEventListener("toggle", () => { if (d.open && d.children.length < 2) d.append(el("div", [k.hasil && k.hasil.catatan ? el("p", k.hasil.catatan, "tr-kutip") : null, k.catatan ? el("p", ["Catatan Anda: ", k.catatan], "mut") : null, k.kurang.length && !k.hasil ? el("p", ["Belum ada di tahap ini: ", k.kurang.join(", ")], "mut") : null,
        k.lembar.length ? el("ul", k.lembar.map(x => el("li", [el("b", x.nomor), el("span", (data.proyek.dok[x.nomor] || {}).j || ""), el("span", "R" + x.r), k.hasil ? tanda(x.s) : el("span"), x.c ? el("p", x.c) : null])), "tr-lembar") : null, el("details", [el("summary", `${k.berkas.length} berkas`), Kiriman.daftarBerkas(k.berkas, isi => minta("unduh", isi), kabar)])], "tr-dalam")); }); return el("li", d);
    }), "kartu tr-riwayat")] : []));
  }
  const keadaan = k => k.hasil ? el("span", ["A", "B", "C"].filter(s => k.hasil[s]).map(s => el("span", [el("i", s, "po-" + Kiriman.STATUS[s][0]), String(k.hasil[s])], "tr-tanda huruf", { title: Kiriman.STATUS[s][1] })), "tr-jml") : k.batas ? el("span", ["Sedang diperiksa, hasil paling lambat ", tgl(k.batas)], "mut") : el("span", "Diterima", "mut");

  $("#keluar").addEventListener("click", () => { Kiriman.kirim({ aksi: "keluar", kunci, tamu }).catch(() => {}); lupa(); masuk(); });
  addEventListener("beforeunload", e => { if (sibuk || daftar.length) e.preventDefault(); });
  addEventListener("dragover", e => e.preventDefault()); addEventListener("drop", e => e.preventDefault());
  if (!/^[a-z0-9]{24}$/.test(kunci)) layar("Link belum lengkap", "", el("p", "Buka halaman ini dari link lengkap yang dikirim PIC Transjakarta.", "pesan"));
  else if (!tamu) masuk();
  else { layar("Transmital", "Sedang dimuat…", []); minta("buka").then(buka, e => { if (e.message !== "SESI") layar("Transmital", "", el("p", kata(e), "pesan")); }); }
})();
