// Rekap absensi: dashboard "Kehadiran Tim" dan profil per orang, langsung dari LinovHR lewat script Google.
// Script yang menentukan data siapa yang dikirim: diri sendiri, atau seluruh tim untuk pengelola. Datanya hanya ada di memori tab ini.
(() => {
  const LINOV = "https://hcms.linovhr.com/ess/time/attendance/attendance-history";
  const atur = (e, sifat) => { const { data, css, ...s } = sifat || {}; Object.assign(e, s); for (const k in data || {}) if (data[k] != null) e.setAttribute(k, data[k]); for (const k in css || {}) e.style.setProperty(k, css[k]); return e; };
  const el = (tag, isi, sifat) => { const e = document.createElement(tag); if (Array.isArray(isi)) e.append(...isi.filter(x => x != null && x !== "" && x !== false)); else if (isi != null) e.textContent = isi; return atur(e, sifat); };
  const sv = (tag, data, isi, css) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); if (Array.isArray(isi)) e.append(...isi.filter(Boolean)); else if (isi != null) e.textContent = isi; return atur(e, { data, css }); };
  const $ = s => document.querySelector(s), wadah = () => $("#absensi-isi");
  const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"], BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const bln = b => b ? BLN[+b.slice(5, 7) - 1] : "–", blnP = b => b ? BULAN[+b.slice(5, 7) - 1] : "–", tgl = t => t ? `${+t.slice(8)} ${bln(t)}` : "–", hariKe = t => new Date(t + "T00:00:00Z").getUTCDay(), hari = t => HARI[hariKe(t)];
  const panjang = t => new Date(t + "T00:00:00Z").toLocaleDateString("id-ID", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  const num = v => v == null ? "–" : (+v).toLocaleString("id-ID", { maximumFractionDigits: 1 }), pct = v => v == null ? "–" : num(v) + "%", jam = s => s && s !== "-" ? s.replace(":", ".") : "–";
  const lama = m => m < 60 ? `${m} menit` : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ""}`;
  const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), geser = (b, n) => { const d = new Date(b + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  const ST = [["tepat", "Tepat dan lengkap"], ["telat", "Telat"], ["tanpa_masuk", "Tanpa tap masuk"], ["tanpa_pulang", "Tanpa tap pulang"], ["tanpa_rekaman", "Tanpa rekaman"], ["cuti", "Cuti"], ["izin", "Izin"]], SL = Object.fromEntries(ST), warna = s => `var(--s-${s})`;
  const halus = () => matchMedia("(prefers-reduced-motion: no-preference)").matches ? "smooth" : "auto";

  let data = null, waktuMuat = 0, sedang = null, tahun = "", lihat = "tim", pilih = "", bulan = "", urut = { k: "pct_tepat", arah: 1 }, H = null, giliran = 0, terbuka = false, galatMuat = null;
  const mati = {};

  const IKON = {
    tepat: "M20 6 9 17l-5-5", telat: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", tap: "M9 11V5.500a1.500 1.500 0 0 1 3 0V11m0-1.500a1.500 1.500 0 0 1 3 0V11m0-.5a1.500 1.500 0 0 1 3 0V15a6 6 0 0 1-6 6h-1c-2 0-3.500-1-4.500-2.500L4 14.500c-.8-1.400 1-2.700 2.200-1.600L9 15.500",
    rekam: "M4 4l16 16M8 3h8a2 2 0 0 1 2 2v9M6 7v12a2 2 0 0 0 2 2h8a2 2 0 0 0 1.600-.8", koreksi: "M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4", lembur: "M20 14.500A8 8 0 1 1 9.500 4a6.500 6.500 0 0 0 10.500 10.500z",
    lonceng: "M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2zM10 21h4", kalender: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", orang: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0", bicara: "M4 5h16v11H9l-5 4V5z", unduh: "M12 4v11m0 0 4-4m-4 4-4-4M4 20h16"
  };
  const ikon = n => sv("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, [sv("path", { d: IKON[n] })]);
  const bulat = (n, w) => el("span", [ikon(n)], { className: "ik", css: { "--w": w } });
  const tombol = (isi, kerja, kelas = "btn g", data) => { const b = el("button", isi, { type: "button", className: kelas, data }); b.addEventListener("click", () => kerja(b)); return b; };
  const bagian = (id, judul, isi, kelas = "") => el("section", [el("h2", judul), ...isi], { id: "ab-" + id, className: "ab-bg " + kelas });
  const catat = t => el("p", t, { className: "mut catat" });

  // ---- Keterangan saat kursor atau jari di atas grafik ----
  let tip;
  const beri = (e, judul, baris) => { e.ket = [judul, ...baris.filter(Boolean)]; e.classList.add("tt"); return e; };
  function pasangTip(w) {
    if (w.dataset.tip) return; w.dataset.tip = 1;
    const tampil = ev => {
      const t = ev.target.closest?.(".tt"); if (!t) { if (tip) tip.hidden = true; return; }
      if (!tip) { tip = el("div", null, { className: "ab-tip" }); document.body.append(tip); }
      tip.replaceChildren(el("b", t.ket[0]), ...t.ket.slice(1).map(x => el("div", x))); tip.hidden = false;
      const x = ev.clientX, y = ev.clientY; tip.style.left = Math.max(8, Math.min(x + 14, innerWidth - tip.offsetWidth - 8)) + "px"; tip.style.top = (y + 18 + tip.offsetHeight > innerHeight ? y - tip.offsetHeight - 12 : y + 18) + "px";
    };
    w.addEventListener("pointermove", tampil); w.addEventListener("pointerdown", tampil); w.addEventListener("pointerleave", () => { if (tip) tip.hidden = true; }); addEventListener("scroll", () => { if (tip) tip.hidden = true; }, { passive: true });
  }

  // ---- Grafik. Setiap grafik digambar ulang saat lebarnya berubah ----
  const daftarGrafik = new Map();
  const ukur = new ResizeObserver(a => { for (const { target: t } of a) { const g = daftarGrafik.get(t), w = Math.round(t.clientWidth); if (!t.isConnected) { daftarGrafik.delete(t); ukur.unobserve(t); } else if (g && w && g.w !== w) { g.w = w; t.replaceChildren(g.gambar(w)); const p = t.parentElement; if (p.classList.contains("geser")) p.scrollLeft = p.scrollWidth; } } });
  const grafik = (gambar, kelas = "") => { const e = el("div", null, { className: "grf " + kelas }); daftarGrafik.set(e, { gambar, w: 0 }); ukur.observe(e); return e; };
  const ulang = e => { const g = daftarGrafik.get(e); if (g?.w) e.replaceChildren(g.gambar(g.w)); };
  const bingkai = (w, h, label, isi) => sv("svg", { viewBox: `0 0 ${w} ${h}`, height: h, role: "img", "aria-label": label }, isi);
  const kotak = (x, y, w, h, c, rx) => sv("rect", { x, y, width: Math.max(w, 0), height: Math.max(h, 0), rx }, null, { fill: c });
  const teks = (x, y, t, kelas = "ax", jangkar = "middle") => sv("text", { x, y, class: kelas, "text-anchor": jangkar }, t);
  const garis = (x1, x2, y, kelas = "gr") => sv("line", { x1, x2, y1: y, y2: y, class: kelas });
  const rapi = maks => { const p = 10 ** Math.floor(Math.log10(Math.max(maks, 1))), l = [1, 2, 2.5, 5, 10].map(k => k * p / 2).find(k => k * 4 >= maks && (k >= 1)) || 1, s = Math.max(1, Math.ceil(l)); return Array.from({ length: Math.ceil(maks / s) + 1 }, (_, i) => i * s); };

  /** Batang bertumpuk per bulan. rows: [{bulan, seg: [[nilai, warna]], atas, ket: [judul, baris]}] */
  function batang(w, { rows, maks, skala, satuan = "", tinggi = 240, label }) {
    const kiri = 46, bawah = tinggi - 26, atas = 24, lebar = (w - kiri) / rows.length, y = v => bawah - (bawah - atas) * v / maks;
    return bingkai(w, tinggi, label, [...skala.filter(v => v <= maks).flatMap(v => [garis(kiri, w, y(v)), teks(kiri - 8, y(v) + 4, num(v) + satuan, "ax", "end")]), ...rows.flatMap((r, i) => {
      const x = kiri + i * lebar + lebar * .13, bw = lebar * .74; let n = 0;
      const k = r.seg.flatMap(([v, c, ket]) => { if (!v) return []; const a = y(n), b = y(n += v), q = kotak(x, b, bw, a - b - (r.seg.length > 1 ? 1.5 : 0), c); return [ket ? beri(q, ...ket) : q]; });
      const sentuh = r.ket ? [beri(kotak(x, atas, bw, bawah - atas, "transparent"), ...r.ket)] : [];
      return [...k, lebar >= 27 || i % 2 === 0 ? teks(x + bw / 2, tinggi - 8, bln(r.bulan)) : null, r.atas !== "" && r.atas != null ? teks(x + bw / 2, (r.tetap ? atas : y(n)) - 7, r.atas, "nl") : null, ...sentuh];
    })]);
  }
  function sebaran(w, rows, langkah, shift, batas, lewat, label) {
    if (!rows.length) return el("p", "Belum ada data.", { className: "mut" });
    const tinggi = 210, kiri = 46, bawah = tinggi - 26, atas = 10, a = rows[0].menit, b = rows.at(-1).menit + langkah, skala = rapi(Math.max(...rows.map(r => r.jumlah))), maks = skala.at(-1), x = m => kiri + (w - kiri - 18) * (m - a) / (b - a), y = v => bawah - (bawah - atas) * v / maks, j = m => `${String(Math.floor(m / 60)).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`;
    const tanda = []; for (let m = Math.ceil(a / 60) * 60; m < b; m += w < 420 ? 120 : 60) if (x(m) > kiri + 8 || m === a) tanda.push(teks(x(m), tinggi - 8, j(m)));
    return bingkai(w, tinggi, label, [...skala.flatMap(v => [garis(kiri, w, y(v)), teks(kiri - 8, y(v) + 4, num(v), "ax", "end")]), ...tanda, ...rows.map(r => beri(kotak(x(r.menit) + .5, y(r.jumlah), x(r.menit + langkah) - x(r.menit) - 1.5, bawah - y(r.jumlah), r.menit >= batas ? lewat : warna("tepat")), `${j(r.menit)} sampai ${j(r.menit + langkah)}`, [`${num(r.jumlah)} hari`])),
      sv("line", { x1: x(shift), x2: x(shift), y1: atas, y2: bawah, class: "shift" })]);
  }
  const ketHari = r => [SL[r.status] + (r.dikoreksi && r.status.startsWith("tanpa") ? ", sudah diajukan" : ""), r.masuk || r.pulang ? `Masuk ${jam(r.masuk)}, pulang ${jam(r.pulang)}` : "", r.telat_menit ? `Telat ${lama(r.telat_menit)}` : "", r.dikoreksi && !r.status.startsWith("tanpa") ? "Pernah diajukan koreksi" : ""];
  function pola(w) {
    const hk = H.hk.slice(w < 560 ? -30 : -60), orang = H.daftar, kiri = Math.min(210, w * .32), rh = 26, atas = 26, lb = (w - kiri) / hk.length, isi = [], peta = new Map(H.semua.map(r => [r.nik + r.tanggal, r])); let lalu = "";
    hk.forEach((t, i) => { const b = t.slice(0, 7); if (b === lalu) return; const x = kiri + i * lb; isi.push(teks(x, 15, lb * 60 < 420 ? bln(b) : blnP(b), "nl", "start")); if (lalu) isi.push(sv("line", { x1: x - 1, x2: x - 1, y1: atas - 4, y2: atas + orang.length * rh, class: "pisah" })); lalu = b; });
    orang.forEach((o, j) => { const y = atas + j * rh, n = Math.floor(kiri / 8.4); isi.push(teks(0, y + 18, o.nama.length > n ? o.nama.slice(0, n - 1) + "…" : o.nama, "nm", "start"));
      hk.forEach((t, i) => { const r = peta.get(o.nik + t), x = kiri + i * lb, tampak = r && !mati["p" + r.status], k = kotak(x, y + 3, Math.max(1, lb - Math.min(2, lb * .2)), rh - 6, tampak ? warna(r.status) : "var(--s-kosong)", Math.min(3, lb / 4)); if (r) beri(k, o.nama, [`${hari(t)} ${tgl(t)}: ${ketHari(r)[0]}`, ...ketHari(r).slice(1)]); isi.push(k); if (tampak && r.dikoreksi && lb >= 6) isi.push(sv("circle", { cx: x + lb / 2 - 1, cy: y + rh / 2, r: Math.min(2.6, lb / 4), class: "ttk" })); }); });
    return bingkai(w, atas + orang.length * rh + 4, "Status kehadiran tiap anggota tim untuk 60 hari kerja terakhir", isi);
  }
  function setahun(w, nik) {
    const baris = H.harian.filter(r => r.nik === nik), peta = new Map(baris.map(r => [r.tanggal, r])), awal = Date.parse(tahun + "-01-01T00:00:00Z"), geserAwal = (new Date(awal).getUTCDay() + 6) % 7, minggu = t => Math.floor(((Date.parse(t + "T00:00:00Z") - awal) / 864e5 + geserAwal) / 7), n = Math.max(minggu(H.hkTahun.at(-1)) + 1, 20), c = Math.max(5, Math.min(18, (w - 32) / n)), isi = []; let lalu = "";
    ["Sen", "Rab", "Jum"].forEach((d, i) => isi.push(teks(0, 20 + i * 2 * c + c * .75, d, "ax", "start")));
    for (const t of H.hkTahun) { const b = (hariKe(t) + 6) % 7, x = 32 + minggu(t) * c, r = peta.get(t); if (t.slice(0, 7) !== lalu) { lalu = t.slice(0, 7); isi.push(teks(x, 12, bln(lalu), "ax", "start")); }
      isi.push(beri(kotak(x, 20 + b * c, c - 2, c - 2, r ? warna(r.status) : "var(--s-kosong)", 2), `${hari(t)} ${tgl(t)}`, r ? ketHari(r) : ["Belum bergabung"])); }
    return bingkai(w, c * 5 + 24, `Status tiap hari kerja ${tahun}`, isi);
  }
  const legenda = (butir, kelompok, sasaran) => el("div", butir.map(([k, l, c]) => { const b = tombol([el("i", null, { css: { background: c } }), l], () => { mati[kelompok + k] = !mati[kelompok + k]; b.setAttribute("aria-pressed", String(!mati[kelompok + k])); ulang(sasaran()); }, "cp"); b.setAttribute("aria-pressed", String(!mati[kelompok + k])); return b; }), { className: "cps" });
  const ket = butir => el("ul", butir.map(([l, c]) => el("li", [el("i", null, { css: { background: c } }), l])), { className: "kunci" });
  const LEG = ST.map(([k, l]) => [k, l, warna(k)]);

  // ---- Seluruh tim ----
  const selisih = (kini, lalu, naikBaik, satuan) => { if (kini == null || lalu == null) return ""; const d = Math.round((kini - lalu) * 10) / 10; return d ? el("span", `${d > 0 ? "naik" : "turun"} ${num(Math.abs(d))}${satuan} dari 30 hari sebelumnya`, { className: (d > 0) === naikBaik ? "baik" : "buruk" }) : "sama dengan 30 hari sebelumnya"; };
  const angka = (i, w, label, n, sub) => el("div", [el("div", [bulat(i, w), el("span", label)], { className: "kp" }), el("b", n), el("p", [].concat(sub), { className: "mut" })], { css: { "--w": w } });

  function ringkasan() {
    const r = H.ringkas, t = H.temuan, al = H.alasan[0], lain = Math.max(100 - r.pct_tepat, 0), top = t.top_telat_share;
    const judul = lain < 1 ? "Hampir semua hari kerja tepat waktu dan lengkap" : `Satu dari ${Math.max(2, Math.round(100 / lain))} hari kerja belum tepat waktu atau belum lengkap` + (top >= 50 ? ", dan lebih dari separuh hari telat datang dari satu orang" : "");
    const buka30 = H.tindak.filter(x => x.status !== "tanpa_rekaman").length, ajuan = r.tak_lengkap_30 - buka30;
    const wf = sv("svg", { viewBox: "0 0 218 218", width: 218, role: "img", "aria-label": H.komposisi.map(k => `${k.label} ${k.per100}`).join(", ") }, H.komposisi.flatMap(k => Array(k.per100).fill(k)).map((k, i) => beri(kotak(i % 10 * 22, Math.floor(i / 10) * 22, 19, 19, warna(k.status), 3), k.label, [`${k.per100} dari 100`, `${num(k.hari)} hari`])));
    return bagian("ringkasan", judul, [
      el("p", `Dari ${num(r.hari_orang)} hari kerja anggota tim di ${tahun}, ${pct(r.pct_tepat)} tap masuk paling lambat 08.00 dan ada tap pulangnya. ` + (t.top_telat ? `${t.top_telat_nama} telat ${t.top_telat} hari, ${pct(top)} dari semua hari telat tim; tanpa orang itu, ketepatan tim ${pct(t.pct_tepat_tanpa_top)}. ` : "") + (al ? `Alasan koreksi terbanyak adalah ${al.label.toLowerCase()} (${pct(al.pct)}).` : "")),
      el("div", [
        angka("tepat", warna("tepat"), "Tepat waktu dan lengkap", pct(r.pct_tepat), [`30 hari kerja terakhir ${pct(r.pct_tepat_30)}, `, selisih(r.pct_tepat_30, r.pct_tepat_prev, true, " poin")]),
        angka("telat", warna("telat"), "Hari datang terlambat", num(r.telat), [`Rata-rata ${r.telat_menit_rata} menit. 30 hari kerja terakhir ${r.telat_30} hari, `, selisih(r.telat_30, r.telat_prev, false, " hari")]),
        angka("tap", warna("tanpa_masuk"), "Hari tap belum lengkap", num(r.tak_lengkap), [`Tap masuk saja atau pulang saja. 30 hari kerja terakhir ${r.tak_lengkap_30} hari${ajuan > 0 ? ` (${ajuan} sudah diajukan)` : ""}, `, selisih(r.tak_lengkap_30, r.tak_lengkap_prev, false, " hari")]),
        angka("rekam", warna("tanpa_rekaman"), "Hari tanpa rekaman", num(r.tanpa_rekaman), `Tanpa tap, cuti, maupun izin. 30 hari kerja terakhir ${r.tanpa_rekaman_30} hari.`),
        angka("koreksi", warna("tanpa_pulang"), "Koreksi absen diajukan", num(r.koreksi), `${pct(r.pct_koreksi_lupa)} karena lupa tap. Separuhnya diajukan ${r.jeda_median} hari atau lebih setelah kejadian.`),
        angka("lembur", "var(--act)", "Jam lembur tercatat", num(r.lembur_total), `${num(r.lembur_jam)} jam realisasi dan ${num(r.lembur_rencana_jam)} jam rencana yang belum direalisasi.`)], { className: "kst" }),
      el("div", [wf, el("div", [el("h3", "Dari setiap 100 hari kerja di luar cuti dan izin"), el("ul", H.komposisi.map(k => el("li", [el("i", null, { css: { background: warna(k.status) } }), el("span", k.label), el("b", String(k.per100))]))), catat("Satu kotak satu persen.")])], { className: "kartu wf" })]);
  }
  const ke = nik => { pilih = nik; bulan = ""; gambarProfil(); $("#ab-profil").scrollIntoView({ behavior: halus(), block: "start" }); };
  const namaTombol = (nik, n) => tombol(n, () => ke(nik), "nmr");
  function tindak() {
    const kel = f => { const m = new Map(); for (const x of H.tindak.filter(f)) m.set(x.nik, [...(m.get(x.nik) || []), x]); return [...m.values()].sort((a, b) => b.length - a.length); }, a = kel(x => x.status !== "tanpa_rekaman"), b = kel(x => x.status === "tanpa_rekaman"), c = H.telat30, n = g => g.reduce((t, x) => t + x.length, 0);
    const kolom = (i, w, judul, angka, sub, baris) => el("div", [el("div", [bulat(i, w), el("h3", judul)], { className: "kp" }), el("b", String(angka)), el("p", sub, { className: "mut" }), el("ul", baris.length ? baris.map(([nik, nm, jml, rinci]) => el("li", [namaTombol(nik, nm), el("em", jml), el("small", rinci)])) : [el("li", "Tidak ada.", { className: "mut" })])], { css: { "--w": w } });
    const orang = new Set(H.tindak.map(x => x.nik)).size;
    return bagian("tindak", H.tindak.length || c.length ? `${H.tindak.length ? `${H.tindak.length} hari di ${orang} orang belum lengkap atau tanpa rekaman` : "Semua absen lengkap atau sudah diajukan"}, dan ${c.length ? `${c.length} orang` : "tidak ada yang"} sering telat` : "Tidak ada yang perlu ditindak", [
      el("p", `Hanya 30 hari kerja terakhir${H.hk.length ? `, sampai ${tgl(H.hk.at(-1))}` : ""}. Yang sudah diajukan koreksi, cuti, atau izin tidak ditampilkan.`),
      el("div", [kolom("tap", warna("tanpa_masuk"), "Tap belum lengkap, belum diajukan", n(a), "hari. Dalam kurung: tap yang kurang.", a.map(g => [g[0].nik, g[0].nama, `${g.length} hari`, g.map(x => `${tgl(x.tanggal)} (${x.status === "tanpa_masuk" ? "masuk" : "pulang"})`).join(", ")])),
        kolom("telat", warna("telat"), "Telat 3 kali atau lebih", c.length, "orang. Dihitung dari jam masuk shift.", c.map(x => [x.nik, x.nama, `${x.kali} kali`, `Total ${lama(x.menit)}, paling lama ${lama(x.maks)}`])),
        kolom("rekam", warna("tanpa_rekaman"), "Tidak ada rekaman sama sekali", n(b), "hari kerja tanpa tap, cuti, atau izin.", b.map(g => [g[0].nik, g[0].nama, `${g.length} hari`, g.map(x => `${hari(x.tanggal)} ${tgl(x.tanggal)}`).join(", ")]))], { className: "tiga" })]);
  }
  function langkah() {
    const r = H.ringkas, t = H.temuan;
    const l = [["Setiap hari", "lonceng", "Ingatkan sebelum terlambat", "Kirim pengingat hanya kepada yang belum tap, di pagi hari dan menjelang pulang.", num(r.koreksi_lupa), "koreksi karena lupa tap"], ["Setiap minggu", "kalender", "Batasi waktu pengajuan koreksi", "Usulkan paling lambat 3 hari kerja, agar bukti masih segar dan persetujuan tidak menumpuk.", pct(r.pct_jeda_7), "koreksi diajukan lebih dari seminggu setelah kejadian"], ["Pegawai baru", "orang", "Siapkan akun sejak hari pertama", "Minta HC mengaktifkan akun LinovHR sebelum pegawai masuk.", num(r.koreksi_akun_app), "koreksi karena akun belum aktif atau aplikasi bermasalah"], ["Empat mata", "bicara", "Bicarakan keterlambatan dengan datanya", "Satu percakapan yang membawa angkanya lebih berguna daripada pengingat ke seluruh tim.", pct(t.top_telat_share), t.top_telat ? `hari telat tim datang dari ${t.top_telat_nama}` : "hari telat"], ["Setiap bulan", "lembur", "Cocokkan jam pulang dengan lembur", "Kalau pekerjaannya memang menuntut, ajukan sebagai lembur. Kalau tidak, bagi ulang bebannya.", pct(r.pct_pulang_19), "hari kerja ditutup pukul 19.00 atau lebih"]];
    return el("section", [el("div", [el("h2", "Lima langkah yang paling banyak mengurangi koreksi dan menaikkan ketepatan waktu"), el("ol", l.map(([k, i, j, p, n, s]) => el("li", [el("span", k, { className: "kpn" }), el("h3", [bulat(i, "#FDCB1C"), j]), el("p", p), el("div", [el("b", n), s], { className: "bk" })])))], { className: "in" })], { id: "ab-langkah", className: "ab-pita" });
  }
  function tren() {
    const t = H.temuan, rows = () => H.bulanan.map(r => { const k = ST.filter(([s]) => !mati["b" + s]), tot = k.reduce((n, [s]) => n + r[s], 0) || 1; return { bulan: r.bulan, tetap: true, atas: r.pct_tepat == null ? "" : String(Math.round(r.pct_tepat)), seg: k.map(([s, l]) => [100 * r[s] / tot, warna(s), [`${blnP(r.bulan)} ${tahun}`, [`${l}: ${r[s]} hari (${pct(100 * r[s] / tot)})`, `Tepat dan lengkap: ${pct(r.pct_tepat)}`, `${r.orang} orang, ${num(r.total)} hari kerja`]]]) }; });
    const g = grafik(w => batang(w, { rows: rows(), maks: 100, skala: [0, 25, 50, 75, 100], satuan: "%", tinggi: 320, label: "Bagian hari kerja tim per status, tiap bulan" })), n = H.bulanan.map(b => b.orang);
    return bagian("tren", H.bulanan.length > 1 ? `Ketepatan waktu tertinggi di ${blnP(t.bulan_terbaik)} (${pct(t.pct_terbaik)}), terendah di ${blnP(t.bulan_terendah)} (${pct(t.pct_terendah)}), dan ${blnP(t.bulan_akhir)} ${pct(t.pct_akhir)}` : "Ketepatan waktu per bulan", [el("p", `Tiap batang adalah semua hari kerja anggota tim dalam sebulan, dan angka di atasnya persen tepat dan lengkap.${n[0] !== n.at(-1) ? ` Jumlah orang berubah dari ${n[0]} menjadi ${n.at(-1)}, jadi bandingkan bagiannya.` : ""}`), legenda(LEG, "b", () => g), g]);
  }
  function polaHarian() { const g = grafik(pola, "gp"); return bagian("pola", "Hari demi hari, sampai 60 hari kerja terakhir", [el("p", "Satu kotak satu hari kerja. Titik putih berarti hari itu pernah diajukan koreksi. Arahkan kursor atau ketuk kotak untuk melihat jam tapnya."), legenda(LEG, "p", () => g), el("div", [g], { className: "geser" })]); }
  function koreksi() {
    const r = H.ringkas, a = H.alasan, maks = a[0]?.jumlah || 1, w = k => k === "lupa_absen" ? warna("tanpa_masuk") : /^(akun|aplikasi)/.test(k) ? warna("tanpa_pulang") : warna("tepat"), km = rapi(Math.max(1, ...H.koreksi_bulan.map(x => x.jumlah)));
    return bagian("koreksi", a.length ? `${num(r.koreksi)} koreksi absen, dan ${pct(a[0].pct)} di antaranya karena ${a[0].label.toLowerCase()}` : "Belum ada koreksi absen", !a.length ? [] : [el("div", [
      el("div", [el("h3", "Alasan koreksi"), ...a.map(x => el("div", [el("span", x.label), el("div", [el("i", null, { css: { width: 100 * x.jumlah / maks + "%", background: w(x.alasan) } })]), el("em", `${x.jumlah} (${pct(x.pct)})`)], { className: "bar" })), catat("Kategori dibaca dari keterangan yang ditulis pegawai. Isi keterangannya tidak ditampilkan karena bisa memuat urusan pribadi atau kesehatan.")]),
      el("div", [el("h3", "Koreksi per bulan"), ket([["Lupa tap", warna("tanpa_masuk")], ["Alasan lain", warna("tepat")]]), grafik(wd => batang(wd, { rows: H.koreksi_bulan.map(x => ({ bulan: x.bulan, atas: String(x.jumlah), seg: [[x.lupa, warna("tanpa_masuk")], [x.lain, warna("tepat")]], ket: [blnP(x.bulan), [`Lupa tap: ${x.lupa}`, `Alasan lain: ${x.lain}`]] })), maks: km.at(-1), skala: km, label: "Jumlah koreksi absen per bulan" })), catat(`Separuh koreksi diajukan ${r.jeda_median} hari atau lebih setelah hari yang dikoreksi, dan ${pct(r.pct_jeda_7)} lebih dari 7 hari.`)])], { className: "dua" })]);
  }
  const KL = [["Realisasi", "var(--act)"], ["Rencana belum direalisasi", "var(--redup)"]];
  function lembur() {
    const r = H.ringkas, km = rapi(Math.max(1, ...H.lembur_bulan.map(x => x.realisasi + x.rencana))), o = H.orang.filter(x => x.lembur_total > 0).sort((a, b) => b.lembur_total - a.lembur_total), maks = o[0]?.lembur_total || 1;
    return bagian("lembur", `Tim biasanya tap masuk ${jam(r.masuk_median)} dan pulang ${jam(r.pulang_median)}, dan ${pct(r.pct_pulang_19)} hari kerja ditutup pukul 19.00 atau lebih`, [el("div", [
      el("div", [el("h3", "Jam tap masuk"), grafik(w => sebaran(w, H.masuk, 10, 480, 480, warna("telat"), "Sebaran jam tap masuk per 10 menit")), catat("Per 10 menit. Garis putus-putus adalah jam masuk shift 08.00.")]),
      el("div", [el("h3", "Jam tap pulang"), grafik(w => sebaran(w, H.pulang, 30, 1020, 1140, warna("tanpa_pulang"), "Sebaran jam tap pulang per 30 menit")), catat("Per 30 menit. Garis putus-putus adalah jam pulang shift 17.00.")]),
      ...(o.length ? [el("div", [el("h3", "Jam lembur per bulan"), ket(KL), grafik(w => batang(w, { rows: H.lembur_bulan.map(x => ({ bulan: x.bulan, atas: num(Math.round(x.realisasi + x.rencana)), seg: [[x.realisasi, KL[0][1]], [x.rencana, KL[1][1]]], ket: [blnP(x.bulan), [`Realisasi: ${num(x.realisasi)} jam`, `Rencana belum direalisasi: ${num(x.rencana)} jam`]] })), maks: km.at(-1), skala: km, label: "Jam lembur per bulan" })), catat("Rencana adalah surat lembur yang disetujui tetapi belum direalisasi, sehingga belum dihitung dibayar.")]),
        el("div", [el("h3", "Jam lembur per orang"), el("div", [el("table", [el("thead", [el("tr", ["Nama", "Realisasi", "Rencana", "Total"].map((h, i) => el("th", h, { className: i ? "n" : "", scope: "col" })))]), el("tbody", o.map(x => el("tr", [el("td", [el("b", x.nama), el("span", [el("i", null, { css: { width: 100 * x.lembur_realisasi / maks + "%", background: KL[0][1] } }), el("i", null, { css: { width: 100 * x.lembur_rencana / maks + "%", background: KL[1][1] } })], { className: "pc" })]), el("td", num(x.lembur_realisasi), { className: "n" }), el("td", num(x.lembur_rencana), { className: "n" }), el("td", [el("b", num(x.lembur_total))], { className: "n" })])))], { className: "rt" })], { className: "geser" })])] : [])], { className: "dua" })]);
  }
  function cuti() {
    const c = H.cuti_jenis, tot = c.reduce((t, x) => t + x.hari, 0), sakit = c.filter(x => /sakit/i.test(x.jenis) && !/keluarga/i.test(x.jenis)).reduce((t, x) => t + x.hari, 0);
    return bagian("cuti", c.length ? `Cuti dan izin tercatat ${num(tot)} hari${sakit ? `, dan ${num(sakit)} hari di antaranya cuti sakit` : ""}` : "Belum ada cuti atau izin", !c.length ? [] : [el("div", [el("table", [el("thead", [el("tr", ["Kelompok", "Jenis", "Pengajuan", "Hari", "Orang"].map((h, i) => el("th", h, { className: i > 1 ? "n" : "", scope: "col" })))]), el("tbody", c.map(x => el("tr", [el("td", x.kelompok), el("td", x.jenis), ...[x.kali, x.hari, x.orang].map(v => el("td", num(v), { className: "n" }))])))], { className: "rt" })], { className: "kartu geser" })]);
  }
  const KOLOM = [["nama", "Nama"], ["hari", "Hari kerja"], ["pct_tepat", "Tepat dan lengkap"], ["telat", "Telat", "hari"], ["rata_telat", "Rata telat", "menit"], ["tak_lengkap", "Tap belum lengkap"], ["tanpa_rekaman", "Tanpa rekaman"], ["koreksi", "Koreksi"], ["cuti", "Cuti"], ["izin", "Izin"], ["lembur_total", "Lembur", "jam"], ["pulang_median", "Pulang biasanya"]];
  function tabelOrang() {
    const badan = el("tbody"), kepala = el("tr"), t = H.temuan;
    const isi = () => {
      kepala.replaceChildren(...KOLOM.map(([k, j, s]) => el("th", [tombol(j, () => { urut = { k, arah: urut.k === k ? -urut.arah : k === "nama" || k === "pct_tepat" ? 1 : -1 }; isi(); kepala.querySelector(`[data-k=${k}]`).focus(); }, "", { "data-k": k }), s ? el("small", s) : ""], { scope: "col", className: k === "nama" || k === "pct_tepat" ? "" : "n", data: { "aria-sort": urut.k === k ? urut.arah > 0 ? "ascending" : "descending" : null } })));
      badan.replaceChildren(...H.orang.slice().sort((a, b) => { const x = a[urut.k], y = b[urut.k]; return x === y ? a.nama.localeCompare(b.nama) : (x == null ? 1 : y == null ? -1 : x < y ? -1 : 1) * urut.arah; }).map(r => el("tr", [el("td", [namaTombol(r.nik, r.nama), el("small", r.jabatan)]), el("td", num(r.hari), { className: "n" }), el("td", [el("b", pct(r.pct_tepat)), el("span", [el("i", null, { css: { width: (r.pct_tepat || 0) + "%", background: warna(r.pct_tepat < 80 ? "telat" : "tepat") } })], { className: "pc" })]), ...[r.telat, r.rata_telat || "–", r.tak_lengkap, r.tanpa_rekaman, r.koreksi, r.cuti, r.izin, num(r.lembur_total), jam(r.pulang_median)].map(v => el("td", String(v), { className: "n" + (v === 0 || v === "0" || v === "–" ? " nol" : "") }))])));
    }; isi();
    return bagian("orang", `${t.orang_100 ? `${t.orang_100} orang selalu tepat dan lengkap` : "Belum ada yang selalu tepat dan lengkap"}, ${t.orang_bawah80 ? `${t.orang_bawah80} orang` : "tidak ada yang"} di bawah 80%`, [el("p", "Tekan judul kolom untuk mengurutkan, atau nama untuk membuka profilnya. Hari kerja dihitung sejak tap pertama orang itu."), el("div", [el("table", [el("thead", [kepala]), badan], { className: "rt ro" })], { className: "kartu geser" })]);
  }

  // ---- Profil satu orang: setahun, per bulan, dan jam setiap hari ----
  function profil(o, sendiri) {
    const r = H.orang.find(x => x.nik === o.nik), siapa = sendiri ? "Anda" : o.nama, tim = sendiri && data.tim ? Hitung(data, data.orang.filter(x => !x.kepala), tahun, hariIni()).ringkas : H.ringkas, perlu = H.semua.filter(x => x.nik === o.nik && !x.dikoreksi && x.status.startsWith("tanpa") && x.tanggal >= (H.hk.slice(-30)[0] || "")).reverse(), isi = [];
    if (r) {
      const rata = data.tim ? `, ${r.pct_tepat >= tim.pct_tepat ? "di atas" : "di bawah"} rata-rata tim (${pct(tim.pct_tepat)})` : "";
      isi.push(el("p", `${siapa} tepat waktu dan lengkap di ${pct(r.pct_tepat)} hari kerja sejak ${tgl(r.mulai)} ${tahun}${rata}. ${r.telat ? `Telat ${r.telat} hari, rata-rata ${r.rata_telat} menit${r.telat_30 ? `, ${r.telat_30} di antaranya dalam 30 hari kerja terakhir` : ""}.` : "Tidak pernah telat."}${r.koreksi ? ` Mengajukan ${r.koreksi} koreksi, ${r.koreksi_lupa} karena lupa tap.` : ""}`));
      const b = [[pct(r.pct_tepat), "Tepat dan lengkap"], [`${r.telat} hari`, "Telat"], [`${r.tak_lengkap} hari`, "Tap belum lengkap"], [`${r.tanpa_rekaman} hari`, "Tanpa rekaman"], [`${r.cuti} dan ${r.izin} hari`, "Cuti dan izin"], [`${jam(r.masuk_median)} dan ${jam(r.pulang_median)}`, "Masuk dan pulang biasanya"]]; if (!o.kepala) b.push([`${r.koreksi} kali`, "Koreksi"], [`${num(r.lembur_total)} jam`, "Lembur"]);
      isi.push(el("dl", b.map(([n, t]) => el("div", [el("dt", t), el("dd", n)])), { className: "ab-angka" + (b.length === 6 ? " enam" : "") }));
    } else isi.push(el("p", `Belum ada hari kerja yang tercatat di ${tahun}.`));
    isi.push(perlu.length ? el("div", [el("h3", `${sendiri ? "Perlu Anda ajukan" : "Belum diajukan"}, 30 hari kerja terakhir`), el("ul", perlu.map(x => el("li", [el("i", null, { css: { background: warna(x.status) } }), el("b", panjang(x.tanggal)), el("span", SL[x.status].toLowerCase())])), { className: "ab-perlu" }), sendiri ? el("p", [el("a", "Ajukan koreksi di LinovHR", { href: LINOV, target: "_blank", rel: "noopener noreferrer", className: "btn" })]) : null], { className: "ab-kel" }) : H.hk.length ? el("p", "30 hari kerja terakhir lengkap atau sudah diajukan.", { className: "ab-beres" }) : null);
    if (r) {
      const perBulan = [...new Set(H.harian.filter(x => x.nik === o.nik).map(x => x.bulan))].map(b => { const a = H.harian.filter(x => x.nik === o.nik && x.bulan === b && x.status !== "cuti" && x.status !== "izin"), v = a.length ? 100 * a.filter(x => x.status === "tepat").length / a.length : 0; return { bulan: b, atas: a.length ? String(Math.round(v)) : "", seg: [[v, warna(v < 80 ? "telat" : "tepat")]], ket: [blnP(b), [a.length ? `${pct(v)} dari ${a.length} hari kerja` : "Cuti atau izin sebulan penuh"]] }; });
      isi.push(el("div", [el("div", [el("h3", `Setiap hari kerja ${tahun}`), el("div", [grafik(w => setahun(w, o.nik), "gt")], { className: "geser" }), ket(LEG.map(([, l, c]) => [l, c]))]), el("div", [el("h3", "Tepat dan lengkap per bulan"), grafik(w => batang(w, { rows: perBulan, maks: 100, skala: [0, 50, 100], satuan: "%", tinggi: 180, label: "Persen tepat dan lengkap per bulan" }))])], { className: "dua satu-kolom" }));
    }
    isi.push(kalender(o)); return isi;
  }
  function kalender(o) {
    const peta = new Map(o.hari.map(h => [h.t, h])), status = new Map(H.semua.filter(r => r.nik === o.nik).map(r => [r.tanggal, r])), libur = new Set(data.libur), kini = hariIni(), ada = o.hari.filter(h => h.t.startsWith(tahun)).at(-1)?.t || tahun + "-01", tutup = tahun === kini.slice(0, 4) ? kini.slice(0, 7) : tahun + "-12"; if (!bulan || !bulan.startsWith(tahun)) bulan = ada.slice(0, 7);
    const isi = el("div", null, { className: "ab-kel" });
    const gambar = () => {
      const n = new Date(Date.UTC(+bulan.slice(0, 4), +bulan.slice(5), 0)).getUTCDate(), depan = (hariKe(bulan + "-01") + 6) % 7;
      const arah = (d, label, t) => { const b = tombol(t, () => { bulan = geser(bulan, d); gambar(); isi.querySelectorAll(".ab-arah")[d < 0 ? 0 : 1].focus(); }, "ab-arah", { "aria-label": label }); b.disabled = d < 0 ? bulan <= tahun + "-01" : bulan >= tutup; return b; };
      const sel = i => { const t = `${bulan}-${String(i + 1).padStart(2, "0")}`, h = peta.get(t), r = status.get(t), merah = libur.has(t) || hariKe(t) % 6 === 0, kata = r ? r.status : h?.x ? "libur" : "", tulis = h && (h.m || h.k) ? el("span", [el("span", jam(h.m)), el("span", jam(h.k))], { className: "jam" }) : el("span", r ? { cuti: "Cuti", izin: "Izin", tanpa_rekaman: "Kosong" }[r.status] || "" : libur.has(t) ? "Libur" : "", { className: "jam" });
        const rinci = r ? ketHari(r).filter(Boolean) : h?.s === "J" ? ["Masih berjalan", h.m ? `Masuk ${jam(h.m)}` : ""] : h?.x ? ["Masuk di hari libur", `Masuk ${jam(h.m)}, pulang ${jam(h.k)}`] : [merah ? "Libur" : "Belum ada catatan"]; if (h?.a) rinci.push(`Pulang ${lama(h.a)} lebih awal`);
        return beri(el("li", [el("b", String(i + 1)), tulis, el("span", `${panjang(t)}: ${rinci.filter(Boolean).join(", ")}`, { className: "sr" })], { className: ["hr", kata && "s-" + kata, r?.dikoreksi && "aju", merah && !h ? "libur" : "", t === kini ? "kini" : "", t > kini ? "nanti" : ""].filter(Boolean).join(" "), css: r ? { "--c": warna(r.status) } : {} }), panjang(t), rinci); };
      isi.replaceChildren(el("div", [el("h3", "Jam masuk dan pulang"), el("div", [arah(-1, "Bulan sebelumnya", "‹"), el("b", `${blnP(bulan)} ${tahun}`, { data: { "aria-live": "polite" } }), arah(1, "Bulan berikutnya", "›")], { className: "ab-bulan" })], { className: "ab-kepala" }), el("div", ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(x => el("span", x)), { className: "ab-pekan", data: { "aria-hidden": "true" } }), el("ol", [...Array.from({ length: depan }, () => el("li", null, { className: "kosongan", data: { "aria-hidden": "true" } })), ...Array.from({ length: n }, (_, i) => sel(i))], { className: "ab-kalender" }));
    }; gambar(); return isi;
  }
  function gambarProfil() {
    const s = $("#ab-profil"); if (!s) return; if (!H.orang.some(o => o.nik === pilih)) pilih = H.orang.slice().sort((a, b) => a.pct_tepat - b.pct_tepat)[0]?.nik; const o = H.daftar.find(x => x.nik === pilih); if (!o) return s.replaceChildren();
    const p = el("select", H.orang.slice().sort((a, b) => a.nama.localeCompare(b.nama)).map(x => el("option", x.nama, { value: x.nik, selected: x.nik === pilih })), { id: "ab-pilih-orang" }); p.addEventListener("change", () => { pilih = p.value; bulan = ""; gambarProfil(); $("#ab-pilih-orang").focus(); });
    s.replaceChildren(el("div", [el("div", [el("h2", o.nama), el("p", o.jabatan || "", { className: "mut" })]), el("div", [el("label", ["Pilih orang", p]), tombol([ikon("unduh"), "Rapor PDF"], b => unduh(b, "satu")), tombol("Rapor semua", b => unduh(b, "semua"))], { className: "ab-alat" })], { className: "ab-kepala" }), ...profil(o, false));
  }

  // ---- PDF dibuat di browser; datanya tidak dikirim ke mana pun ----
  async function unduh(b, jenis) {
    const isi = [...b.childNodes]; b.disabled = true; b.textContent = "Menyiapkan PDF…";
    try {
      if (!window.RaporPDF) await new Promise((ok, gagal) => { const s = el("script", null, { src: "absensi-pdf.js" + (document.querySelector("script[src*='absensi.js']")?.src.match(/\?.*/)?.[0] || ""), onload: ok, onerror: gagal }); document.head.append(s); });
      const o = H.orang.find(x => x.nik === pilih), byte = jenis === "tim" ? RaporPDF.tim(H) : RaporPDF.rapor(jenis === "satu" ? [o] : H.orang.slice().sort((x, y) => x.nama.localeCompare(y.nama)), H), u = URL.createObjectURL(new Blob([byte], { type: "application/pdf" }));
      const a = el("a", null, { href: u, download: jenis === "tim" ? `Kehadiran tim ${tahun}.pdf` : `Rapor kehadiran ${tahun}${jenis === "satu" ? " " + o.nama : ""}.pdf` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); b.replaceChildren(...isi);
    } catch (e) { console.error(e); b.textContent = "PDF gagal dibuat. Coba lagi"; }
    b.disabled = false;
  }

  // ---- Siapa di tim yang boleh melihat absensinya sendiri ----
  let buka = false;
  function akses() {
    const d = data, k = el("details", null, { className: "lipat ab-akses", open: buka }), nama = a => d.orang.find(x => x.nik === a.nik)?.nama || a.nik;
    const gambar = (teksKabar = "") => {
      const kabar = el("p", teksKabar, { className: "ab-kabar", data: { role: "status" } }), sisa = d.akses.filter(a => !a.boleh && a.pasti);
      const simpan = async (a, boleh) => { await Akses.minta("aturAbsensi", { nik: a.nik, id: a.id, nama: nama(a), boleh }); a.boleh = boleh; a.pasti = true; a.email ||= a.nik + "@transjakarta.co.id"; };
      const kerja = async (b, f, t) => { b.disabled = true; kabar.textContent = "Menyimpan…"; try { await f(kabar); gambar(t); } catch (e) { console.error(e); kabar.textContent = "Belum tersimpan. Coba lagi."; b.disabled = false; } };
      k.replaceChildren(el("summary", `Akses anggota tim (${d.akses.filter(a => a.boleh).length} dari ${d.akses.length})`), el("p", "Setiap orang hanya melihat absensinya sendiri. Mereka masuk ke portal dengan akun Microsoft 365 NIK@transjakarta.co.id.", { className: "mut" }),
        ...(sisa.length > 1 ? [tombol(`Beri akses ke ${sisa.length} orang`, b => kerja(b, async q => { for (const [i, a] of sisa.entries()) { q.textContent = `Menyimpan ${i + 1} dari ${sisa.length}…`; await simpan(a, true); } }, `${sisa.length} orang sekarang bisa melihat absensinya sendiri.`))] : []), kabar,
        el("ul", d.akses.map(a => el("li", [el("div", [el("b", nama(a)), el("span", a.boleh ? a.email : a.pasti ? "Belum punya akses" : `Mungkin sama dengan ${a.email} yang sudah terdaftar di portal`)]), tombol(a.boleh ? "Cabut" : a.pasti ? "Beri akses" : "Ya, beri akses", b => kerja(b, () => simpan(a, !a.boleh), a.boleh ? `Akses ${nama(a)} dicabut.` : `${nama(a)} sekarang bisa melihat absensinya sendiri.`), a.boleh ? "teks" : "btn g")])), { className: "kartu" }));
    }; gambar(); k.addEventListener("toggle", () => { buka = k.open; }); return k;
  }
  const cara = () => el("details", [el("summary", "Cara membaca dan batas data"), el("ul", [
    "Hari kerja adalah Senin sampai Jumat yang tercatat ada kehadiran tim, paling sedikit 4 orang tap. Libur nasional, cuti bersama, dan 17 Agustus tidak dihitung. Hari ini baru dihitung besok.",
    "Tepat waktu dan lengkap berarti tap masuk paling lambat jam shift dan ada tap pulang. Persentasenya dari hari kerja di luar cuti dan izin.",
    "Koreksi yang sudah disetujui sudah tercermin di jam hadir LinovHR. Koreksi yang ditolak tidak dihitung.",
    "Data diambil otomatis dari LinovHR: bulan berjalan sekitar tiap 30 menit pada pukul 06.00 sampai 21.00, bulan sebelumnya tiap 2 jam, dan bulan yang lebih lama seminggu sekali.",
    ...(data.tim ? ["Anggota yang sudah pindah tidak ikut dihitung. Koreksi dan lembur Anda sendiri tidak tersedia di menu atasan LinovHR."] : [])].map(t => el("li", t)))], { className: "lipat ab-cara" });

  // ---- Susunan halaman ----
  function kabarData() {
    const d = data, jamnya = new Date(d.waktu).toLocaleString("id-ID", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }), isi = [];
    if (d.tertunda) isi.push(el("div", [el("p", d.tertunda === "LINOV_TOKEN" ? `Akses ke LinovHR sudah habis masa berlakunya. Yang tampil adalah data per ${jamnya} WIB.${d.tim ? " Buka LinovHR di Chrome, lalu tekan bookmark Token LinovHR." : ""}` : `LinovHR belum bisa dihubungi. Yang tampil adalah data per ${jamnya} WIB.`)], { className: "tunda" }));
    const kurang = (d.kurang || []).filter(b => b.startsWith(tahun)); if (kurang.length) isi.push(el("div", [el("p", `Data ${kurang.map(blnP).join(", ")} masih diambil dari LinovHR, jadi angka ${tahun} belum lengkap.`)], { className: "tunda" }));
    return [el("p", `LinovHR, diperbarui otomatis ${jamnya} WIB`, { className: "ab-waktu" }), isi];
  }
  const NAV = [["ringkasan", "Ringkasan"], ["tindak", "Perlu ditindak"], ["langkah", "Langkah"], ["tren", "Tren"], ["pola", "Pola harian"], ["koreksi", "Koreksi"], ["lembur", "Jam kerja dan lembur"], ["cuti", "Cuti dan izin"], ["orang", "Per orang"], ["profil", "Profil"]];
  let pantau;
  function navigasi() {
    const n = el("nav", [el("div", NAV.map(([k, t]) => tombol(t, () => $("#ab-" + k).scrollIntoView({ behavior: halus(), block: "start" }), "", { "data-ke": k })), { className: "in" })], { className: "ab-nav", data: { "aria-label": "Bagian rekap" } });
    pantau?.disconnect(); pantau = new IntersectionObserver(a => { for (const e of a) if (e.isIntersecting) for (const b of n.querySelectorAll("button")) { const s = "ab-" + b.dataset.ke === e.target.id; b.setAttribute("aria-current", String(s)); if (s) b.parentNode.scrollTo({ left: b.offsetLeft - 60, behavior: halus() }); } }, { rootMargin: "-25% 0px -70% 0px" });
    queueMicrotask(() => { for (const [k] of NAV) { const e = $("#ab-" + k); if (e) pantau.observe(e); } }); return n;
  }
  function gambar() {
    const d = data, kini = hariIni(), semuaTahun = [...new Set(d.orang.flatMap(o => o.hari.map(h => h.t.slice(0, 4))))].sort(), sendiri = d.orang.find(o => o.nik === d.saya), tim = d.orang.filter(o => !o.kepala);
    // Di awal tahun, tahun lalu tetap ditampilkan dulu sampai ada 20 hari kerja baru.
    if (!semuaTahun.includes(tahun)) { const n = new Set(d.orang.flatMap(o => o.hari.filter(h => h.t.startsWith(kini.slice(0, 4)) && !h.x && h.s !== "J").map(h => h.t))).size; tahun = n < 20 && semuaTahun.length > 1 ? semuaTahun.at(-2) : semuaTahun.at(-1) || kini.slice(0, 4); }
    const diTim = d.tim && lihat === "tim", orang = diTim ? tim : sendiri ? [sendiri] : []; H = Object.assign(Hitung(d, orang, tahun, kini), { daftar: orang }); H.daftar = orang.filter(o => H.semua.some(r => r.nik === o.nik));
    const seg = (butir, nilai, kerja, label) => el("div", butir.map(([k, t]) => { const b = tombol(t, () => kerja(k), ""); b.setAttribute("aria-pressed", String(k === nilai)); return b; }), { className: "ab-pilih", data: { role: "group", "aria-label": label } }), [waktu, kabar] = kabarData();
    $("#absensi-alat").replaceChildren(...(d.tim ? [seg([["tim", "Tim saya"], ["saya", "Absensi saya"]], lihat, k => { lihat = k; bulan = ""; gambar(); }, "Lingkup")] : []), ...(semuaTahun.length > 1 ? [seg(semuaTahun.map(t => [t, t]), tahun, t => { tahun = t; bulan = ""; gambar(); }, "Tahun")] : []), ...(diTim && H.ringkas.hari_orang ? [tombol([ikon("unduh"), "Unduh PDF"], b => unduh(b, "tim"), "btn ab-pdf")] : []));
    $("#absensi-info").replaceChildren(waktu); daftarGrafik.clear(); ukur.disconnect(); pantau?.disconnect();
    const dlm = (...x) => el("div", x.flat(), { className: "in ab-in" });
    if (diTim && H.ringkas.hari_orang) { wadah().replaceChildren(navigasi(), dlm(kabar, ringkasan(), tindak()), langkah(), dlm(tren(), polaHarian(), koreksi(), lembur(), cuti(), tabelOrang(), el("section", null, { id: "ab-profil", className: "ab-bg kartu ab-profil" }), akses(), cara())); gambarProfil(); }
    else if (diTim) wadah().replaceChildren(dlm(kabar, el("p", `Belum ada hari kerja yang selesai di ${tahun}.`, { className: "ab-beres" }), akses()));
    else wadah().replaceChildren(dlm(kabar, sendiri ? el("section", [el("h2", `Kehadiran ${d.tim ? "saya" : "Anda"} ${tahun}`), ...profil(sendiri, true)], { className: "ab-bg ab-profil sendiri" }) : el("p", "Belum ada catatan absensi Anda. Kalau seharusnya ada, hubungi pengelola portal.", { className: "ab-beres" }), cara()));
    pasangTip(wadah());
  }

  const GALAT = { NIK_KOSONG: ["NIK Anda belum dihubungkan", "Minta pengelola portal menghubungkannya dari halaman Rekap absensi."], LINOV: ["LinovHR belum bisa dihubungi", "Coba lagi beberapa menit lagi."], LINOV_TOKEN: ["Akses ke LinovHR perlu diperbarui", "Pengelola perlu membuka LinovHR di Chrome, lalu menekan bookmark Token LinovHR."], BATAS: ["Terlalu sering dimuat", "Coba lagi satu jam lagi."] };
  const ambil = () => sedang ||= Akses.minta("absensi", {}).then(d => { const baru = !data || d.waktu !== data.waktu || d.tertunda !== data.tertunda; data = d; waktuMuat = Date.now(); return baru; }).finally(() => { sedang = null; });

  async function muat() {
    const ini = ++giliran; terbuka = true;
    // Yang sudah ada di tab langsung tampil, lalu diperbarui di belakang layar.
    if (data) { gambar(); if (Date.now() - waktuMuat < 6e5) return; }
    const ada = Boolean(data);
    try { const baru = await ambil(); if (ini === giliran && terbuka && (baru || !ada)) gambar(); }
    catch (e) {
      if (ini !== giliran || ada) return console.error(e);
      if (!GALAT[e.message] && /^(TIDAK_|LOGIN)/.test(e.message)) { wadah().replaceChildren(); throw e; }
      console.error(e); const [j, t] = GALAT[e.message] || ["Data absensi belum bisa dimuat", "Periksa koneksi, lalu coba lagi."];
      wadah().replaceChildren(el("div", [el("div", [el("h3", j), el("p", t), tombol("Coba lagi", b => { b.disabled = true; b.textContent = "Memuat…"; muat(); }, "btn")], { className: "pesan", data: { role: "alert" } })], { className: "in ab-in" }));
    }
  }
  // siapkan: dipanggil begitu izinnya diketahui, supaya data sudah ada saat menunya dibuka.
  window.Absensi = { buka: muat, adaData: () => Boolean(data), siapkan: () => { if (!data && !sedang) ambil().catch(() => {}); } };
})();
