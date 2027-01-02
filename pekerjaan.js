// Monitoring pekerjaan: pemantauan proyek, KPI, dan anggaran.
// Datanya dari script Google sesuai izin orangnya dan hanya ada di memori tab. Bagian rupiah tidak dikirim tanpa izin Anggaran.
(() => {
  const ASAL = document.currentScript?.src || location.href, $ = s => document.querySelector(s), BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) k in e ? e[k] = sifat[k] : e.setAttribute(k, sifat[k]); return e; };
  const gaya = (e, o) => { for (const k in o) e.style.setProperty(k, o[k]); return e; };
  const kartu = (...isi) => el("section", isi, "pk-bg");

  const tip = (e, teks) => { e.dataset.tip = teks; return e; };
  const svg = (isi, lebar, tinggi) => { const d = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lebar} ${tinggi}" preserveAspectRatio="none" aria-hidden="true">${isi}</svg>`, "image/svg+xml"); return document.importNode(d.documentElement, true); };
  const kunciWarna = isi => el("ul", isi.map(([k, n]) => el("li", [el("i", null, k), n])), "pk-kunci");

  // ---- angka dan tanggal
  const des = (n, d = 1) => n.toLocaleString("id-ID", { maximumFractionDigits: d });
  const rp = n => n >= 1e9 ? `Rp${(n / 1e9).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M` : n >= 1e6 ? `Rp${des(n / 1e6, n < 1e7 ? 1 : 0)} jt` : `Rp${des(n, 0)}`;
  const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  const hari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const tgl = t => `${+t.slice(8, 10)} ${BLN[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}`;
  const bln = t => `${BLN[+t.slice(5, 7) - 1]} ${t.slice(0, 4)}`;
  const akhirBulan = t => new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7), 0)).toISOString().slice(0, 10);
  const lama = n => n < 60 ? `${n} hari` : `${Math.round(n / 30.4)} bulan`;

  // ---- status dihitung dari tanggal hari ini, bukan ditulis tangan
  const STATUS = {
    cek: ["Perlu dipastikan", "Tanggalnya sudah lewat"], jalan: ["Berjalan", "Dalam masa kontrak"],
    mulai: ["Waktunya dimulai", "Menurut RKA, kontraknya belum tercatat"], rencana: ["Rencana", "Belum waktunya dimulai"], pelihara: ["Masa pemeliharaan", "Menunggu BAST 2"], beres: ["Selesai", "Menurut catatan PIC"]
  };
  function nilai(p, kini) {
    const k = p.kt, r = p.rc, x = data?.perkembangan[kunci(p)];
    // Perkembangan yang ditulis PIC di portal didahulukan dari Excel. Tanggal yang terlewat tetap perlu dipastikan.
    if (x) {
      const h = x.t ? hari(x.t, kini) : -9e3, n = x.n == null ? "" : `, progres ${des(x.n, 0)}%`, sisa = x.t ? `, ${lama(-h)} lagi` : "";
      if (x.s === "selesai") return ["beres", x.t ? `Selesai ${tgl(x.t)}` : "Selesai", -9e3];
      if (x.s === "hambat") return ["cek", "Terhambat" + (x.h ? `: ${x.h}` : "") + n, Math.max(0, h)];
      if (h > 0) return ["cek", `Target ${tgl(x.t)} sudah lewat${n}`, h];
      if (x.s === "pelihara") return ["pelihara", x.t ? `BAST 2 ${tgl(x.t)}${sisa}` : "Masa pemeliharaan", h];
      return [x.s === "jalan" ? "jalan" : "rencana", (x.t ? `Target selesai ${tgl(x.t)}${sisa}` : "Target selesai belum diisi") + n, h];
    }
    if (k) {
      if (k.b1 && !k.b2) return ["cek", `BAST 1 ${tgl(k.b1)}, tanggal BAST 2 belum tercatat`, hari(k.b1, kini)];
      if (k.b1) return k.b2 < kini ? ["cek", `BAST 2 jatuh tempo ${tgl(k.b2)}`, hari(k.b2, kini)] : ["pelihara", `BAST 2 ${tgl(k.b2)}, ${lama(hari(kini, k.b2))} lagi`, -hari(kini, k.b2)];
      if (k.s < kini) return ["cek", `Pelaksanaan berakhir ${tgl(k.s)}, BAST 1 belum tercatat`, hari(k.s, kini)];
      return ["jalan", `Selesai ${tgl(k.s)}, ${lama(hari(kini, k.s))} lagi`, -hari(kini, k.s)];
    }
    if (!r) return ["rencana", p.c || "Jadwal belum tercatat", -9e3];
    const bayar = r[3], rentang = r[0] === r[1] ? bln(r[0]) : `${BLN[+r[0].slice(5) - 1]}${r[0].slice(0, 4) === r[1].slice(0, 4) ? "" : " " + r[0].slice(0, 4)}–${bln(r[1])}`;
    if (bayar) return ["rencana", (p.c ? p.c + ". " : "") + `Rencana bayar ${rentang}`, -hari(kini, r[0] + "-01")];
    if (akhirBulan(r[1]) < kini) return ["cek", `${p.tb ? "Jadwal" : "Jadwal RKA"} ${rentang} lewat, kontrak belum tercatat`, hari(akhirBulan(r[1]), kini)];
    return [r[0] + "-01" <= kini ? "mulai" : "rencana", r[2] || `${p.tb ? "Jadwal" : "Jadwal RKA"} ${rentang}`, -hari(kini, r[0] + "-01")];
  }
  const tanda = s => el("span", [el("i"), STATUS[s][0]], "pk-st s-" + s);

  // ---- keadaan halaman
  let bukaLagi = "", janji = null, data = null, tab = "proyek", th = "2026", dept = "Pengembangan Prasarana", bagian = "", kelUang = "", semuaKerja = false;
  const saring = { s: "", g: "", d: "", q: "" };

  const buka64 = async t => JSON.parse(await new Response(new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  const ambil = () => janji ||= Akses.minta("pekerjaan").then(async h => (data = susunDaftar(await buka64(h.umum), h.anggaran ? await buka64(h.anggaran) : null, h))).catch(e => { janji = null; throw e; });

  // Daftar dari RKA digabung dengan pekerjaan yang ditambahkan di portal. Yang diarsipkan dipisahkan dari semua hitungan.
  const KOSONG = { tambahan: [], arsip: [], usulan: [], pic: [], orang: [], kelola: false };
  function susunDaftar(umum, uang, h) {
    const d = { ...KOSONG, ...h.daftar }, semua = umum.proyek.map(p => ({ ...p })), arsip = new Map(d.arsip.map(a => [a.id, a]));
    for (const x of d.tambahan) {
      const rc = x.m ? [x.m, x.e, "", 0] : undefined, p = x.k && semua.find(p => p.k === x.k), v = { id: x.id, tb: x, n: x.n, g: x.g, j: x.j };
      if (p) Object.assign(p, v, p.kt || p.rc ? {} : { rc }); else semua.push({ k: "", d: x.d, t: x.t, rc, ...v });
    }
    for (const p of semua) p.ar = arsip.get(kunci(p));
    return { ...umum, proyek: semua.filter(p => !p.ar), arsip: semua.filter(p => p.ar), daftar: d, mentah: { umum, uang }, waktu: h.waktu, perkembangan: h.perkembangan || {}, uang };
  }

  // Formulirnya baru dimuat saat dipakai, supaya halaman tetap ringan untuk yang hanya membaca.
  let muatKelola = null;
  const kabar = (teks, gagal) => { const k = $("#pekerjaan-kabar"); k.textContent = teks; k.className = (teks ? "ada" : "") + (gagal ? " galat" : ""); clearTimeout(kabar.jam); if (teks) kabar.jam = setTimeout(() => kabar(""), 5000); };
  const konteks = () => { const b = p => ({ ...p, kunci: kunci(p) }); return { proyek: data.proyek.map(b), mentah: data.mentah, waktu: data.waktu, ...data.daftar, arsip: data.arsip.map(b), rp, tgl, selesai }; };
  async function selesai(teks, k) { janji = null; try { await Promise.all([ambil(), window.Tugas?.segarkan?.()]); if (k) { Object.assign(saring, { s: "", g: "", d: "", q: "" }); bukaLagi = k; } gambar(); kabar(teks); if (k) document.querySelector(".pk-kerja[open]")?.scrollIntoView({ block: "center" }); } catch (e) { console.error(e); kabar(teks + " Muat ulang halaman untuk melihatnya.", false); } }
  async function kelola(kerja) {
    muatKelola ||= new Promise((ok, gagal) => { const s = el("script", null, "", { src: "kelola-kerja.js" + (new URL(ASAL).search || "") }); s.onload = ok; s.onerror = () => { muatKelola = null; s.remove(); gagal(new Error("MUAT")); }; document.head.append(s); });
    try { await muatKelola; kerja(KelolaKerja, konteks()); } catch (e) { console.error(e); kabar("Formulir belum bisa dibuka. Periksa koneksi, lalu coba lagi.", true); }
  }
  const tekan = (teks, kelas, kerja) => { const b = el("button", teks, kelas, { type: "button" }); b.addEventListener("click", () => kerja(b)); return b; };
  const langsung = async (b, aksi, isi, teks) => { b.disabled = true; try { await Akses.minta(aksi, isi); await selesai(teks); } catch (e) { console.error(e); kabar("Belum tersimpan. Muat ulang halaman, lalu coba lagi.", true); b.disabled = false; } };

  // ---- garis waktu 2027
  const TAHUN = 2027, A = Date.UTC(TAHUN, 0, 1), L = Date.UTC(TAHUN + 1, 0, 1) - A;
  const pos = t => Math.max(0, Math.min(100, (Date.parse(t) - A) / L * 100));
  function batang(p, s, kini) {
    const w = el("div", null, "pk-gr"), k = p.kt, r = p.rc;
    const bar = (a, b, kelas, judul) => { const x = pos(a), y = pos(b); if (y - x > .1) w.append(gaya(el("i", null, kelas, { title: judul }), { left: x + "%", width: Math.max(y - x, 1) + "%" })); };
    if (k) { bar(k.m, k.s, "b-jalan", `Pelaksanaan ${tgl(k.m)}–${tgl(k.s)}`); if (k.b2) bar(k.b1 || k.s, k.b2, "b-pelihara", `Pemeliharaan sampai ${tgl(k.b2)}`); }
    else if (r) bar(r[0] + "-01", akhirBulan(r[1]), r[3] ? "b-bayar" : "b-rencana", (r[3] ? "Rencana bayar " : p.tb ? "Jadwal " : "Jadwal RKA ") + bln(r[0]) + "–" + bln(r[1]));
    if (kini >= TAHUN + "-01-01" && kini < TAHUN + 1 + "") w.append(gaya(el("b", null, "kini"), { left: pos(kini) + "%" }));
    return w;
  }

  // Tahap kontrak. Tahap dianggap lewat hanya bila buktinya tercatat; tanggal yang terlewat tanpa catatan ditandai oranye.
  function perjalanan(k, kini) {
    const lewat = t => t && t < kini, tahap = [["Mulai (SPMK)", k.m, lewat(k.m) ? "ok" : ""], ["Akhir pelaksanaan", k.s, k.b1 ? "ok" : lewat(k.s) ? "cek" : ""], ["BAST 1", k.b1, k.b1 ? "ok" : lewat(k.s) ? "cek" : ""], ["BAST 2", k.b2, lewat(k.b2) || (k.b1 && !k.b2) ? "cek" : ""]];
    return el("ol", tahap.map(([n, t, s]) => el("li", [el("i"), el("b", n), el("small", t ? tgl(t) + (n === "BAST 2" && !k.b1 ? " (perkiraan)" : "") : "Belum tercatat"), s === "cek" ? el("small", "Perlu dipastikan", "cek") : ""], s)), "pk-rute");
  }

  function butir(p, kini) {
    const [s, ket] = p.st, d = el("details", null, "pk-kerja"), k = p.kt;
    d.append(el("summary", [el("span", [el("b", p.n), el("small", k ? k.v : { Pengembangan: "Pengembangan Prasarana", Proyek: "Manajemen Proyek" }[p.d])], "nm"), batang(p, s, kini), el("span", [tanda(s), el("small", ket)], "kt")]));
    d.addEventListener("toggle", () => {
      if (!d.open || d.children[1]) return;
      const x = data.perkembangan[kunci(p)], baris = [["Target RKA 2027", p.t], ...window.Tugas?.ringkas(kunci(p)) || [], ["Kendala", x?.h], ["Progres", x?.n != null && des(x.n, 0) + "%"], ["Perkembangan", x?.w && `Diperbarui ${tgl(new Date(Date.parse(x.w) + 7 * 36e5).toISOString())} oleh ${x.oleh}`], ["Jadwal", p.rc && !p.rc[3] ? p.rc[2] : ""],
        ["Departemen", p.d === "Proyek" ? "Manajemen Proyek" : "Pengembangan Prasarana"], ["Kode RKA", p.k ? "RKA27-" + p.k + (p.xr ? " (tidak ada lagi di RKA terbaru)" : "") : p.tb ? "Belum ada di RKA 2027" : "Tidak ada di RKA 2027"], ["Ditambahkan", p.tb && `${tgl(wib(p.tb.w))} oleh ${p.tb.oleh}`], ["Nilai RKA 2027", data.uang && p.k && !p.xr ? rp(data.uang.kerja.find(x => x.k === p.k)?.w || 0) : ""]].filter(x => x[1]);
      if (k) d.append(perjalanan(k, kini));
      d.append(el("dl", baris.map(([a, b]) => el("div", [el("dt", a), el("dd", b)]))));
      const h = data.daftar, aksi = [window.Tugas?.bolehPerbarui?.(kunci(p)) ? tekan("Perbarui perkembangan", "btn", () => Tugas.perbarui(kunci(p))) : "", h.kelola && p.tb ? tekan("Ubah", "teks", () => kelola((K, c) => K.pekerjaan(c, p.tb, "ubah"))) : "",
        h.kelola ? tekan("Arsipkan", "teks", () => kelola((K, c) => K.arsip(c, { ...p, kunci: kunci(p) }))) : h.pic.includes(kunci(p)) ? tekan("Usulkan arsip", "teks", () => kelola((K, c) => K.arsip(c, { ...p, kunci: kunci(p) }, true))) : ""].filter(Boolean);
      if (aksi.length) d.append(el("div", aksi, "pk-ubah"));
    });
    return d;
  }

  const pilihan = (nama, isi, kini, ubah) => { const s = el("select", isi.map(([v, t]) => el("option", t, "", { value: v })), "", { "aria-label": nama }); s.value = kini; s.addEventListener("change", () => ubah(s.value)); return el("label", [el("span", nama), s]); };
  const cari = (kata, nilaiAwal, ubah) => { const i = el("input", null, "", { type: "search", placeholder: kata, "aria-label": kata, value: nilaiAwal, autocomplete: "off" }); i.addEventListener("input", () => ubah(i.value)); return el("label", [el("span", "Cari"), i], "pk-cari"); };

  // ---- usulan dan arsip
  const ALASAN = { batal: "Dibatalkan", tunda: "Ditunda", gabung: "Digabung dengan pekerjaan lain", selesai: "Sudah selesai, tidak perlu dipantau", ganda: "Tercatat dua kali", rka: "Tidak ada lagi di RKA" }, wib = t => new Date(Date.parse(t) + 7 * 36e5).toISOString();
  function usulan() {
    const h = data.daftar, namaDari = k => [...data.proyek, ...data.arsip].find(p => kunci(p) === k)?.n || k, tunggu = h.usulan.filter(u => !u.x), l = h.kelola ? tunggu : h.usulan; if (!l.length) return "";
    return kartu(el("h2", h.kelola ? `${l.length} usulan menunggu keputusan Anda` : "Usulan Anda"), el("ul", l.map(u => {
      const judul = u.k ? `Arsipkan: ${namaDari(u.k)}` : `Tambah: ${u.n}`, ket = [u.k ? ALASAN[u.a] : `${u.g}${u.m ? `, ${bln(u.m)} sampai ${bln(u.e)}` : ""}`, u.c].filter(Boolean).join(". ");
      return el("li", [el("div", [el("b", judul), el("small", ket), el("small", h.kelola ? `Diusulkan ${u.oleh}, ${tgl(wib(u.w))}` : u.x ? `Ditolak: ${u.x}` : `Dikirim ${tgl(wib(u.w))}, menunggu pengelola`)]), el("div", h.kelola ? [
        u.k ? tekan("Setujui", "btn", b => langsung(b, "arsipKerja", { kerja: u.k, alasan: u.a, catatan: u.c, usulan: u.id }, "Pekerjaan diarsipkan.")) : tekan("Periksa dan setujui", "btn", () => kelola((K, c) => K.pekerjaan(c, u, "setuju"))), tekan("Tolak", "teks", () => kelola((K, c) => K.tolak(c, u, judul)))
      ] : tekan(u.x ? "Tutup" : "Tarik usulan", "teks", b => langsung(b, "putusUsulan", { usulan: u.id }, u.x ? "Usulan ditutup." : "Usulan ditarik.")), "aksi")]);
    }), "kartu pk-usul"));
  }
  const arsipan = () => data.arsip.length ? el("details", [el("summary", `Arsip (${data.arsip.length})`), el("ul", data.arsip.map(p => el("li", [el("div", [el("b", p.n), el("small", [ALASAN[p.ar.a], p.ar.c].filter(Boolean).join(". ")), el("small", `${p.g}. Diarsipkan ${tgl(wib(p.ar.w))} oleh ${p.ar.oleh}`)]),
    data.daftar.kelola ? el("div", tekan("Kembalikan", "teks", b => langsung(b, "arsipKerja", { kerja: kunci(p) }, "Pekerjaan kembali ke daftar.")), "aksi") : ""])), "kartu pk-usul")], "pk-cara pk-arsip") : "";

  // ---- Proyek
  function proyek() {
    const kini = hariIni(), semua = data.proyek.map(p => ({ ...p, st: nilai(p, kini) })), jumlah = s => semua.filter(p => p.st[0] === s).length;
    const cek = semua.filter(p => p.st[0] === "cek"), segera = semua.filter(p => ["jalan", "pelihara"].includes(p.st[0]) && p.st[2] > -9e3).sort((a, b) => b.st[2] - a.st[2]).slice(0, 5);
    const wadah = el("div", null, "pk-daftar"), angka = el("div", null, "pk-angka"), atur = el("div", null, "pk-atur"), hitung = el("p", null, "mut", { role: "status" }), urut = Object.keys(STATUS);
    const ubah = (k, v) => { saring[k] = v; isi(); }, kosongkan = () => { Object.assign(saring, { s: "", g: "", d: "", q: "" }); atur.querySelector("input").value = ""; for (const s of atur.querySelectorAll("select")) s.value = ""; isi(); };
    for (const s in STATUS) { if (s === "beres" && !jumlah(s)) continue; const b = el("button", [tanda(s), el("strong", jumlah(s)), el("small", STATUS[s][1])], "", { type: "button" }); b.dataset.s = s; b.addEventListener("click", () => ubah("s", saring.s === s ? "" : s)); angka.append(b); }
    atur.append(cari("Nama pekerjaan atau penyedia", saring.q, v => ubah("q", v)), pilihan("Kelompok", [["", "Semua kelompok"], ...[...new Set(semua.map(p => p.g))].sort().map(g => [g, g])], saring.g, v => ubah("g", v)), pilihan("Departemen", [["", "Semua"], ["Pengembangan", "Pengembangan Prasarana"], ["Proyek", "Manajemen Proyek"]], saring.d, v => ubah("d", v)));
    // Peta kotak: satu kotak satu pekerjaan, sebaris satu kelompok. Kotak hanya jalan pintas; daftar di bawah memuat hal yang sama untuk papan tik.
    const kel = [...semua.reduce((m, p) => m.set(p.g, [...(m.get(p.g) || []), p]), new Map())].sort((a, b) => b[1].length - a[1].length), kotak = new Map();
    const peta = el("div", kel.map(([g, l]) => {
      const b = el("button", [el("b", g), el("small", `${l.length} pekerjaan`)], "", { type: "button", title: "Saring ke kelompok ini" }); b.dataset.g = g;
      b.addEventListener("click", () => { const v = saring.g === g ? "" : g; atur.querySelector("select").value = v; ubah("g", v); });
      return el("div", [b, el("span", [...l].sort((a, b) => urut.indexOf(a.st[0]) - urut.indexOf(b.st[0]) || b.st[2] - a.st[2]).map(p => { const i = tip(el("i", null, "k-" + p.st[0]), `${p.n}\n${STATUS[p.st[0]][0]}. ${p.st[1]}`); kotak.set(i, p); return i; }), "", { "aria-hidden": "true" })]);
    }), "pk-kotak");
    peta.addEventListener("click", e => { const p = kotak.get(e.target); if (!p) return; kosongkan(); const d = letak.get(p); d.closest(".pk-kel").open = d.open = true; d.scrollIntoView({ block: "center" }); d.firstChild.focus({ preventScroll: true }); });
    const letak = new Map();
    function isi() {
      for (const b of angka.children) b.setAttribute("aria-pressed", String(saring.s === b.dataset.s));
      for (const b of peta.querySelectorAll("button")) b.setAttribute("aria-pressed", String(saring.g === b.dataset.g));
      const q = saring.q.trim().toLowerCase(), ada = semua.filter(p => (!saring.s || p.st[0] === saring.s) && (!saring.g || p.g === saring.g) && (!saring.d || p.d === saring.d) && (!q || (p.n + " " + (p.kt?.v || "") + " " + p.k).toLowerCase().includes(q)));
      const cocok = new Set(ada); for (const [i, p] of kotak) i.classList.toggle("redup", !cocok.has(p)); letak.clear();
      const disaring = Boolean(saring.s || saring.g || saring.d || q); hitung.replaceChildren(`${ada.length} dari ${semua.length} pekerjaan`);
      if (disaring) { const b = el("button", "Hapus saringan", "teks", { type: "button" }); b.addEventListener("click", kosongkan); hitung.append(" ", b); }
      const kelompok = Map.groupBy ? Map.groupBy(ada, p => p.g) : ada.reduce((m, p) => m.set(p.g, [...(m.get(p.g) || []), p]), new Map());
      wadah.replaceChildren(...[...kelompok].sort((a, b) => b[1].length - a[1].length).map(([g, l]) => {
        l.sort((a, b) => urut.indexOf(a.st[0]) - urut.indexOf(b.st[0]) || b.st[2] - a.st[2]);
        const perlu = l.filter(p => p.st[0] === "cek").length, d = el("details", [el("summary", [el("h3", g), el("span", `${l.length} pekerjaan` + (perlu ? `, ${perlu} perlu dipastikan` : ""))]), el("div", [el("div", [el("span"), el("span", BLN.map(b => el("i", b))), el("span")], "pk-bulan", { "aria-hidden": "true" }), ...l.map(p => { const b = butir(p, kini); letak.set(p, b); return b; })])], "kartu pk-kel");
        d.open = disaring; return d;
      }));
      if (!ada.length) wadah.append(el("p", "Tidak ada pekerjaan yang cocok.", "kartu kosong"));
      if (bukaLagi) { for (const [p, d] of letak) if (kunci(p) === bukaLagi) d.closest(".pk-kel").open = d.open = true; bukaLagi = ""; }
    }
    isi();
    const terlama = Math.max(1, ...cek.map(p => p.st[2])); cek.sort((a, b) => b.st[2] - a.st[2]);
    const lewat = el("div", null, "pk-lewat"), isiLewat = n => lewat.replaceChildren(el("ol", cek.slice(0, n).map(p => el("li", [el("b", p.n), el("em", p.st[2] > 0 ? lama(p.st[2]) : "Terhambat"), gaya(el("i", null, "k-cek"), { "--p": Math.max(1, p.st[2] / terlama * 100) + "%" }), el("small", p.st[1])])), "kartu"), cek.length > n ? (() => { const b = el("button", `Tampilkan semua (${cek.length})`, "teks", { type: "button" }); b.addEventListener("click", () => isiLewat(cek.length)); return b; })() : "");
    isiLewat(6);
    const catatan = el("details", [el("summary", "Dari mana datanya, dan apa bedanya dengan daftar lama"), el("ul", [
      ...data.catatan.proyek, `${semua.filter(p => !p.k && !p.tb).length} kontrak lama tidak ada di RKA 2027, tetapi tetap ditampilkan karena masa pemeliharaannya tercatat.`
    ].map(t => el("li", t)))], "pk-cara");
    // Kepadatan: berapa pekerjaan yang pelaksanaannya jatuh di tiap bulan.
    const sela = (a, b, m) => a.slice(0, 7) <= m && m <= b.slice(0, 7), padat = BLN.map((_, i) => { const m = `${TAHUN}-${String(i + 1).padStart(2, "0")}`; return [semua.filter(p => p.kt && sela(p.kt.m, p.kt.s, m)).length, semua.filter(p => !p.kt && p.rc && !p.rc[3] && sela(p.rc[0], p.rc[1], m)).length]; });
    const jml = padat.map(([a, b]) => a + b), puncak = Math.max(...jml), tanpaJadwal = semua.filter(p => !p.kt && (!p.rc || p.rc[3])).length;
    const irama = kolom(jml, x => des(x, 0), jml.indexOf(puncak)); [...irama.children].forEach((l, i) => tip(l, `${BULAN[i]} ${TAHUN}\n${padat[i][0]} menurut kontrak, ${padat[i][1]} menurut jadwal RKA`));
    const atas = data.daftar.kelola ? [tekan("Tambah pekerjaan", "btn", () => kelola((K, c) => K.pekerjaan(c))), tekan("Unggah RKA baru", "btn g", () => kelola((K, c) => K.rka(c)))] : data.daftar.pic.length ? [tekan("Usulkan pekerjaan", "btn g", () => kelola((K, c) => K.pekerjaan(c, {}, "usul")))] : [];
    return [usulan(),
      kartu(el("div", [el("h2", cek.length ? `${cek.length} pekerjaan perlu dipastikan, ${jumlah("jalan")} sedang berjalan` : `${jumlah("jalan")} pekerjaan sedang berjalan`), atas.length ? el("div", atas, "tombol") : ""], "pk-baris"), el("div", [angka, el("div", [el("h3", "Satu kotak, satu pekerjaan"), peta])], "kartu pk-peta")),
      segera.length ? kartu(el("h2", "Tenggat berikutnya"), el("div", Pola.trayek(segera.map(p => ({ nama: p.n, ket: p.st[1].split(",")[0], hari: -p.st[2], s: p.st[0] === "pelihara" ? "beres" : "jalan" }))), "kartu pk-isi")) : "",
      cek.length ? kartu(el("h2", "Paling lama menunggu kepastian"), lewat) : "",
      puncak ? kartu(el("h2", `Paling padat ${BULAN[jml.indexOf(puncak)]}: ${puncak} pekerjaan berjalan bersamaan`), el("div", [el("h3", "Jumlah pekerjaan per bulan menurut kontrak dan jadwal RKA"), irama], "kartu pk-isi"), tanpaJadwal ? el("p", `${tanpaJadwal} pekerjaan tidak ikut dihitung karena jadwal pelaksanaannya belum tercatat.`, "mut") : "") : "",
      kartu(el("h2", "Semua pekerjaan di 2027"), atur, el("div", [hitung, kunciWarna([["b-jalan", "Pelaksanaan"], ["b-pelihara", "Pemeliharaan"], ["b-rencana", "Jadwal RKA"], ["b-bayar", "Rencana bayar"]])], "pk-baris"), wadah), arsipan(), catatan];
  }

  // ---- KPI
  const capai = (k, i) => k.t[i] == null ? null : Math.min(120, (k.r[i] || 0) / k.t[i] * 100);
  function kpi26() {
    const { isi: i, kpi, total, bobot } = data.kpi.y26, persen = total.map((t, n) => t == null ? null : t / bobot[n] * 100);
    const urut = kpi.filter(k => k.t[i] != null).map(k => ({ ...k, hilang: k.b - k.a[i], ada: k.r.slice(0, i + 1).some(x => x) })).sort((a, b) => b.hilang - a.hilang), tanpa = urut.filter(k => !k.ada), isiKpi = urut.filter(k => k.ada);
    // Kartu tiap KPI: target dan realisasi sepanjang tahun pada skala yang sama, 0 sampai 120.
    const X = n => (n + .5) / 12 * 240, Y = v => 84 - Math.min(v, 120) / 120 * 80, garis = v => v.map((x, n) => x == null ? "" : `${X(n)},${Y(x)}`).filter(Boolean);
    const baris = k => { const t = k.t[i], r = k.r[i] || 0, d = el("details", null, "pk-kpi kartu"), nyata = k.r.map((x, n) => n > i || k.t[n] == null ? null : x || 0), R = garis(nyata), awal = nyata.findIndex(x => x != null);
      const g = el("span", [svg(`<path class="dasar" d="M0 84H240"/><path class="luas" d="M${X(awal)},84L${R.join("L")}L${X(i)},84Z"/><polyline class="tuju" points="${garis(k.t).join(" ")}"/><polyline class="nyata" points="${R.join(" ")}"/>`, 240, 88), gaya(el("i"), { left: X(i) / 2.4 + "%", top: Y(r) / .88 + "%" })], "pk-garis", { role: "img", "aria-label": `Realisasi ${des(r)} dari target ${des(t)}` });
      d.append(el("summary", [el("span", [el("b", k.n), el("small", `Bobot ${des(k.b)}%`)], "nm"), g, el("span", [el("small", "Jan"), el("small", "Des")], "pk-ujung", { "aria-hidden": "true" }), el("span", [el("b", des(r)), ` dari ${des(t)}`], "ag"), el("span", k.hilang > .05 ? `−${des(k.hilang)} poin` : k.hilang < -.05 ? `+${des(-k.hilang)} poin` : "Tercapai", k.hilang > .05 ? "sl buruk" : "sl baik")]));
      d.addEventListener("toggle", () => { if (d.open && !d.children[1]) d.append(tabelBulan([["Target", k.t], ["Realisasi", k.r]])); }); return d; };
    // Air terjun: dari bobot penuh ke capaian, satu anak tangga untuk tiap KPI yang kurang atau lebih.
    let jalan = bobot[i]; const tangga = urut.filter(k => Math.abs(k.hilang) > .05).map(k => { const a = jalan; jalan -= k.hilang; return [k.n, Math.min(a, jalan), Math.abs(k.hilang), k.hilang > 0]; }), skala = Math.max(bobot[i], ...tangga.map(x => x[1] + x[2]));
    const anak = (n, a, w, kelas, teks) => el("li", [el("span", n), el("span", gaya(el("i", null, kelas), { left: a / skala * 100 + "%", width: w / skala * 100 + "%" })), el("b", teks)], kelas === "b-jalan" ? "ujung" : "");
    const turun = el("ol", [anak("Bobot penuh", 0, bobot[i], "b-jalan", des(bobot[i])), ...tangga.map(([n, a, w, kurang]) => anak(n, a, w, kurang ? "k-cek" : "k-pelihara", (kurang ? "−" : "+") + des(w))), anak("Capaian", 0, total[i], "b-jalan", des(total[i]))], "pk-turun");
    const atas = isiKpi.slice(0, 2).map(k => k.n).join(" dan ");
    return [
      kartu(el("h2", `Capaian ${BULAN[i]} 2026: ${des(total[i])}% dari ${des(bobot[i])}%`), el("p", `Selisih terbesar ada di ${atas}. ${i < 11 ? "Bulan sesudahnya belum diisi di spreadsheet KPI." : ""}`, "mut"),
        el("div", [el("div", [el("h3", `Ke mana ${des(bobot[i] - total[i])} poin hilang`), turun], "kartu pk-isi"), el("div", [el("h3", "Capaian per bulan, % dari bobot bulan itu"), kolom(persen.slice(0, i + 1), x => des(x, 0) + "%", i, 100, n => BULAN[n] + " 2026")], "kartu pk-isi")], "pk-dua lebar")),
      kartu(el("h2", `Target dan realisasi tiap KPI sampai ${BULAN[i]}`), el("div", [el("p", "Diurutkan dari yang paling banyak kehilangan poin. Tekan satu kartu untuk angka tiap bulan.", "mut"), kunciWarna([["l-nyata", "Realisasi"], ["l-tuju", "Target"]])], "pk-baris"), el("div", isiKpi.map(baris), "pk-petak")),
      tanpa.length ? el("p", `Realisasinya kosong atau nol sepanjang tahun, jadi dihitung belum tercapai: ${tanpa.map(k => k.n).join("; ")}.`, "pk-catat") : ""];
  }
  const tabelBulan = baris => el("div", el("table", [el("thead", el("tr", [el("th"), ...BLN.map(b => el("th", b, "", { scope: "col" }))])), el("tbody", baris.map(([n, v]) => el("tr", [el("th", n, "", { scope: "row" }), ...v.map(x => el("td", x == null ? "–" : des(x)))])))], "pk-tb"), "pk-geser", { tabIndex: 0, role: "region", "aria-label": "Angka per bulan" });
  function kpi27() {
    const d = data.kpi.y27, l = d[dept] || d[dept = Object.keys(d)[0]];
    const tb = el("table", [el("thead", el("tr", [el("th", "KPI", "", { scope: "col" }), el("th", "Bobot", "", { scope: "col" }), ...BLN.map(b => el("th", b, "", { scope: "col" }))])), el("tbody", l.map(k => el("tr", [el("th", [k.n, el("small", k.s === "%" ? "dalam persen" : "dalam jumlah")], "", { scope: "row" }), el("td", des(k.b) + "%"), ...k.t.map((x, i) => x == null ? el("td", "–") : gaya(el("td", des(x), x !== k.t[i - 1] ? "naik isi" : "isi"), { "--h": Math.round(x / Math.max(1, ...k.t) * 48) + "%" }))])))], "pk-tb lebar");
    return [kartu(el("h2", "Target KPI 2027 (draf)"), el("p", data.catatan.kpi + " Tanda – berarti targetnya belum ditentukan. Makin biru, makin dekat ke target akhir tahun.", "mut"),
      el("div", pilihan("Unit", Object.keys(d).map(k => [k, k === "Divisi" ? "Divisi" : "Departemen " + k]), dept, v => { dept = v; gambar(); }), "pk-atur"), el("div", tb, "kartu pk-geser", { tabIndex: 0, role: "region", "aria-label": "Tabel target KPI 2027" }))];
  }
  function kpi() {
    const p = el("div", [["2026", "Realisasi 2026"], ["2027", "Target 2027"]].map(([k, t]) => { const b = el("button", t, "", { type: "button", "aria-pressed": String(th === k) }); b.addEventListener("click", () => { th = k; gambar(); $(".pk-sub [aria-pressed=true]").focus(); }); return b; }), "pk-sub", { role: "group", "aria-label": "Tahun KPI" });
    return [p, ...(th === "2026" ? kpi26() : kpi27())];
  }

  // Kolom per bulan memakai pola bersama; bulan yang dibicarakan di judul berwarna penuh.
  const kolom = (v, teks, sorot, atas, judul = i => BULAN[i]) => { const k = Pola.kolom(v.map((n, i) => ({ n: n || null, label: BLN[i] })), { teks, sorot, atas }); [...k.children].forEach((l, i) => { l.removeAttribute("title"); tip(l, `${judul(i)}\n${teks(v[i] || 0)}`); }); return k; };

  // ---- Peta luas: kelompok, lalu pekerjaan di dalamnya. Setiap baris dibuat sedekat mungkin ke bentuk persegi.
  function susun(l, W, H) {
    const out = [], skala = W * H / l.reduce((a, x) => a + x.w, 0); let sisa = l.map(x => [x, x.w * skala]), x = 0, y = 0, w = W, h = H;
    const buruk = (b, s) => { const j = b.reduce((a, c) => a + c[1], 0); return Math.max(...b.map(c => Math.max(s * s * c[1] / (j * j), j * j / (s * s * c[1])))); };
    while (sisa.length) {
      const s = Math.min(w, h); let n = 1; while (n < sisa.length && buruk(sisa.slice(0, n + 1), s) <= buruk(sisa.slice(0, n), s)) n++;
      const b = sisa.slice(0, n), j = b.reduce((a, c) => a + c[1], 0), tebal = j / s; let jalan = 0;
      for (const [it, a] of b) { const p = a / tebal; out.push(w >= h ? [it, x, y + jalan, tebal, p] : [it, x + jalan, y, p, tebal]); jalan += p; }
      if (w >= h) { x += tebal; w -= tebal; } else { y += tebal; h -= tebal; } sisa = sisa.slice(n);
    }
    return out.map(([it, a, b, c, d]) => [it, { left: a / W * 100 + "%", top: b / H * 100 + "%", width: c / W * 100 + "%", height: d / H * 100 + "%" }, c, d]);
  }
  function petaUang(kel, pilih) {
    const sempit = matchMedia("(max-width:700px)").matches, W = sempit ? 320 : 760, H = sempit ? 440 : 470;
    return el("div", susun(kel, W, H).map(([k, kotak, w, h]) => { const d = gaya(el("div", [el("b", k.n), el("div", susun(k.l, w, Math.max(20, h - 26)).map(([x, r]) => tip(gaya(el("i", el("span", [x.n, el("small", rp(x.w))])), r), `${x.n}\n${rp(x.w)}, RKA27-${x.k}`)))]), kotak); d.dataset.kel = k.n; d.addEventListener("click", () => pilih(k.n)); return d; }), "pk-tree", { "aria-hidden": "true" });
  }

  // ---- Anggaran
  function anggaran() {
    const u = data.uang, DEP = { Proyek: "Manajemen Proyek", Pengembangan: "Pengembangan Prasarana" }, jum = o => Object.values(o).reduce((a, b) => a + b, 0), total = jum(Object.fromEntries(Object.entries(u.ringkas).map(([k, o]) => [k, jum(o)]))), KAT = ["Capex", "Subsidi", "Non Subsidi"];
    const unit = Object.entries(u.ringkas).sort((a, b) => jum(b[1]) - jum(a[1]));
    const tb = el("table", [el("thead", el("tr", [el("th", "Departemen", "", { scope: "col" }), el("th", "Total", "", { scope: "col" }), ...KAT.map(k => el("th", k, "", { scope: "col" }))])), el("tbody", [...unit.map(([k, o]) => el("tr", [el("th", k, "", { scope: "row" }), el("td", el("b", rp(jum(o)))), ...KAT.map(c => el("td", o[c] ? rp(o[c]) : "–"))])), el("tr", [el("th", "Divisi", "", { scope: "row" }), el("td", el("b", rp(total))), ...KAT.map(c => el("td", rp(unit.reduce((a, [, o]) => a + (o[c] || 0), 0))))], "jml")])], "pk-tb uang");
    const kerja = u.kerja.filter(x => x.w && (!bagian || x.d === bagian)), jml = kerja.reduce((a, x) => a + x.w, 0), bulan = BLN.map((_, i) => kerja.reduce((a, x) => a + (x.b?.[i] || 0), 0)), jadwal = bulan.reduce((a, b) => a + b, 0), puncak = bulan.indexOf(Math.max(...bulan));
    let jalan = 0; const kum = bulan.map(x => (jalan += x) / jadwal * 100), separuh = kum.findIndex(x => x >= 50);
    const WARNA = { Capex: "w1", Subsidi: "w2", "Non Subsidi": "w3" }, besarUnit = jum(unit[0][1]);
    const tumpuk = el("ol", unit.map(([k, o]) => el("li", [el("b", k), el("span", KAT.filter(c => o[c]).map(c => tip(gaya(el("i", null, WARNA[c]), { width: o[c] / besarUnit * 100 + "%" }), `${k}\n${c}: ${rp(o[c])}`))), el("em", rp(jum(o)))])), "pk-tumpuk");
    const lengkung = el("div", [svg(`<path class="dasar" d="M0 100H1200M0 50H1200"/><path class="luas" d="M50,100L${kum.map((x, i) => `${i * 100 + 50},${100 - x}`).join("L")}L1150,100Z"/><polyline class="nyata" points="${kum.map((x, i) => `${i * 100 + 50},${100 - x}`).join(" ")}"/>`, 1200, 102), el("small", "50%", "sep"), ...kum.map((x, i) => tip(gaya(el("i", i === separuh ? el("b", `${des(x, 0)}%`) : null, i === separuh ? "tt" : ""), { left: (i * 100 + 50) / 12 + "%", top: (100 - x) / 1.02 + "%" }), `Sampai ${BULAN[i]}\n${des(x, 0)}% dari rencana, ${rp(x * jadwal / 100)}`))], "pk-garis tinggi", { role: "img", "aria-label": `Kumulatif melewati separuh rencana di ${BULAN[separuh]}` });
    const semuaKel = [...u.kerja.filter(x => x.w).reduce((m, x) => m.set(x.g, [...(m.get(x.g) || []), x]), new Map())].map(([n, l]) => ({ n, l: l.sort((a, b) => b.w - a.w), w: l.reduce((a, x) => a + x.w, 0) })).sort((a, b) => b.w - a.w), semuaJml = semuaKel.reduce((a, x) => a + x.w, 0);
    const besar = u.kerja.filter(x => x.w).sort((a, b) => b.w - a.w), wadah = el("div", null, "kartu"), judul = el("h2"); let q = "";
    const pilih = n => { kelUang = kelUang === n ? "" : n; semuaKerja = false; isi(); };
    const isi = () => { const ada = besar.filter(x => (!kelUang || x.g === kelUang) && (x.n + " " + x.k + " " + x.g).toLowerCase().includes(q)), tampil = semuaKerja || q ? ada : ada.slice(0, 12);
      judul.textContent = kelUang ? `Per pekerjaan: ${kelUang}` : "Per pekerjaan";
      for (const b of document.querySelectorAll("#pekerjaan-isi [data-kel]")) b.dataset.kel === kelUang ? b.classList.add("pilih") : b.classList.remove("pilih"), b.matches("button") && b.setAttribute("aria-pressed", String(b.dataset.kel === kelUang));
      wadah.replaceChildren(el("ol", tampil.map(x => el("li", [el("span", [el("b", x.n), el("small", `${x.g}, ${x.c}, RKA27-${x.k}`)]), gaya(el("i"), { "--p": x.w / ada[0].w * 100 + "%" }), el("em", rp(x.w))])), "pk-uang"));
      if (!ada.length) wadah.replaceChildren(el("p", "Tidak ada pekerjaan yang cocok.", "kosong")); else if (tampil.length < ada.length) { const b = el("button", `Tampilkan semua (${ada.length})`, "teks pk-lagi", { type: "button" }); b.addEventListener("click", () => { semuaKerja = true; isi(); }); wadah.append(b); } };
    const petak = petaUang(semuaKel, pilih), pilihKel = el("ol", semuaKel.map(k => { const b = el("button", [el("span", k.n), el("em", rp(k.w)), gaya(el("i"), { "--p": k.w / semuaKel[0].w * 100 + "%" })], "", { type: "button", "aria-pressed": "false" }); b.dataset.kel = k.n; b.addEventListener("click", () => pilih(k.n)); return el("li", b); }), "pk-kel-uang");
    queueMicrotask(isi);
    return [
      kartu(el("h2", `RKA 2027: ${rp(total)}`), el("p", u.catatan.ringkas, "mut"), el("div", [kunciWarna(KAT.map(c => [WARNA[c], `${c} ${rp(unit.reduce((a, [, o]) => a + (o[c] || 0), 0))}`])), tumpuk, el("details", [el("summary", "Lihat angkanya dalam tabel"), el("div", tb, "pk-geser", { tabIndex: 0, role: "region", "aria-label": "RKA per departemen" })], "pk-cara")], "kartu pk-isi pk-unit")),
      kartu(el("div", [el("h2", `Serapan melewati separuh di ${BULAN[separuh]}, puncaknya ${BULAN[puncak]}`), pilihan("Departemen", [["", "Kedua departemen"], ...Object.entries(DEP)], bagian, v => { bagian = v; gambar(); })], "pk-baris"), el("div", [el("h3", "Rencana serap per bulan, miliar rupiah"), kolom(bulan, x => des(x / 1e9), puncak), el("h3", "Kumulatif, % dari rencana setahun"), lengkung], "kartu pk-isi"),
        el("p", `Mencakup ${rp(jadwal)} dari ${rp(jml)}. ${u.catatan.bulan}`, "mut")),
      kartu(el("h2", `${semuaKel[0].n} menyerap ${des(semuaKel[0].w / semuaJml * 100, 0)}% anggaran pekerjaan`), el("p", "Luas kotak sebanding dengan nilainya. Tekan satu kelompok untuk menyaring daftar di bawah.", "mut"), el("div", [petak, pilihKel], "kartu pk-isi pk-luas")),
      kartu(el("div", [judul, cari("Nama, kode, atau kelompok", "", v => { q = v.trim().toLowerCase(); isi(); })], "pk-baris"), wadah),
      u.beda.length ? kartu(el("h2", "Perlu dicocokkan"), el("p", u.catatan.beda, "mut"), el("div", el("table", [el("thead", el("tr", ["Pekerjaan", "RKA", "RUPS"].map(t => el("th", t, "", { scope: "col" })))), el("tbody", u.beda.map(b => el("tr", [el("th", [b.n, el("small", "RKA27-" + b.k)], "", { scope: "row" }), el("td", b.rka == null ? "Tidak ada" : rp(b.rka)), el("td", rp(b.rups))])))], "pk-tb uang"), "kartu pk-geser", { tabIndex: 0, role: "region", "aria-label": "Perbedaan RKA dan RUPS" })) : ""];
  }

  function gambar() {
    const TAB = { proyek: ["Proyek", proyek], kpi: ["KPI", kpi], ...(data.uang ? { anggaran: ["Anggaran", anggaran] } : {}) };
    if (!TAB[tab]) tab = "proyek";
    $("#pekerjaan-alat").replaceChildren(el("div", Object.entries(TAB).map(([k, [n]]) => { const b = el("button", n, "", { type: "button", "aria-pressed": String(k === tab) }); b.addEventListener("click", () => { if (tab === k) return; tab = k; gambar(); $("#pekerjaan-alat [aria-pressed=true]").focus(); }); return b; }), "pk-pilih", { role: "group", "aria-label": "Bagian" }));
    $("#pekerjaan-isi").replaceChildren(el("div", TAB[tab][1](), "in pk-in"));
  }

  // Keterangan melayang, satu untuk semua gambar. Di layar sentuh muncul saat ditekan.
  const melayang = el("div", null, "pk-tip", { hidden: true }); document.body.append(melayang);
  const tutupTip = () => { melayang.hidden = true; };
  for (const j of ["pointermove", "pointerdown"]) $("#pekerjaan-isi").addEventListener(j, e => {
    const s = e.target.closest("[data-tip]"); if (!s) return tutupTip();
    const [a, ...b] = s.dataset.tip.split("\n"); melayang.replaceChildren(el("b", a), ...b.map(x => el("span", x))); melayang.hidden = false;
    const k = melayang.getBoundingClientRect(); gaya(melayang, { left: Math.max(8, Math.min(innerWidth - k.width - 8, e.clientX + 14)) + "px", top: (e.clientY + 18 + k.height > innerHeight ? e.clientY - k.height - 12 : e.clientY + 18) + "px" });
  });
  $("#pekerjaan-isi").addEventListener("pointerleave", tutupTip); addEventListener("scroll", tutupTip, { passive: true });

  // Kunci untuk PIC dan tugas: kode RKA, atau namanya untuk kontrak lama yang tidak ada di RKA.
  const kunci = p => p.id || p.k || "x-" + p.n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);

  window.Pekerjaan = {
    async daftar() { await ambil(); const kini = hariIni(); return [...data.proyek, ...data.arsip].map(p => ({ kunci: kunci(p), n: p.n, g: p.g, st: STATUS[nilai(p, kini)[0]][0], ...(p.ar ? { arsip: true } : {}) })); },
    // Dipanggil setelah PIC menyimpan perkembangan; baris kosong berarti catatannya dihapus.
    terima(k, baris) { if (!data) return; if (baris) data.perkembangan[k] = baris; else delete data.perkembangan[k]; if (tab === "proyek" && $("#pekerjaan-isi").firstChild) { bukaLagi = k; gambar(); } },
    siapkan() { ambil().catch(() => {}); },
    adaData: () => Boolean(data),
    async buka() { await ambil(); gambar(); },
    // Dipakai profil halte: nama pekerjaan dan keadaannya hari ini.
    async ringkas() { await ambil(); const kini = hariIni(); return data.proyek.map(p => { const s = nilai(p, kini); return { n: p.n, st: STATUS[s[0]][0], ket: s[1] }; }); }
  };
})();
