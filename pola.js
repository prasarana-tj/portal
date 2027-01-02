// Pola grafik bersama untuk Beranda, Pekerjaan, dan Tugas. Semuanya elemen HTML biasa: ringan, terbaca pembaca layar, ikut mode gelap.
// Warna hanya untuk status, dan nama status selalu tertulis di sebelahnya: cek oranye, jalan biru, beres hijau, mulai bergaris biru, rencana abu-abu.
window.Pola = (() => {
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) e.setAttribute(k, sifat[k]); return e; };
  const gaya = (e, o) => { for (const k in o) e.style.setProperty(k, o[k]); return e; };
  const des = (n, d = 1) => n.toLocaleString("id-ID", { maximumFractionDigits: d });

  // Satu angka utama dan kalimat yang menjelaskannya.
  const angka = (n, teks) => el("p", [el("strong", String(n)), el("span", teks)], "po-angka");

  // Pita status: bagian = [{ s, nama, n }]. Panjang tiap ruas sebanding dengan jumlahnya; yang nol tidak digambar.
  const pita = bagian => { const ada = bagian.filter(b => b.n); return el("div", [
    el("div", ada.map(b => gaya(el("i", null, "po-" + b.s, { title: `${b.nama}: ${b.n}` }), { "flex-grow": b.n })), "po-ruas", { "aria-hidden": "true" }),
    el("ul", ada.map(b => el("li", [el("i", null, "po-" + b.s), b.nama, el("b", String(b.n))])), "po-kunci")], "po-pita"); };

  // Kolom per bulan: satu seri, bulan yang dibicarakan berwarna penuh. isi = [{ n, label, judul }], n null = belum ada.
  const kolom = (isi, { atas, sorot, teks = des } = {}) => { const maks = atas || Math.max(...isi.map(x => x.n || 0), 1); return el("ol", isi.map((x, i) => el("li", [
    el("span", x.n == null ? "" : teks(x.n)), gaya(el("i", null, x.n == null ? "nihil" : i === sorot ? "sorot" : ""), { "--t": Math.min(1, (x.n || 0) / maks) }), el("small", x.label)], i === sorot ? "kini" : "", { title: `${x.judul || x.label}: ${x.n == null ? "belum ada" : teks(x.n)}` })), "po-kolom"); };

  // Batang mendatar untuk membandingkan: isi = [{ nama, n, teks }], terbesar di atas.
  const batang = isi => { const maks = Math.max(...isi.map(x => x.n), 1); return el("ol", isi.map(x => el("li", [el("span", x.nama, "", { title: x.nama }), gaya(el("i"), { "--p": x.n / maks * 100 + "%" }), el("b", x.teks)])), "po-batang"); };

  // Realisasi terhadap target: batang terisi, garis tegak = target.
  const ukur = (r, t, satuan = "%") => { const maks = Math.max(100, r, t); return el("span", [gaya(el("i"), { width: r / maks * 100 + "%" }), gaya(el("b"), { left: t / maks * 100 + "%" })], "po-ukur", { role: "img", "aria-label": `Realisasi ${des(r)}${satuan}, target ${des(t)}${satuan}` }); };

  // Trayek tenggat: tiap halte satu tenggat, berurutan menurut tanggal, jarak antarhalte sama. isi = [{ nama, ket, hari, s }].
  const trayek = isi => el("ol", isi.map(x => el("li", [el("i", null, "po-" + x.s), el("b", x.hari < 0 ? `Lewat ${-x.hari} hari` : x.hari === 0 ? "Hari ini" : x.hari === 1 ? "Besok" : `${x.hari} hari lagi`), el("span", x.nama), el("small", x.ket)])), "po-trayek");

  return { el, gaya, des, angka, pita, kolom, batang, ukur, trayek };
})();
