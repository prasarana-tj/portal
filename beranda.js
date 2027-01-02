// Kartu Beranda yang menampilkan isinya: satu angka utama dan satu grafik per kartu.
// Hanya memakai data yang memang sudah diambil sejak login, sesuai izin orangnya. Bila datanya gagal, kartu kembali menjadi tautan biasa.
window.Beranda = (() => {
  const { el, des, angka, pita, kolom, batang, trayek } = Pola, BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const kerja = () => window.Pekerjaan.sorotan(), tugas = () => window.Tugas.sorotan();

  // Tiap isi mengembalikan [angka utama, grafik, keterangan kecil].
  const ISI = {
    halte: [["halte", "", async () => { const { atas, sampai } = await Halte.cuplikan(PORTAL_CONFIG), h = atas[0];
      return [angka(h.akun, `akun meminta Halte ${h.nama} diperbaiki, terbanyak`), batang(atas.map(x => ({ nama: x.nama, n: x.akun, teks: x.akun + " akun" }))), sampai && "Data sampai " + sampai]; }]],
    pekerjaan: [
      ["pekerjaan", "&bagian=proyek", async () => { const { bagian } = await kerja(), n = s => bagian.find(b => b.kunci === s).n, c = n("cek");
        return [c ? angka(c, `dari ${bagian.reduce((a, b) => a + b.n, 0)} pekerjaan perlu dipastikan karena tanggalnya sudah lewat`) : angka(n("jalan"), "pekerjaan sedang berjalan, tidak ada tanggal yang terlewat"), pita(bagian)]; }],
      ["kpi", "&bagian=kpi", async () => { const { kpi } = await kerja();
        return [angka(des(kpi.nilai / kpi.bobot * 100, 0) + "%", `bobot KPI ${BULAN[kpi.bulan]} ${kpi.tahun} tercapai, yaitu ${des(kpi.nilai)} dari ${des(kpi.bobot)}`), kolom(kpi.isi, { atas: 100, sorot: kpi.bulan, teks: x => des(x, 0) }), "Persen dari bobot tiap bulan"]; }, "Capaian KPI"]],
    tugas: [["tugas", "", async () => { const t = await tugas(); return [angka(t.angka, t.teks), pita(t.bagian)]; }]]
  };
  const punya = izin => Boolean(ISI[izin] && (izin !== "tugas" || window.Tugas?.sorotan));

  const kartu = (b, ikon, buka) => ISI[b.izin].map(([gbr, tambah, isi, judul]) => {
    const u = b.Tautan + tambah, k = el("a", el("div", [ikon(gbr), el("h2", judul || b.Title), el("span", "›", "panah", { "aria-hidden": "true" })], "vis-k"), "kartu vis", { href: u });
    const a = el("p", "\u00a0", "po-angka"), g = el("div", [1, 2, 3, 4].map(() => el("i", null, "tunggu")), "vis-g" + (gbr === "kpi" ? " tinggi" : "")); k.append(a, g); k.addEventListener("click", buka(u));
    isi().then(([x, y, ket]) => { a.replaceWith(x); g.replaceChildren(y, ...(ket ? [el("p", ket, "ket")] : [])); }).catch(e => { console.warn(e); a.remove(); g.replaceChildren(el("p", judul ? "Datanya belum bisa dimuat." : b.Keterangan, "ket")); });
    return k;
  });

  // Tenggat terdekat dari pekerjaan dan tugas, digambar sebagai trayek. Tidak tampil bila memang tidak ada.
  async function tempo(w, izin) {
    if (!izin.pekerjaan && !(izin.tugas && punya("tugas"))) return;
    // Tempatnya disiapkan dulu supaya kartu di bawahnya tidak bergeser saat datanya datang.
    const s = el("section", [el("h2", "Jatuh tempo dalam 45 hari"), el("div", null, "tempo-g")], "kartu tempo"); w.querySelector(".vis-grup").after(s);
    const isi = (await Promise.all([izin.pekerjaan && kerja(), izin.tugas && punya("tugas") && tugas()].map(p => Promise.resolve(p).catch(() => null)))).flatMap(x => x?.tempo || []).sort((a, b) => a.hari - b.hari);
    if (!isi.length) return s.remove();
    const lebih = isi.length - 5;
    if (lebih > 0) s.firstChild.append(`, 5 terdekat dari ${isi.length}`); s.lastChild.replaceChildren(trayek(isi.slice(0, 5)));
  }
  return { punya, kartu, tempo };
})();
