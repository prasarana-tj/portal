// Pemeriksaan kiriman gambar. Berkas ini dipakai di dua tempat: di browser sebelum mengunggah, dan di script Google saat kiriman diterima.
// Aturan isinya (pola nomor, kelengkapan per tahap) datang dari script setelah masuk, jadi tidak tertulis di sini.
var Periksa = (() => {
  const AKHIR = ["dwg", "dxf", "pdf", "skp", "ifc", "rvt", "xlsx", "xls", "docx", "doc", "pptx", "csv", "zip", "jpg", "jpeg", "png", "txt"];
  const akhiran = n => (/\.([a-z0-9]{1,5})$/i.exec(n) || [, ""])[1].toLowerCase();

  // Membaca nama berkas apa adanya: yang dikenali diambil, yang tidak dikenali dibiarkan kosong supaya diisi orangnya.
  function baca(std, nama) {
    const a = akhiran(nama), pokok = nama.slice(0, nama.length - (a ? a.length + 1 : 0)).toUpperCase().replace(/[\s_]+/g, "_"), p = { nama, a, jenis: "", nomor: "", rev: null, kode: "", tahap: "" };
    const kode = /(?:^|_)(TJ\d{2}-[A-Z]{3})(?=_|$)/.exec(pokok); if (kode) p.kode = kode[1];
    const rev = /(?:^|[_-])R(?:EV)?[._-]?(\d{1,2})(?=_|$)/.exec(pokok); if (rev) p.rev = Number(rev[1]);
    const t = pokok.split("_").find((x, i) => i < 3 && std.tahap.some(y => y[0] === x)); if (t) p.tahap = t;
    if (/^X-/.test(pokok)) return { ...p, jenis: "lain", rev: null };
    const sd = new RegExp("(?:^|_)" + (p.tahap === "SD" ? "(?:SD_)?(?:SD-)?" + std.nomorSD.slice(3) : std.nomorSD) + "(?=_|$)").exec(pokok);
    if (sd) return { ...p, jenis: "lembar", tahap: "SD", nomor: `SD-${sd[1]}-${sd[2]}-${sd[3]}${sd[4]}-${sd[5]}` };
    const no = new RegExp("(?:^|_)(" + std.nomor + ")(?=_|$)").exec(pokok);
    if (no) return { ...p, jenis: "lembar", nomor: no[1] };
    const bagian = pokok.split("_");
    const dok = Object.keys(std.dokumen).find(k => bagian.includes(k)); if (dok) return { ...p, jenis: "dok", nomor: dok };
    const set = bagian.find(x => Object.prototype.hasOwnProperty.call(std.disiplin, x)); if (set && a === "pdf") return { ...p, jenis: "set", nomor: set };
    return p;
  }
  const nomorSah = (std, n) => new RegExp("^(?:" + std.nomor + "|" + std.nomorSD + ")$").test(n);
  const disiplin = n => n.replace(/^SD-/, "").slice(0, 2);
  const kelompok = n => (/^(?:SD-)?[A-Z]{2}-[A-Z]\d{2}-(\d{2})/.exec(n) || [, ""])[1];

  // Aturan untuk satu proyek: standar menjadi isian awal, lalu mengikuti kontraknya.
  // atur = { butir: { w, c } } mengganti wajib atau tidaknya per tahap beserta alasannya; tambah = butir dari kontrak: satu lembar tertentu, atau satu dokumen.
  function untuk(std, proyek) {
    const atur = proyek.atur || {}, tambah = proyek.tambah || [], dokumen = { ...std.dokumen }; for (const t of tambah) if (t.dok) dokumen[t.id] = t.n;
    const butir = [...std.butir.filter(b => b.dok || proyek.disiplin.includes("AR")), ...proyek.disiplin.filter(d => d !== "AR" && d !== "UM").map(d => ({ id: "D-" + d, n: "Gambar " + std.disiplin[d].toLowerCase(), d, w: "AWWWW" }))].map(b => atur[b.id] ? { ...b, asal: b.w, w: atur[b.id].w, c: atur[b.id].c } : b);
    return { ...std, dokumen, butir: [...butir, ...tambah.map(t => ({ ...t, kontrak: 1 }))] };
  }
  const TAHAP = { KONSEP: 0, BED: 1, DED: 2, TENDER: 3, ASBUILT: 4 };
  // Kode dokumen tambahan untuk nama berkas, misalnya "Penyelidikan tanah" menjadi PENYELIDIKAN-TANAH.
  const kodeDokumen = n => n.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24).replace(/-$/, "");

  // Nama berkas menurut standar. Yang disimpan selalu nama ini, apa pun nama aslinya.
  function namaBaku(p, kode, tahap, tanggal) {
    if (p.jenis === "lain") return p.nama.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").slice(0, 120);
    const r = "_R" + p.rev;
    return `${kode}_${tahap}_${tahap === "SD" ? p.nomor.replace(/^SD-/, "") : p.nomor}${r}${p.jenis === "set" ? "_" + tanggal.replace(/-/g, "") : ""}.${p.a}`;
  }

  // Judul yang diusulkan: dari daftar gambar proyek, lalu daftar lembar baku, lalu nama butir kelengkapannya.
  function judul(std, dok, nomor) {
    if (dok[nomor]) return dok[nomor].j;
    if (std.dokumen[nomor]) return std.dokumen[nomor];
    return std.judul[nomor] || "";
  }

  const cocok = (b, nomor, jdl) => {
    if (b.dok) return nomor === b.id;
    if (b.nomor) return nomor === b.nomor;
    if (b.d) return !/^SD-/.test(nomor) && disiplin(nomor) === b.d && kelompok(nomor) !== "";
    if (!/^(SD-)?AR-/.test(nomor) || kelompok(nomor) !== b.g) return false;
    return !b.k || b.k.some(k => jdl.toLowerCase().includes(k));
  };
  // Kelengkapan satu tahap menurut aturan proyek (hasil untuk): isi = [{nomor, j}] gabungan yang sudah diterima dan yang akan dikirim.
  function lengkap(std, tahap, isi) {
    const i = TAHAP[tahap]; if (i === undefined) return [];
    return std.butir.filter(b => b.w[i] !== "-" || b.asal && b.asal[i] === "W").map(b => ({ id: b.id, n: b.n, w: b.w[i], kontrak: !!b.kontrak, ada: isi.filter(x => cocok(b, x.nomor, x.j || "")).length, lewati: b.w[i] === "-" ? b.c || "Tidak diminta kontrak ini" : "" }));
  }
  const kurang = l => l.filter(b => b.w === "W" && !b.ada && !b.lewati);

  // Memeriksa daftar berkas. Tiap berkas mendapat daftar temuan: salah menahan pengiriman, awas hanya mengingatkan.
  function berkas(std, proyek, tahap, daftar) {
    const kunci = {}, pdfSet = new Set(daftar.filter(p => p.jenis === "set").map(p => p.nomor)), pdf = new Set(daftar.filter(p => p.jenis === "lembar" && p.a === "pdf").map(p => p.nomor)), revisi = {};
    return daftar.map(p => {
      const t = [], salah = k => t.push(["salah", k]), awas = k => t.push(["awas", k]);
      if (!p.tanpa && !AKHIR.includes(p.a)) salah("Jenis berkas ini tidak diterima.");
      if (!p.tanpa && !p.ukuran) salah("Berkas ini kosong.");
      if (p.jenis === "lain") { const k = p.nama.toLowerCase(); if (kunci[k]) salah("Nama berkas ini dipilih dua kali."); kunci[k] = 1; return t; }
      if (!p.jenis) { salah("Nomor lembar belum dikenali. Isi nomornya, atau jadikan lampiran."); return t; }
      if (p.jenis === "lembar" && !nomorSah(std, p.nomor)) { salah("Nomor lembar belum sesuai pola, misalnya AR-H01-0301."); return t; }
      if (p.jenis === "lembar" && !std.disiplin[disiplin(p.nomor)]) salah(`Kode disiplin ${disiplin(p.nomor)} tidak ada di standar.`);
      if (p.jenis === "lembar" && (tahap === "SD") !== /^SD-/.test(p.nomor)) salah(tahap === "SD" ? "Nomor shop drawing diawali SD-." : "Nomor SD- hanya untuk shop drawing.");
      if (p.tanpa && !pdfSet.has(disiplin(p.nomor))) salah(`Tambahkan PDF gabungan ${disiplin(p.nomor)} yang memuat lembar ini.`);
      if (!Number.isInteger(p.rev) || p.rev < 0 || p.rev > 99) { salah("Revisi belum diisi. Kiriman pertama adalah R0."); return t; }
      if (p.jenis !== "set" && !(p.judul || "").trim()) salah("Judul lembar belum diisi.");
      const k = p.jenis + p.nomor + "." + p.a; if (kunci[k]) salah("Ada dua berkas untuk lembar dan jenis yang sama."); kunci[k] = 1;
      if (p.jenis !== "set") {
        if (revisi[p.nomor] !== undefined && revisi[p.nomor] !== p.rev) salah("Revisinya berbeda dengan berkas lain untuk lembar ini."); revisi[p.nomor] = p.rev;
        const d = proyek.dok[p.nomor], v = d && d.v[d.v.length - 1];
        if (d && d.batal) salah("Nomor ini sudah dibatalkan dan tidak dipakai lagi.");
        else if (v) {
          if (p.rev <= v.r) salah(`R${v.r} sudah pernah dikirim. Pakai R${v.r + 1}.`);
          else { if (p.rev > v.r + 1) awas(`Revisi melompat dari R${v.r} ke R${p.rev}.`); if (!v.s) awas(`R${v.r} masih diperiksa dan akan digantikan.`); }
        } else if (p.rev > 0) awas(`Lembar ini belum pernah diterima, biasanya mulai dari R0.`);
      }
      if (p.kode && p.kode !== proyek.kode) awas(`Nama berkas memakai kode ${p.kode}, bukan ${proyek.kode}.`);
      if (p.tahap && p.tahap !== tahap && !(p.tahap === "SD" && tahap === "SD")) awas(`Nama berkas menyebut tahap ${p.tahap}.`);
      if (p.a === "dwg" && p.jenis === "lembar" && !pdf.has(p.nomor) && !pdfSet.has(disiplin(p.nomor))) awas("PDF-nya belum ada.");
      return t;
    });
  }
  return { untuk, TAHAP, kodeDokumen, baca, berkas, lengkap, kurang, judul, namaBaku, disiplin, kelompok, nomorSah, akhiran, AKHIR };
})();
