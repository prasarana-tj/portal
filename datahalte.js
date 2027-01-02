// Data halte: luas, fasilitas, dan kondisi bangunan, dengan satu profil per halte.
// Datanya dari script Google untuk orang yang terdaftar dan hanya ada di memori tab. Di profil, keluhan pelanggan
// dan pekerjaan diambil dari halamannya masing-masing, jadi hanya muncul untuk orang yang punya izinnya.
(() => {
  const $ = s => document.querySelector(s), AWAL = innerWidth > 900 ? 30 : 12;
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) k in e ? e[k] = sifat[k] : e.setAttribute(k, sifat[k]); return e; };
  const des = (n, d = 0) => n.toLocaleString("id-ID", { maximumFractionDigits: d }), m2 = n => `${des(n)} m²`;
  const rapi = t => String(t).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, " ").trim();
  const jumlah = (l, f) => l.reduce((a, b) => a + (f(b) || 0), 0), tombol = (isi, kelas, tekan, sifat) => { const b = el("button", isi, kelas, { type: "button", ...sifat }); b.addEventListener("click", tekan); return b; };
  const alamat = n => "./?d=data-halte" + (n ? "&h=" + encodeURIComponent(n) : "");
  const ke = u => { history.pushState(null, "", u); dispatchEvent(new PopStateEvent("popstate")); };
  const tautan = (isi, u, kelas) => { const a = el("a", isi, kelas, { href: u }); a.addEventListener("click", e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ke(u); }); return a; };
  const luar = (isi, u) => el("a", isi, "btn g", { href: u, target: "_blank", rel: "noopener noreferrer" });
  const aman = u => { try { return new URL(u).protocol === "https:" ? u : null; } catch { return null; } };
  const WARNA = ["#D62126", "#2F489C", "#FDCB1C", "#512C62", "#D46425", "#1BAC47", "#914900", "#DD3393", "#45A49E", "#9B1F21", "#312F92", "#7ABF7C", "#7A357B", "#F58929"];
  const lencana = k => k.map(n => { const b = el("span", String(n), "dh-k", { "aria-label": "Koridor " + n }); b.style.background = WARNA[n - 1]; if ([3, 5, 6, 8, 9, 12, 14].includes(n)) b.style.color = "#0B1B3A"; return b; });

  // ---- data
  let janji = null, data = null, izin = {}, gulir = 0, dariDaftar = false;
  const saring = { s: "", q: "", k: "", u: "nama", semua: false };
  const buka64 = async t => JSON.parse(await new Response(new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  function lengkapi(d) {
    for (const h of d.halte) {
      const bangunan = h.b.filter(b => b.j === "Halte"), status = f => bangunan.some(b => b[f] === true) ? true : bangunan.some(b => b[f] === false) ? false : null;
      h.luas = jumlah(h.b, b => b.l); h.utama = jumlah(bangunan, b => b.l); h.kap = jumlah(h.b, b => b.kap); h.bangunan = bangunan.length;
      h.toilet = h.b.some(b => b.toi) ? true : status("toi"); h.musala = h.b.some(b => b.mus) ? true : status("mus");
      h.pintu = bangunan.some(b => b.ps === false) ? false : bangunan.length && bangunan.every(b => b.ps) ? true : null;
      h.kat = [...new Set(h.b.map(b => b.kat).filter(Boolean))]; h.kosong = bangunan.some(b => !b.l);
      h.cari = rapi([h.n, ...h.lain, ...h.b.map(b => b.n)].join(" "));
    }
    return d;
  }
  const ambil = () => janji ||= Akses.minta("dataHalte").then(async h => (data = lengkapi(await buka64(h.isi)))).catch(e => { janji = null; throw e; });
  // Luas menurut Voice of Halte, hanya untuk yang punya izinnya. Dua angka ditulis berdampingan bila bedanya lebih dari 1 m².
  let janjiLuas = null;
  const ambilLuas = () => !izin.halte ? Promise.resolve() : janjiLuas ||= Promise.all([ambil(), Halte.luas(PORTAL_CONFIG)]).then(([d, l]) => { for (const h of d.halte) h.voh = [h.n, ...h.lain].map(n => l.get(n)).filter(Boolean).pop() || 0; }).catch(e => { janjiLuas = null; console.error(e); });
  const beda = h => izin.halte && h.voh && Math.abs(h.voh - h.luas) > 1;
  const cariHalte = n => data.halte.find(h => [h.n, ...h.lain].some(x => rapi(x) === rapi(n)));

  // ---- daftar
  const UKURAN = {
    "": ["Semua halte", () => true, d => `${d.reduce((a, h) => a + h.bangunan, 0)} bangunan halte`],
    lama: ["Bangunan lama", h => h.kat.includes("Bangunan lama"), () => "Belum direvitalisasi"],
    pintu: ["Pintu darurat sempit", h => h.pintu === false, () => "Kurang dari 92 cm atau tidak ada"],
    toilet: ["Tanpa toilet", h => h.toilet === false, () => "Tercatat tidak ada"],
    kosong: ["Luas belum lengkap", h => h.kosong, () => "Perlu dilengkapi di berkas"]
  };
  const URUT = { nama: ["Nama", (a, b) => a.n.localeCompare(b.n, "id")], kecil: ["Luas terkecil", (a, b) => (a.luas || 1e9) - (b.luas || 1e9)], besar: ["Luas terbesar", (a, b) => b.luas - a.luas] };
  const fasilitas = (v, ya, tidak) => el("span", v == null ? "Belum dicatat" : v ? ya : tidak, v == null ? "mut" : v ? "" : "dh-kurang");

  function daftar() {
    const H = data.halte, ada = H.filter(h => h.luas), urut = ada.map(h => h.luas).sort((a, b) => a - b), tengah = urut[urut.length >> 1], maks = urut[urut.length - 1];
    const angka = el("div", null, "pk-angka dh-angka"), wadah = el("div"), hitung = el("p", null, "mut", { role: "status" }), atur = el("div", null, "pk-atur"), perKor = el("ul", null, "kartu dh-kor");
    for (const [k, [nama, f, ket]] of Object.entries(UKURAN)) angka.append(tombol([el("span", nama), el("strong", des(H.filter(f).length)), el("small", ket(H))], "", () => { saring.s = saring.s === k ? "" : k; isi(true); }, { "data-s": k }));

    const q = el("input", null, "", { type: "search", placeholder: "Nama halte", value: saring.q, autocomplete: "off" }); q.addEventListener("input", () => { saring.q = q.value; isi(); });
    const pilih = (nama, kunci, pilihan) => { const s = el("select", pilihan.map(([v, t]) => el("option", t, "", { value: v }))); s.value = saring[kunci]; s.addEventListener("change", () => { saring[kunci] = s.value; isi(); }); return el("label", [el("span", nama), s]); };
    const K = [...new Set(H.flatMap(h => h.k))].sort((a, b) => a - b);
    atur.append(el("label", [el("span", "Cari"), q], "pk-cari"), pilih("Koridor", "k", [["", "Semua koridor"], ...K.map(k => [String(k), "Koridor " + k])]), pilih("Urutkan", "u", Object.entries(URUT).map(([v, [t]]) => [v, t])));

    const rata = K.map(k => { const l = ada.filter(h => h.k.includes(k)); return { k, n: l.length, r: jumlah(l, h => h.luas) / l.length }; }), puncak = Math.max(...rata.map(r => r.r));
    for (const r of rata) { const i = el("i"); i.style.width = r.r / puncak * 100 + "%";
      perKor.append(el("li", tombol([el("span", lencana([r.k])), el("span", i, "dh-bar"), el("b", m2(r.r)), el("small", `${r.n} halte`)], "", () => { saring.k = saring.k === String(r.k) ? "" : String(r.k); atur.querySelector("select").value = saring.k; isi(true); }, { "data-k": r.k, "aria-label": `Koridor ${r.k}, rata-rata ${m2(r.r)} per halte` }))); }

    function isi(kedaftar) {
      for (const b of angka.children) b.setAttribute("aria-pressed", String(saring.s === b.dataset.s));
      for (const b of perKor.querySelectorAll("button")) b.setAttribute("aria-pressed", String(saring.k === b.dataset.k));
      const kata = rapi(saring.q), cocok = H.filter(h => UKURAN[saring.s][1](h) && (!saring.k || h.k.includes(+saring.k)) && (!kata || h.cari.includes(kata))).sort(URUT[saring.u][1]);
      const tampil = saring.semua ? cocok : cocok.slice(0, AWAL);
      hitung.replaceChildren(`${cocok.length} dari ${H.length} halte`);
      if (saring.s || saring.k || kata) hitung.append(" ", tombol("Hapus saringan", "teks", () => { Object.assign(saring, { s: "", q: "", k: "" }); q.value = ""; atur.querySelector("select").value = ""; isi(); }));
      wadah.replaceChildren(cocok.length ? el("ol", [el("li", ["Halte", "Luas", "Kategori", "Toilet", "Musala", "Pintu darurat"].map(t => el("span", t)), "dh-kepala", { "aria-hidden": "true" }), ...tampil.map(h => {
        const i = el("i"), sel = (judul, isi) => el("span", [el("em", judul), isi], "dh-sel"); i.style.width = h.luas / maks * 100 + "%";
        const a = tautan([el("span", [el("b", h.n), ...lencana(h.k)], "dh-nama"), el("span", [el("b", h.luas ? m2(h.luas) : "Belum dicatat", h.luas ? "" : "mut"), el("span", i, "dh-bar"), beda(h) ? el("small", `Voice of Halte: ${m2(h.voh)}`, "mut") : ""], "dh-luas"),
          sel("Kategori", el("span", h.kat.join(", ") || "Belum dicatat")), sel("Toilet", fasilitas(h.toilet, "Ada", "Tidak ada")), sel("Musala", el("span", h.musala == null ? "Belum dicatat" : h.musala ? "Ada" : "Tidak ada", h.musala == null ? "mut" : "")), sel("Pintu darurat", fasilitas(h.pintu, "Memenuhi 92 cm", "Belum memenuhi"))], alamat(h.n));
        a.addEventListener("click", () => { gulir = scrollY; dariDaftar = true; }, true);
        return el("li", a);
      })], "kartu dh-daftar") : el("p", "Tidak ada halte yang cocok.", "kartu kosong"));
      if (cocok.length > tampil.length) wadah.append(tombol(`Tampilkan semua ${cocok.length} halte`, "btn g dh-semua", () => { saring.semua = true; isi(); }));
      if (kedaftar && wadah.getBoundingClientRect().top > innerHeight - 160) hitung.scrollIntoView({ block: "start" });
    }
    isi(); ambilLuas().then(() => { if (wadah.isConnected && data.halte.some(beda)) isi(); });
    const per = new Date(data.per + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    return [
      el("section", [el("h2", `${H.length} halte dengan total luas ${m2(jumlah(H, h => h.luas))}`), el("p", `Separuh halte luasnya di bawah ${m2(tengah)}. Pilih satu kotak untuk menyaring daftar.`, "mut"), angka], "pk-bg"),
      el("section", [el("h2", "Semua halte"), atur, hitung, wadah], "pk-bg"),
      el("section", [el("h2", "Luas rata-rata per halte di tiap koridor"), el("p", "Halte dihitung di koridor induknya. Pilih koridor untuk melihat daftarnya.", "mut"), perKor], "pk-bg"),
      el("details", [el("summary", "Sumber dan catatan data"), el("ul", [`Dari Master Data Halte tim Prasarana, keadaan ${per}. Perubahan di berkas itu tidak otomatis masuk ke sini.`, ...data.catatan].map(t => el("li", t)))], "pk-cara")];
  }

  // ---- profil satu halte
  const nilai = (b, [k, , satuan, status]) => { const v = b[k];
    if (v == null) return status && b[status] != null ? b[status] ? "Ada" : "Tidak ada" : null;
    if (v === true) return "Ada"; if (v === false) return "Tidak ada"; if (typeof v !== "number") return v;
    return satuan === "tahun" ? String(v) : des(v, 1) + (satuan ? " " + satuan : ""); };

  function tabelBangunan(h) {
    const grup = data.baris.map(([judul, baris]) => [judul, baris.map(r => [r[1], h.b.map(b => nilai(b, r)), r[0]]).filter(r => r[1].some(v => v != null))]).filter(g => g[1].length);
    return el("div", el("table", [el("thead", el("tr", [el("th", "", "", { scope: "col" }), ...h.b.map(b => el("th", h.b.length > 1 || rapi(b.n) !== rapi(h.n) ? b.n : "Keterangan", "", { scope: "col" }))])),
      ...grup.map(([judul, baris]) => el("tbody", [el("tr", el("th", judul, "", { colSpan: h.b.length + 1, scope: "colgroup" }), "dh-grup"), ...baris.map(([nama, v, k]) => el("tr", [el("th", nama, "", { scope: "row" }), ...v.map((x, i) => el("td", x ?? "–", x == null ? "mut" : k === "pd" && h.b[i].ps === false ? "dh-kurang" : "", x == null ? { title: "Belum dicatat" } : {}))]))]))], "dh-tb"), "kartu pk-geser", { tabIndex: 0, role: "region", "aria-label": "Rincian bangunan" });
  }

  function suara(h, d) {
    const t = d.titik, p = d.prasarana, kotak = [], isi = [];
    if (p?.pelanggan) kotak.push(["Pelanggan per hari", des(+p.pelanggan)]);
    if (p?.k2026) kotak.push(["Kepadatan jam padat 2026", des(+p.k2026, 1) + " orang/m²"]);
    if (+t?.netizen) kotak.push(["Akun yang minta diperbaiki", des(+t.netizen)]);
    if (+t?.dinilai) kotak.push([`Negatif dari ${des(+t.dinilai)} komentar`, des(t.negatif / t.dinilai * 100) + "%"]);
    if (kotak.length) isi.push(el("dl", kotak.map(([a, b]) => el("div", [el("dt", a), el("dd", b)])), "kartu dh-fakta"));
    if (t?.status_halte || t?.catatan_halte) isi.push(el("p", [t.status_halte && el("b", t.status_halte + ". "), t.catatan_halte]));
    if (+p?.luas && h.luas && Math.abs(p.luas - h.luas) > 1) isi.push(Math.abs(p.luas - h.utama) <= 1 ? el("p", `Kepadatan dihitung dari luas Voice of Halte, ${m2(+p.luas)}, tanpa lantai 2 dan bangunan lain di halte ini.`, "mut") : el("p", `Kepadatan dihitung dari luas Voice of Halte, ${m2(+p.luas)}, bukan ${m2(h.luas)} dari Master Data Halte.`, "mut"));
    if (d.laporan.length) isi.push(el("h3", `${d.laporan.length} laporan pelanggan`), el("ol", d.laporan.slice(0, 5).map(l => el("li", [el("span", [el("b", l.ringkas || l.tema), el("small", l.ringkas ? `${l.tema}, ${l.kanal}` : l.kanal)]), el("em", new Date(l.tanggal + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }))])), "kartu dh-ringkas"));
    if (!isi.length) isi.push(el("p", "Belum ada keluhan atau data pelanggan yang tercatat untuk halte ini.", "kartu kosong"));
    if (d.nama) isi.push(tautan("Lihat di Voice of Halte", "./?d=halte&h=" + encodeURIComponent(d.nama), "btn g"));
    return isi;
  }

  // Pekerjaan dicocokkan dari nama halte yang disebut di judulnya. Nama yang lebih panjang menang: "Grogol Reformasi" bukan "Grogol".
  // Depo, hub, kawasan, dan halte Non BRT sering memakai nama yang sama padahal bukan halte ini, jadi dilewati.
  const LAIN = / (depo|hub|tod|non brt|limbah b3) /;
  function sebut(judul) {
    const teks = ` ${rapi(judul)} `.replace(" m h ", " mh "); if (LAIN.test(teks)) return new Set();
    const nama = data.halte.flatMap(h => [h.n, ...h.lain].map(n => [rapi(n), h])).filter(([n]) => teks.includes(` ${n} `)).sort((a, b) => b[0].length - a[0].length), hasil = new Set(); let sisa = teks;
    for (const [n, h] of nama) if (sisa.includes(` ${n} `)) { hasil.add(h); sisa = sisa.split(` ${n} `).join(" | "); }
    return hasil;
  }

  function profil(h) {
    const utama = h.b.find(b => b.j === "Halte") || h.b[0], ada = data.halte.filter(x => x.luas), kecil = ada.filter(x => x.luas < h.luas).length, tipe = [...new Set(h.b.map(b => b.t).filter(Boolean))];
    const kembali = tautan("‹ Semua halte", alamat(), "dh-balik"), abd = [...new Set(h.b.map(b => b.abd).filter(aman))];
    const judul = el("h2", h.n, "", { tabIndex: -1 }), alat = el("div", [utama.xy && luar("Buka di peta", `https://www.google.com/maps/search/?api=1&query=${utama.xy.join(",")}`), ...abd.map((u, i) => luar("As-built drawing" + (abd.length > 1 ? ` ${i + 1}` : ""), u))], "dh-alat");
    const fakta = [["Luas", h.luas ? m2(h.luas) : "Belum dicatat"], ["Kapasitas", h.kap ? `${des(h.kap)} orang` : "Belum dicatat"], ["Bangunan halte", des(h.bangunan)], ["Toilet", h.toilet == null ? "Belum dicatat" : h.toilet ? `${des(jumlah(h.b, b => b.jt)) } unit` : "Tidak ada"], ["Musala", h.musala == null ? "Belum dicatat" : h.musala ? "Ada" : "Tidak ada"], ["Pintu darurat", h.pintu == null ? "Belum dicatat" : h.pintu ? "Memenuhi 92 cm" : "Belum memenuhi 92 cm"]];
    const blok = (nama, janji, susun) => { const w = el("div", el("p", "Sedang dimuat…", "mut"), "dh-blok"); janji.then(d => w.replaceChildren(...susun(d))).catch(e => { console.error(e); w.replaceChildren(el("p", "Bagian ini belum bisa dimuat. Coba muat ulang halaman.", "kartu kosong")); }); return el("section", [el("h2", nama), w], "pk-bg"); };
    const kotak = el("dl", fakta.map(([a, b]) => el("div", [el("dt", a), el("dd", b, /^Belum memenuhi/.test(b) || a === "Toilet" && b === "Tidak ada" ? "dh-kurang" : "")])), "kartu dh-fakta");
    const duaLuas = () => { if (!beda(h) || kotak.querySelector("small")) return; kotak.firstChild.append(el("dd", el("small", "Master Data Halte")), el("dd", m2(h.voh), "dh-dua"), el("dd", el("small", "Voice of Halte"))); };
    duaLuas(); ambilLuas().then(duaLuas);
    return [
      el("section", [kembali, el("div", [judul, ...lencana(h.k)], "dh-judul"), el("p", [[tipe.length ? "Halte " + tipe.join(", ").toLowerCase() : "", h.kat.join(", ")].filter(Boolean).join(", "), utama.al ? ". " + utama.al : ""], "mut"), alat,
        kotak,
        h.luas ? el("p", kecil ? `Lebih luas dari ${des(kecil / ada.length * 100)}% halte lain.` : "Ini halte dengan luas terkecil.", "mut") : ""], "pk-bg"),
      izin.pekerjaan ? blok("Pekerjaan di halte ini", Pekerjaan.ringkas(), l => { const p = l.filter(x => sebut(x.n).has(h)); return p.length ? [el("ol", p.map(x => el("li", [el("span", [el("b", x.n), el("small", x.ket)]), el("em", x.st)])), "kartu dh-ringkas"), tautan("Buka Monitoring", "./?d=pekerjaan", "btn g")] : [el("p", "Tidak ada pekerjaan 2027 yang menyebut nama halte ini.", "kartu kosong")]; }) : "",
      izin.halte ? blok("Kata pelanggan", Halte.tentang(PORTAL_CONFIG, [h.n, ...h.lain]), d => suara(h, d)) : "",
      el("section", [el("h2", h.b.length > 1 ? `Rincian ${h.b.length} bagian bangunan` : "Rincian bangunan"), tabelBangunan(h)], "pk-bg")];
  }

  function gambar() {
    const n = new URLSearchParams(location.search).get("h"), h = n && cariHalte(n);
    $("#datahalte-isi").replaceChildren(el("div", h ? profil(h) : [n ? el("p", `Halte "${n}" tidak ada di data ini.`, "kartu kosong") : "", ...daftar()], "in pk-in"));
    document.title = (h ? h.n + " · " : "") + "Portal Prasarana";
    return h;
  }

  window.DataHalte = {
    siapkan(i) { izin = i || {}; ambil().catch(() => {}); },
    adaData: () => Boolean(data),
    async buka(i) { izin = i || {}; await ambil(); const h = gambar(); return () => { if (h) $("#datahalte-isi h2").focus({ preventScroll: true }); else if (dariDaftar) { dariDaftar = false; scrollTo(0, gulir); } }; },
    // Dipakai Voice of Halte: alamat profil untuk nama halte, atau null bila tidak ada.
    // Luas menurut Master Data Halte bila berbeda dengan Voice of Halte.
    async luasLain(n) { await ambilLuas(); const h = cariHalte(n); return h && h.luas && beda(h) ? m2(h.luas) : null; },
    // Dipakai peta di Beranda: letak dan luas tiap halte, dan pekerjaan yang menyebut namanya.
    async peta() { await ambil(); return data.halte.map(h => ({ n: h.n, lain: h.lain, luas: h.luas, xy: (h.b.find(b => b.j === "Halte" && b.xy) || h.b.find(b => b.xy))?.xy })); },
    async pekerjaan() { const [, l] = await Promise.all([ambil(), Pekerjaan.ringkas()]), m = new Map(); for (const p of l) for (const h of sebut(p.n)) m.set(h.n, [...(m.get(h.n) || []), p]); return m; },
    async alamat(n) { await ambil(); const h = cariHalte(n); return h ? alamat(h.n) : null; }, ke
  };
})();
