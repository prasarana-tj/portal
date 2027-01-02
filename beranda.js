// Beranda: yang perlu ditindak, peta halte, jatuh tempo, ringkasan per dashboard, lalu semua menu.
// Hanya memakai data yang memang sudah diambil sejak login dan sesuai izin orangnya. Bagian yang datanya gagal dimuat tidak ditampilkan.
window.Beranda = (() => {
  const { el, des, angka, pita, kolom, trayek } = Pola, BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const svg = (tag, sifat) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in sifat) e.setAttribute(k, sifat[k]); return e; };
  const alamat = d => location.origin + location.pathname + "?d=" + d, kosong = () => null;
  let K = null, lapis = "";

  const link = (isi, u, kelas) => { const a = el("a", isi, kelas, { href: u }); a.addEventListener("click", K.buka(u)); return a; };
  const kerja = () => window.Pekerjaan.sorotan(), tugas = () => window.Tugas.sorotan();

  // ---- yang perlu ditindak
  function tindak(w) {
    const { izin, ajuan } = K.status, janji = [
      izin.pekerjaan && kerja().then(d => [d.bagian.find(b => b.kunci === "cek").n, "Pekerjaan perlu dipastikan", "Tanggalnya lewat atau terhambat", "pekerjaan&bagian=proyek"]),
      izin.tugas && tugas().then(d => [d.bagian.filter(b => b.s === "cek").reduce((a, b) => a + b.n, 0), "Tugas perlu perhatian", "Lewat tenggat atau terhambat", "tugas"]),
      izin.absensi && window.Absensi?.sorotan?.().then(d => [d.perlu, "Absen belum lengkap", d.teks, "absensi"]),
      K.status.kelola && [ajuan || 0, "Permintaan akses portal", "Menunggu persetujuan Anda", "akses"]
    ].filter(Boolean);
    if (!janji.length) return;
    const g = el("div", janji.map(() => el("div", null, "kartu tindak tunggu-kotak")), "tindak-grup"); w.append(g);
    const giliran = K;
    Promise.all(janji.map(j => Promise.resolve(j).catch(e => { console.warn(e); return null; }))).then(l => {
      if (giliran !== K) return;
      const ada = l.filter(x => x && x[0]);
      g.replaceChildren(...(ada.length ? ada.map(([n, judul, ket, d]) => link([el("strong", des(n)), el("span", [el("b", judul), el("small", ket)]), el("span", "›", "panah", { "aria-hidden": "true" })], alamat(d), "kartu tindak"))
        : [el("p", [el("i", null, "po-beres"), l.some(x => x) ? "Tidak ada yang perlu ditindak saat ini." : "Ringkasan belum bisa dimuat. Buka menunya langsung di bawah."], "kartu beres")]));
    });
  }

  // ---- peta halte
  const rapi = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const WARNA = { cek: "cek", jalan: "jalan", mulai: "mulai", pelihara: "beres", beres: "beres", rencana: "rencana" }, URUT = Object.keys(WARNA);
  async function dataPeta() {
    const { izin } = K.status, [halte, suara, proyek] = await Promise.all([DataHalte.peta(), izin.halte ? Halte.peta(PORTAL_CONFIG).catch(kosong) : null, izin.pekerjaan ? DataHalte.pekerjaan().catch(kosong) : null]);
    for (const h of halte) {
      h.akun = suara ? Math.max(0, ...[h.n, ...h.lain].map(n => suara.akun.get(n) || 0)) : 0;
      h.kerja = (proyek?.get(h.n) || []).sort((a, b) => URUT.indexOf(a.s) - URUT.indexOf(b.s));
    }
    return { halte: halte.filter(h => h.xy), garis: suara?.garis || [], sampai: suara?.sampai, ada: { suara: Boolean(suara), kerja: Boolean(proyek) } };
  }
  const LAPIS = {
    suara: { nama: "Keluhan", nilai: h => h.akun, warna: () => "jalan", teks: h => `${des(h.akun)} akun minta diperbaiki`, pendek: h => des(h.akun) + " akun", judul: "Paling banyak diminta diperbaiki", ket: d => "Makin besar lingkarannya, makin banyak akun." + (d.sampai ? ` Data sampai ${d.sampai}.` : "") },
    kerja: { nama: "Pekerjaan", nilai: h => h.kerja.length, rata: true, warna: h => WARNA[h.kerja[0].s], teks: h => h.kerja.length > 1 ? `${h.kerja.length} pekerjaan, ${h.kerja[0].st.toLowerCase()}` : h.kerja[0].n + ", " + h.kerja[0].st.toLowerCase(), pendek: h => h.kerja[0].st, urut: (a, b) => URUT.indexOf(a.kerja[0].s) - URUT.indexOf(b.kerja[0].s) || b.kerja.length - a.kerja.length, judul: "Halte dengan pekerjaan 2027", ket: () => "Hanya pekerjaan yang menyebut nama haltenya." },
    luas: { nama: "Luas", nilai: h => h.luas, warna: () => "jalan", teks: h => h.luas ? `Luas ${des(h.luas, 0)} m²` : "Luas belum dicatat", pendek: h => des(h.luas, 0) + " m²", judul: "Halte paling luas", ket: () => "Makin besar lingkarannya, makin luas haltenya." }
  };

  function peta(w) {
    const k = el("section", [el("div", [el("h2", "Peta halte"), el("div", null, "pk-sub", { role: "group", "aria-label": "Yang ditampilkan di peta" })], "peta-k"), el("div", [el("div", null, "peta-g"), el("div", null, "peta-d")], "peta-i")], "kartu peta"); w.append(k);
    const giliran = K, [alat, bidang, daftar] = [k.querySelector(".pk-sub"), k.querySelector(".peta-g"), k.querySelector(".peta-d")];
    dataPeta().then(d => {
      if (giliran !== K) return;
      const ada = [d.ada.suara && "suara", d.ada.kerja && "kerja", "luas"].filter(Boolean); if (!ada.includes(lapis)) lapis = ada[0];
      // Proyeksi datar cukup untuk satu kota. Batasnya mengikuti halte, bukan ujung garis.
      const X = d.halte.map(h => h.xy[1]), Y = d.halte.map(h => h.xy[0]), cos = Math.cos(6.2 * Math.PI / 180), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), TEPI = 16, L = 560, S = (L - 2 * TEPI) / ((x1 - x0) * cos), T = Math.round((y1 - y0) * S + 2 * TEPI);
      const px = (lat, lon) => [TEPI + (lon - x0) * cos * S, TEPI + (y1 - lat) * S], titik = d.halte.map(h => ({ h, p: px(...h.xy) }));
      const s = svg("svg", { viewBox: `0 0 ${L} ${T}`, "aria-hidden": "true" }), gGaris = svg("g", { class: "garis" }), gTitik = svg("g"), tanda = svg("circle", { class: "tanda", r: 0 }); s.append(gGaris, gTitik, tanda);
      for (const t of d.garis) gGaris.append(svg("polyline", { points: t.map(([lon, lat]) => px(lat, lon).map(n => n.toFixed(1)).join()).join(" ") }));
      const baca = el("p", null, "peta-baca"); bidang.replaceChildren(s, baca);
      let isi = [], pilih = null;
      const sebut = t => { pilih = t; if (!t) { tanda.setAttribute("r", 0); baca.replaceChildren(LAPIS[lapis].ket(d)); return; }
        tanda.setAttribute("cx", t.p[0]); tanda.setAttribute("cy", t.p[1]); tanda.setAttribute("r", (t.r || 3) + 5);
        baca.replaceChildren(link([el("b", t.h.n), " ", el("span", LAPIS[lapis].nilai(t.h) ? LAPIS[lapis].teks(t.h) : lapis === "suara" ? "belum ada yang minta diperbaiki" : lapis === "kerja" ? "tidak ada pekerjaan 2027" : "luas belum dicatat"), " ›"], alamat("data-halte&h=" + encodeURIComponent(t.h.n)))); };
      const dekat = e => { const b = s.getBoundingClientRect(), z = L / b.width, x = (e.clientX - b.left) * z, y = (e.clientY - b.top) * z; let m = null, j = 26 * 26; for (const t of titik) { const q = (t.p[0] - x) ** 2 + (t.p[1] - y) ** 2 - (t.r || 0) ** 2 * .5; if (q < j) { j = q; m = t; } } return m; };
      s.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { const t = dekat(e); if (t !== pilih) sebut(t); } });
      s.addEventListener("click", e => { const t = dekat(e), sama = t && t === pilih; sebut(t); if (sama && t) baca.querySelector("a").click(); });
      function gambar() {
        const l = LAPIS[lapis], maks = Math.max(...d.halte.map(l.nilai), 1); for (const b of alat.children) b.setAttribute("aria-pressed", String(b.dataset.l === lapis));
        for (const t of titik) { const n = l.nilai(t.h); t.r = !n ? 0 : l.rata ? 6 : 2.500 + Math.sqrt(n / maks) * (lapis === "luas" ? 8 : 17); }
        gTitik.replaceChildren(...[...titik].sort((a, b) => b.r - a.r).sort((a, b) => Boolean(a.r) - Boolean(b.r)).map(t => svg("circle", { cx: t.p[0].toFixed(1), cy: t.p[1].toFixed(1), r: (t.r || 2.2).toFixed(1), class: t.r ? "isi w-" + l.warna(t.h) : "sepi" })));
        isi = d.halte.filter(l.nilai).sort(l.urut || ((a, b) => l.nilai(b) - l.nilai(a)));
        const puncak = l.nilai(isi[0] || {}) || 1;
        daftar.replaceChildren(el("h3", l.judul), el("ol", isi.slice(0, 6).map(h => { const a = link([el("span", h.n), el("b", [l.rata ? el("i", null, "po-" + l.warna(h)) : "", l.pendek(h)])], alamat("data-halte&h=" + encodeURIComponent(h.n))); if (!l.rata) a.append(Pola.gaya(el("i", null, "po-" + l.warna(h)), { width: l.nilai(h) / puncak * 100 + "%" }));
          const t = titik.find(x => x.h === h); for (const j of ["pointerenter", "focus"]) a.addEventListener(j, () => sebut(t)); a.addEventListener("pointerleave", () => sebut(null)); return el("li", a); })),
          link(lapis === "suara" ? "Buka Voice of Halte" : lapis === "kerja" ? "Buka Monitoring" : "Buka Data halte", alamat({ suara: "halte", kerja: "pekerjaan&bagian=proyek", luas: "data-halte" }[lapis]), "semua"));
        sebut(null);
      }
      alat.replaceChildren(...(ada.length > 1 ? ada : []).map(x => { const b = el("button", LAPIS[x].nama, "", { type: "button", "data-l": x }); b.addEventListener("click", () => { lapis = x; gambar(); }); return b; }));
      gambar();
      // Kotak cari di kepala halaman langsung membuka profil halte.
      const q = document.querySelector("#cari-halte"), pilihan = q.querySelector("datalist"), input = q.querySelector("input"); q.hidden = false;
      pilihan.replaceChildren(...d.halte.map(h => el("option", null, "", { value: h.n })));
      const ke = tebak => { const c = rapi(input.value); if (!c) return; const t = d.halte.find(h => [h.n, ...h.lain].some(n => rapi(n) === c)) || tebak && d.halte.find(h => [h.n, ...h.lain].some(n => rapi(n).includes(c))); if (t) { input.value = ""; input.blur(); K.pergi(alamat("data-halte&h=" + encodeURIComponent(t.n))); } else if (tebak) { input.setCustomValidity("Halte ini tidak ditemukan. Coba sebagian namanya."); input.reportValidity(); } };
      input.oninput = e => { input.setCustomValidity(""); if (e.inputType === "insertReplacementText" || !e.inputType) ke(false); }; q.onsubmit = e => { e.preventDefault(); ke(true); };
    }).catch(e => { console.warn(e); if (giliran === K) k.remove(); });
  }

  // ---- jatuh tempo dari pekerjaan dan tugas, digambar sebagai trayek
  function tempo(w) {
    const { izin } = K.status; if (!izin.pekerjaan && !izin.tugas) return;
    const s = el("section", [el("h2", "Jatuh tempo"), el("p", "Dalam 45 hari ke depan", "ket"), el("div", null, "tempo-g")], "kartu tempo"); w.append(s);
    Promise.all([izin.pekerjaan && kerja(), izin.tugas && tugas()].map(p => Promise.resolve(p).catch(kosong))).then(l => {
      const isi = l.flatMap(x => x?.tempo || []).sort((a, b) => a.hari - b.hari), t = trayek(isi.slice(0, 5)); t.classList.add("tegak");
      if (isi.length > 5) s.children[1].textContent = `5 terdekat dari ${isi.length} dalam 45 hari`;
      s.lastChild.replaceChildren(isi.length ? t : el("p", "Tidak ada yang jatuh tempo.", "ket"));
    });
  }

  // ---- satu angka dan satu grafik per dashboard
  const kartu = (gbr, judul, d, isi) => {
    const a = el("p", "\u00a0", "po-angka"), g = el("div", [1, 2, 3, 4].map(() => el("i", null, "tunggu")), "vis-g");
    const k = link([el("div", [K.ikon(gbr), el("h2", judul), el("span", "›", "panah", { "aria-hidden": "true" })], "vis-k"), a, g], alamat(d), "kartu vis");
    isi().then(([x, y, ket]) => { a.replaceWith(x); g.replaceChildren(y, ...(ket ? [el("p", ket, "ket")] : [])); }).catch(e => { console.warn(e); a.remove(); g.replaceChildren(el("p", "Ringkasannya belum bisa dimuat.", "ket")); });
    return k;
  };
  function ringkasan(w) {
    const { izin } = K.status, l = [];
    if (izin.pekerjaan) l.push(
      kartu("pekerjaan", "Monitoring", "pekerjaan&bagian=proyek", async () => { const { bagian } = await kerja(), n = bagian.find(b => b.kunci === "jalan").n; return [angka(des(n), `sedang berjalan dari ${des(bagian.reduce((a, b) => a + b.n, 0))} pekerjaan`), pita(bagian)]; }),
      kartu("kpi", "Capaian KPI", "pekerjaan&bagian=kpi", async () => { const { kpi } = await kerja(); return [angka(des(kpi.nilai / kpi.bobot * 100, 0) + "%", `bobot ${BULAN[kpi.bulan]} ${kpi.tahun} tercapai`), kolom(kpi.isi.map(x => ({ ...x, label: x.label[0] })), { atas: 100, sorot: kpi.bulan, teks: x => des(x, 0) }), `Per bulan ${kpi.tahun}, persen dari bobot bulan itu`]; }));
    if (izin.tugas) l.push(kartu("tugas", "Tugas tim", "tugas", async () => { const t = await tugas(); return [angka(des(t.angka), t.teks), t.angka ? pita(t.bagian) : el("p", "Semua tugas sudah selesai.", "ket")]; }));
    if (l.length) w.append(el("div", l, "vis-grup"));
  }

  return {
    // k: { status, ikon, buka, pergi, menu }. menu = kartu semua dashboard yang boleh dibuka orang ini.
    gambar(w, k) {
      K = k; document.querySelector("#cari-halte").hidden = true;
      tindak(w);
      const t = el("div", null, "peta-grup"); w.append(t); peta(t); tempo(t);
      ringkasan(w);
      w.append(el("section", [el("h2", "Semua menu"), k.menu], "menu-grup"));
    },
    ajuan(n) { if (K && K.status.kelola && (K.status.ajuan || 0) !== n) { K.status.ajuan = n; const w = document.querySelector(".tindak-grup"); if (w) { const s = el("div"); tindak(s); w.replaceWith(s.firstChild); } } }
  };
})();
