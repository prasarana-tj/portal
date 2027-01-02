// Pekerjaan prasarana: pemantauan proyek, KPI, dan anggaran.
// Datanya dari script Google sesuai izin orangnya dan hanya ada di memori tab. Bagian rupiah tidak dikirim tanpa izin Anggaran.
(() => {
  const $ = s => document.querySelector(s), BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) k in e ? e[k] = sifat[k] : e.setAttribute(k, sifat[k]); return e; };
  const gaya = (e, o) => { for (const k in o) e.style.setProperty(k, o[k]); return e; };
  const kartu = (...isi) => el("section", isi, "pk-bg");

  // ---- angka dan tanggal
  const des = (n, d = 1) => n.toLocaleString("id-ID", { maximumFractionDigits: d });
  const rp = n => n >= 1e9 ? `Rp${(n / 1e9).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M` : n >= 1e6 ? `Rp${des(n / 1e6, n < 1e7 ? 1 : 0)} jt` : `Rp${des(n, 0)}`;
  const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  const hari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const tgl = t => `${+t.slice(8)} ${BLN[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}`;
  const bln = t => `${BLN[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}`;
  const akhirBulan = t => new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7), 0)).toISOString().slice(0, 10);
  const lama = n => n < 60 ? `${n} hari` : `${Math.round(n / 30.4)} bulan`;

  // ---- status dihitung dari tanggal hari ini, bukan ditulis tangan
  const STATUS = {
    cek: ["Perlu dipastikan", "Tanggalnya sudah lewat"], jalan: ["Berjalan", "Dalam masa kontrak"],
    mulai: ["Waktunya dimulai", "Menurut RKA, kontraknya belum tercatat"], rencana: ["Rencana", "Belum waktunya dimulai"], pelihara: ["Masa pemeliharaan", "Menunggu BAST 2"]
  };
  function nilai(p, kini) {
    const k = p.kt, r = p.rc;
    if (k) {
      if (k.b1 && !k.b2) return ["cek", `BAST 1 ${tgl(k.b1)}, tanggal BAST 2 belum tercatat`, hari(k.b1, kini)];
      if (k.b1) return k.b2 < kini ? ["cek", `BAST 2 jatuh tempo ${tgl(k.b2)}`, hari(k.b2, kini)] : ["pelihara", `BAST 2 ${tgl(k.b2)}, ${lama(hari(kini, k.b2))} lagi`, -hari(kini, k.b2)];
      if (k.s < kini) return ["cek", `Pelaksanaan berakhir ${tgl(k.s)}, BAST 1 belum tercatat`, hari(k.s, kini)];
      return ["jalan", `Selesai ${tgl(k.s)}, ${lama(hari(kini, k.s))} lagi`, -hari(kini, k.s)];
    }
    if (!r) return ["rencana", p.c || "Jadwal belum tercatat", -9e3];
    const bayar = r[3], rentang = r[0] === r[1] ? bln(r[0]) : `${BLN[+r[0].slice(5) - 1]}${r[0].slice(0, 4) === r[1].slice(0, 4) ? "" : " " + r[0].slice(0, 4)}–${bln(r[1])}`;
    if (bayar) return ["rencana", (p.c ? p.c + ". " : "") + `Rencana bayar ${rentang}`, -hari(kini, r[0] + "-01")];
    if (akhirBulan(r[1]) < kini) return ["cek", `Jadwal RKA ${rentang} lewat, kontrak belum tercatat`, hari(akhirBulan(r[1]), kini)];
    return [r[0] + "-01" <= kini ? "mulai" : "rencana", r[2] || `Jadwal RKA ${rentang}`, -hari(kini, r[0] + "-01")];
  }
  const tanda = s => el("span", [el("i"), STATUS[s][0]], "pk-st s-" + s);

  // ---- keadaan halaman
  let janji = null, data = null, tab = "proyek", th = "2026", dept = "Pengembangan Prasarana", bagian = "", semuaKerja = false;
  const saring = { s: "", g: "", d: "", q: "" };

  const buka64 = async t => JSON.parse(await new Response(new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  const ambil = () => janji ||= Akses.minta("pekerjaan").then(async h => (data = { ...await buka64(h.umum), uang: h.anggaran ? await buka64(h.anggaran) : null })).catch(e => { janji = null; throw e; });

  // ---- garis waktu 2027
  const TAHUN = 2027, A = Date.UTC(TAHUN, 0, 1), L = Date.UTC(TAHUN + 1, 0, 1) - A;
  const pos = t => Math.max(0, Math.min(100, (Date.parse(t) - A) / L * 100));
  function batang(p, s, kini) {
    const w = el("div", null, "pk-gr"), k = p.kt, r = p.rc;
    const bar = (a, b, kelas, judul) => { const x = pos(a), y = pos(b); if (y - x > .1) w.append(gaya(el("i", null, kelas, { title: judul }), { left: x + "%", width: Math.max(y - x, 1) + "%" })); };
    if (k) { bar(k.m, k.s, "b-jalan", `Pelaksanaan ${tgl(k.m)}–${tgl(k.s)}`); if (k.b2) bar(k.b1 || k.s, k.b2, "b-pelihara", `Pemeliharaan sampai ${tgl(k.b2)}`); }
    else if (r) bar(r[0] + "-01", akhirBulan(r[1]), r[3] ? "b-bayar" : "b-rencana", (r[3] ? "Rencana bayar " : "Jadwal RKA ") + bln(r[0]) + "–" + bln(r[1]));
    if (kini >= TAHUN + "-01-01" && kini < TAHUN + 1 + "") w.append(gaya(el("b", null, "kini"), { left: pos(kini) + "%" }));
    return w;
  }

  function butir(p, kini) {
    const [s, ket] = p.st, d = el("details", null, "pk-kerja"), k = p.kt;
    d.append(el("summary", [el("span", [el("b", p.n), el("small", k ? k.v : { Pengembangan: "Pengembangan Prasarana", Proyek: "Manajemen Proyek" }[p.d])], "nm"), batang(p, s, kini), el("span", [tanda(s), el("small", ket)], "kt")]));
    d.addEventListener("toggle", () => {
      if (!d.open || d.children[1]) return;
      const baris = [["Target RKA 2027", p.t], ["Jadwal", p.rc && !p.rc[3] ? p.rc[2] : ""], ["Mulai (SPMK)", k?.m && tgl(k.m)], ["Akhir pelaksanaan", k?.s && tgl(k.s)], ["BAST 1", k ? k.b1 ? tgl(k.b1) : "Belum tercatat" : ""], ["BAST 2", k?.b2 && tgl(k.b2) + (k.b1 ? "" : " (perkiraan)")],
        ["Departemen", p.d === "Proyek" ? "Manajemen Proyek" : "Pengembangan Prasarana"], ["Kode RKA", p.k ? "RKA27-" + p.k : "Tidak ada di RKA 2027"], ["Nilai RKA 2027", data.uang && p.k ? rp(data.uang.kerja.find(x => x.k === p.k)?.w || 0) : ""]].filter(x => x[1]);
      d.append(el("dl", baris.map(([a, b]) => el("div", [el("dt", a), el("dd", b)]))));
    });
    return d;
  }

  const pilihan = (nama, isi, kini, ubah) => { const s = el("select", isi.map(([v, t]) => el("option", t, "", { value: v })), "", { "aria-label": nama }); s.value = kini; s.addEventListener("change", () => ubah(s.value)); return el("label", [el("span", nama), s]); };
  const cari = (kata, nilaiAwal, ubah) => { const i = el("input", null, "", { type: "search", placeholder: kata, "aria-label": kata, value: nilaiAwal, autocomplete: "off" }); i.addEventListener("input", () => ubah(i.value)); return el("label", [el("span", "Cari"), i], "pk-cari"); };

  // ---- Proyek
  function proyek() {
    const kini = hariIni(), semua = data.proyek.map(p => ({ ...p, st: nilai(p, kini) })), jumlah = s => semua.filter(p => p.st[0] === s).length;
    const cek = semua.filter(p => p.st[0] === "cek"), segera = semua.filter(p => ["jalan", "pelihara"].includes(p.st[0]) && -p.st[2] <= 45).sort((a, b) => b.st[2] - a.st[2]);
    const wadah = el("div", null, "pk-daftar"), angka = el("div", null, "pk-angka"), atur = el("div", null, "pk-atur"), hitung = el("p", null, "mut", { role: "status" });
    const ubah = (k, v) => { saring[k] = v; isi(); };
    for (const s in STATUS) { const b = el("button", [tanda(s), el("strong", jumlah(s)), el("small", STATUS[s][1])], "", { type: "button" }); b.dataset.s = s; b.addEventListener("click", () => { ubah("s", saring.s === s ? "" : s); if (saring.s && wadah.getBoundingClientRect().top > innerHeight - 160) hitung.scrollIntoView({ block: "start" }); }); angka.append(b); }
    atur.append(cari("Nama pekerjaan atau penyedia", saring.q, v => ubah("q", v)), pilihan("Kelompok", [["", "Semua kelompok"], ...[...new Set(semua.map(p => p.g))].sort().map(g => [g, g])], saring.g, v => ubah("g", v)), pilihan("Departemen", [["", "Semua"], ["Pengembangan", "Pengembangan Prasarana"], ["Proyek", "Manajemen Proyek"]], saring.d, v => ubah("d", v)));
    function isi() {
      for (const b of angka.children) b.setAttribute("aria-pressed", String(saring.s === b.dataset.s));
      const q = saring.q.trim().toLowerCase(), ada = semua.filter(p => (!saring.s || p.st[0] === saring.s) && (!saring.g || p.g === saring.g) && (!saring.d || p.d === saring.d) && (!q || (p.n + " " + (p.kt?.v || "") + " " + p.k).toLowerCase().includes(q)));
      const disaring = Boolean(saring.s || saring.g || saring.d || q); hitung.replaceChildren(`${ada.length} dari ${semua.length} pekerjaan`);
      if (disaring) { const b = el("button", "Hapus saringan", "teks", { type: "button" }); b.addEventListener("click", () => { Object.assign(saring, { s: "", g: "", d: "", q: "" }); atur.querySelector("input").value = ""; for (const s of atur.querySelectorAll("select")) s.value = ""; isi(); }); hitung.append(" ", b); }
      const kelompok = Map.groupBy ? Map.groupBy(ada, p => p.g) : ada.reduce((m, p) => m.set(p.g, [...(m.get(p.g) || []), p]), new Map()), urut = Object.keys(STATUS);
      wadah.replaceChildren(...[...kelompok].sort((a, b) => b[1].length - a[1].length).map(([g, l]) => {
        l.sort((a, b) => urut.indexOf(a.st[0]) - urut.indexOf(b.st[0]) || b.st[2] - a.st[2]);
        const perlu = l.filter(p => p.st[0] === "cek").length, d = el("details", [el("summary", [el("h3", g), el("span", `${l.length} pekerjaan` + (perlu ? `, ${perlu} perlu dipastikan` : ""))]), el("div", [el("div", [el("span"), el("span", BLN.map(b => el("i", b))), el("span")], "pk-bulan", { "aria-hidden": "true" }), ...l.map(p => butir(p, kini))])], "kartu pk-kel");
        d.open = disaring; return d;
      }));
      if (!ada.length) wadah.append(el("p", "Tidak ada pekerjaan yang cocok.", "kartu kosong"));
    }
    isi();
    const daftar = (l, kosong) => l.length ? el("ol", l.map(p => el("li", [el("span", [el("b", p.n), el("small", p.st[1])]), el("em", p.st[0] === "cek" ? lama(p.st[2]) : `${-p.st[2]} hari`)])), "kartu") : el("p", kosong, "kartu kosong");
    const lipat = (judul, l, kosong, awal = 6) => { const w = el("div", [el("h3", judul), daftar(l.slice(0, awal), kosong)]); if (l.length > awal) { const b = el("button", `Tampilkan semua (${l.length})`, "teks", { type: "button" }); b.addEventListener("click", () => w.replaceChildren(w.children[0], daftar(l))); w.append(b); } return w; };
    const catatan = el("details", [el("summary", "Dari mana datanya, dan apa bedanya dengan daftar lama"), el("ul", [
      ...data.catatan.proyek, `${semua.filter(p => !p.k).length} kontrak lama tidak ada di RKA 2027, tetapi tetap ditampilkan karena masa pemeliharaannya tercatat.`
    ].map(t => el("li", t)))], "pk-cara");
    return [
      kartu(el("h2", cek.length ? `${cek.length} pekerjaan perlu dipastikan, ${jumlah("jalan")} sedang berjalan` : `${jumlah("jalan")} pekerjaan sedang berjalan`), angka),
      kartu(el("div", [lipat("Tanggal sudah lewat", cek.sort((a, b) => b.st[2] - a.st[2]), "Tidak ada tanggal yang terlewat."), lipat("Jatuh tempo dalam 45 hari", segera, "Tidak ada yang jatuh tempo dalam 45 hari.")], "pk-dua")),
      kartu(el("h2", "Semua pekerjaan di 2027"), atur, el("div", [hitung, el("ul", [["b-jalan", "Pelaksanaan"], ["b-pelihara", "Pemeliharaan"], ["b-rencana", "Jadwal RKA"], ["b-bayar", "Rencana bayar"]].map(([k, t]) => el("li", [el("i", null, k), t])), "pk-kunci")], "pk-baris"), wadah), catatan];
  }

  // ---- KPI
  const capai = (k, i) => k.t[i] == null ? null : Math.min(120, (k.r[i] || 0) / k.t[i] * 100);
  function kpi26() {
    const { isi: i, kpi, total, bobot } = data.kpi.y26, persen = total.map((t, n) => t == null ? null : t / bobot[n] * 100);
    const urut = kpi.filter(k => k.t[i] != null).map(k => ({ ...k, hilang: k.b - k.a[i], ada: k.r.slice(0, i + 1).some(x => x) })).sort((a, b) => b.hilang - a.hilang), tanpa = urut.filter(k => !k.ada), isiKpi = urut.filter(k => k.ada);
    const baris = k => { const t = k.t[i], r = k.r[i] || 0, maks = Math.max(100, t, r), d = el("details", null, "pk-kpi");
      d.append(el("summary", [el("span", [el("b", k.n), el("small", `Bobot ${des(k.b)}%`)], "nm"), el("span", [gaya(el("i"), { width: r / maks * 100 + "%" }), gaya(el("b"), { left: t / maks * 100 + "%" })], "pk-ukur", { role: "img", "aria-label": `Realisasi ${des(r)} dari target ${des(t)}`, title: `Realisasi ${des(r)}%, target ${des(t)}%` }), el("span", [el("b", des(r)), ` dari ${des(t)}`], "ag"), el("span", k.hilang > .05 ? `−${des(k.hilang)} poin` : "Tercapai", k.hilang > .05 ? "sl buruk" : "sl baik")]));
      d.addEventListener("toggle", () => { if (d.open && !d.children[1]) d.append(tabelBulan([["Target", k.t], ["Realisasi", k.r]])); }); return d; };
    const atas = isiKpi.slice(0, 2).map(k => k.n).join(" dan ");
    return [
      kartu(el("h2", `Capaian ${BULAN[i]} 2026: ${des(total[i])}% dari ${des(bobot[i])}%`), el("p", `Selisih terbesar ada di ${atas}. ${i < 11 ? "Bulan sesudahnya belum diisi di spreadsheet KPI." : ""}`, "mut"), el("div", [el("h3", "Capaian per bulan, % dari bobot bulan itu"), kolom(persen.slice(0, i + 1), x => des(x, 0) + "%", 100)], "kartu pk-isi")),
      kartu(el("h2", `Rincian per KPI, ${BULAN[i]} 2026`), el("p", "Batang adalah realisasi, garis tegak adalah target bulan itu. Poin adalah bobot yang belum diraih. Tekan satu baris untuk angka tiap bulan.", "mut"), el("div", isiKpi.map(baris), "kartu")),
      tanpa.length ? el("p", `Realisasinya kosong atau nol sepanjang tahun, jadi dihitung belum tercapai: ${tanpa.map(k => k.n).join("; ")}.`, "pk-catat") : ""];
  }
  const tabelBulan = baris => el("div", el("table", [el("thead", el("tr", [el("th"), ...BLN.map(b => el("th", b, "", { scope: "col" }))])), el("tbody", baris.map(([n, v]) => el("tr", [el("th", n, "", { scope: "row" }), ...v.map(x => el("td", x == null ? "–" : des(x)))])))], "pk-tb"), "pk-geser", { tabIndex: 0, role: "region", "aria-label": "Angka per bulan" });
  function kpi27() {
    const d = data.kpi.y27, l = d[dept] || d[dept = Object.keys(d)[0]];
    const tb = el("table", [el("thead", el("tr", [el("th", "KPI", "", { scope: "col" }), el("th", "Bobot", "", { scope: "col" }), ...BLN.map(b => el("th", b, "", { scope: "col" }))])), el("tbody", l.map(k => el("tr", [el("th", [k.n, el("small", k.s === "%" ? "dalam persen" : "dalam jumlah")], "", { scope: "row" }), el("td", des(k.b) + "%"), ...k.t.map((x, i) => el("td", x == null ? "–" : des(x), x != null && x !== k.t[i - 1] ? "naik" : ""))])))], "pk-tb lebar");
    return [kartu(el("h2", "Target KPI 2027 (draf)"), el("p", data.catatan.kpi + " Tanda – berarti targetnya belum ditentukan.", "mut"),
      el("div", pilihan("Unit", Object.keys(d).map(k => [k, k === "Divisi" ? "Divisi" : "Departemen " + k]), dept, v => { dept = v; gambar(); }), "pk-atur"), el("div", tb, "kartu pk-geser", { tabIndex: 0, role: "region", "aria-label": "Tabel target KPI 2027" }))];
  }
  function kpi() {
    const p = el("div", [["2026", "Realisasi 2026"], ["2027", "Target 2027"]].map(([k, t]) => { const b = el("button", t, "", { type: "button", "aria-pressed": String(th === k) }); b.addEventListener("click", () => { th = k; gambar(); $(".pk-sub [aria-pressed=true]").focus(); }); return b; }), "pk-sub", { role: "group", "aria-label": "Tahun KPI" });
    return [p, ...(th === "2026" ? kpi26() : kpi27())];
  }

  // Grafik kolom satu seri, angkanya tertulis di atas tiap kolom.
  const kolom = (v, teks, atas = Math.max(...v)) => el("ol", v.map((x, i) => el("li", [el("span", x ? teks(x) : ""), gaya(el("i"), { height: `calc((100% - 52px)*${(x || 0) / atas})` }), el("small", BLN[i])], "", { title: `${BULAN[i]}: ${teks(x || 0)}` })), "pk-kolom");

  // ---- Anggaran
  function anggaran() {
    const u = data.uang, DEP = { Proyek: "Manajemen Proyek", Pengembangan: "Pengembangan Prasarana" }, jum = o => Object.values(o).reduce((a, b) => a + b, 0), total = jum(Object.fromEntries(Object.entries(u.ringkas).map(([k, o]) => [k, jum(o)]))), KAT = ["Capex", "Subsidi", "Non Subsidi"];
    const unit = Object.entries(u.ringkas).sort((a, b) => jum(b[1]) - jum(a[1]));
    const tb = el("table", [el("thead", el("tr", [el("th", "Departemen", "", { scope: "col" }), el("th", "Total", "", { scope: "col" }), ...KAT.map(k => el("th", k, "", { scope: "col" }))])), el("tbody", [...unit.map(([k, o]) => el("tr", [el("th", k, "", { scope: "row" }), el("td", el("b", rp(jum(o)))), ...KAT.map(c => el("td", o[c] ? rp(o[c]) : "–"))])), el("tr", [el("th", "Divisi", "", { scope: "row" }), el("td", el("b", rp(total))), ...KAT.map(c => el("td", rp(unit.reduce((a, [, o]) => a + (o[c] || 0), 0))))], "jml")])], "pk-tb uang");
    const kerja = u.kerja.filter(x => x.w && (!bagian || x.d === bagian)), jml = kerja.reduce((a, x) => a + x.w, 0), bulan = BLN.map((_, i) => kerja.reduce((a, x) => a + (x.b?.[i] || 0), 0)), jadwal = bulan.reduce((a, b) => a + b, 0), puncak = bulan.indexOf(Math.max(...bulan));
    const kel = [...kerja.reduce((m, x) => m.set(x.g, (m.get(x.g) || 0) + x.w), new Map())].sort((a, b) => b[1] - a[1]);
    const besar = [...kerja].sort((a, b) => b.w - a.w), wadah = el("div", null, "kartu"); let q = "";
    const isi = () => { const ada = besar.filter(x => (x.n + " " + x.k + " " + x.g).toLowerCase().includes(q)), tampil = semuaKerja || q ? ada : ada.slice(0, 12);
      wadah.replaceChildren(el("ol", tampil.map(x => el("li", [el("span", [el("b", x.n), el("small", `${x.g}, ${x.c}, RKA27-${x.k}`)]), gaya(el("i"), { "--p": x.w / besar[0].w * 100 + "%" }), el("em", rp(x.w))])), "pk-uang"));
      if (!ada.length) wadah.replaceChildren(el("p", "Tidak ada pekerjaan yang cocok.", "kosong")); else if (tampil.length < ada.length) { const b = el("button", `Tampilkan semua (${ada.length})`, "teks pk-lagi", { type: "button" }); b.addEventListener("click", () => { semuaKerja = true; isi(); }); wadah.append(b); } };
    isi();
    return [
      kartu(el("h2", `RKA 2027: ${rp(total)}`), el("p", u.catatan.ringkas, "mut"), el("div", tb, "kartu pk-geser", { tabIndex: 0, role: "region", "aria-label": "RKA per departemen" })),
      kartu(el("div", [el("h2", `Rencana serap per bulan, puncaknya ${BULAN[puncak]}`), pilihan("Departemen", [["", "Kedua departemen"], ...Object.entries(DEP)], bagian, v => { bagian = v; gambar(); })], "pk-baris"), el("div", [el("h3", "Miliar rupiah"), kolom(bulan, x => des(x / 1e9))], "kartu pk-isi"),
        el("p", `Mencakup ${rp(jadwal)} dari ${rp(jml)}. ${u.catatan.bulan}`, "mut")),
      kartu(el("h2", "Per kelompok pekerjaan"), el("div", el("ol", kel.map(([g, w]) => el("li", [el("b", g), gaya(el("i"), { "--p": w / kel[0][1] * 100 + "%" }), el("em", rp(w))])), "pk-uang"), "kartu")),
      kartu(el("div", [el("h2", "Per pekerjaan"), cari("Nama, kode, atau kelompok", "", v => { q = v.trim().toLowerCase(); isi(); })], "pk-baris"), wadah),
      u.beda.length ? kartu(el("h2", "Perlu dicocokkan"), el("p", u.catatan.beda, "mut"), el("div", el("table", [el("thead", el("tr", ["Pekerjaan", "RKA", "RUPS"].map(t => el("th", t, "", { scope: "col" })))), el("tbody", u.beda.map(b => el("tr", [el("th", [b.n, el("small", "RKA27-" + b.k)], "", { scope: "row" }), el("td", b.rka == null ? "Tidak ada" : rp(b.rka)), el("td", rp(b.rups))])))], "pk-tb uang"), "kartu pk-geser", { tabIndex: 0, role: "region", "aria-label": "Perbedaan RKA dan RUPS" })) : ""];
  }

  function gambar() {
    const TAB = { proyek: ["Proyek", proyek], kpi: ["KPI", kpi], ...(data.uang ? { anggaran: ["Anggaran", anggaran] } : {}) };
    if (!TAB[tab]) tab = "proyek";
    $("#pekerjaan-alat").replaceChildren(el("div", Object.entries(TAB).map(([k, [n]]) => { const b = el("button", n, "", { type: "button", "aria-pressed": String(k === tab) }); b.addEventListener("click", () => { if (tab === k) return; tab = k; gambar(); $("#pekerjaan-alat [aria-pressed=true]").focus(); }); return b; }), "pk-pilih", { role: "group", "aria-label": "Bagian" }));
    $("#pekerjaan-isi").replaceChildren(el("div", TAB[tab][1](), "in pk-in"));
  }

  window.Pekerjaan = {
    siapkan() { ambil().catch(() => {}); },
    adaData: () => Boolean(data),
    async buka() { await ambil(); const b = new URLSearchParams(location.search).get("bagian"); if (b) tab = b; gambar(); },
    // Ringkasan untuk Beranda, dengan hitungan status yang sama seperti di halaman ini.
    async sorotan() {
      await ambil(); const kini = hariIni(), semua = data.proyek.map(p => ({ ...p, st: nilai(p, kini) })), k = data.kpi.y26, POLA = { cek: "cek", jalan: "jalan", mulai: "mulai", pelihara: "beres", rencana: "rencana" };
      return {
        bagian: Object.keys(POLA).map(s => ({ s: POLA[s], kunci: s, nama: STATUS[s][0], n: semua.filter(p => p.st[0] === s).length })),
        tempo: semua.filter(p => ["jalan", "pelihara"].includes(p.st[0]) && -p.st[2] <= 45).map(p => ({ nama: p.n, ket: `${p.st[0] === "jalan" ? "Selesai" : "BAST 2"} ${tgl(p.st[0] === "jalan" ? p.kt.s : p.kt.b2)}`, hari: -p.st[2], s: p.st[0] === "jalan" ? "jalan" : "beres" })),
        kpi: { bulan: k.isi, tahun: 2026, nilai: k.total[k.isi], bobot: k.bobot[k.isi], isi: BLN.map((label, i) => ({ label, judul: `${BULAN[i]} 2026`, n: i > k.isi || k.total[i] == null ? null : k.total[i] / k.bobot[i] * 100 })) }
      };
    }
  };
})();
