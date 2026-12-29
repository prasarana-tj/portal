// Memuat Voice of Halte: data dari SharePoint, lalu peta dan grafiknya (voh.js).
(() => {
  const D3 = ["https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js", "sha384-CjloA8y00+1SDAUkjs099PVfnY2KmDC2BZnws9kh8D/lX1s46w6EPhpXdqMfjK6i"];
  const TAG = new Set("a b br button circle col colgroup dd details dialog div dl dt em footer g h1 h2 h3 header i img li line nav ol option p path rect section select small span strong summary svg table tbody td text th thead tr u ul".split(" "));

  const skrip = (src, integrity) => new Promise((ya, gagal) => {
    const s = document.createElement("script");
    s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = "anonymous"; }
    s.onload = ya; s.onerror = () => gagal(new Error("SKRIP"));
    document.head.append(s);
  });
  let alat;
  const siapkanAlat = () => alat ??= Promise.all([window.d3 || skrip(...D3), window.VoHGambar || skrip("voh.js?v=20261229")]).catch(e => { alat = null; throw e; });

  // Satu bagian data dipotong menjadi beberapa baris: Title = nama, Bagian = nomor urut, Isi = potongan JSON.
  function susun(baris) {
    const kelompok = new Map();
    for (const b of baris) if (b.Title) { if (!kelompok.has(b.Title)) kelompok.set(b.Title, []); kelompok.get(b.Title).push(b); }
    const hasil = {};
    for (const [nama, potongan] of kelompok) {
      potongan.sort((a, b) => a.Bagian - b.Bagian);
      const urut = potongan.every((b, i) => Number(b.Bagian) === i + 1), jumlah = Number(potongan[0].Jumlah);
      if (!urut || (jumlah && jumlah !== potongan.length)) throw new Error("DATA_RUSAK");
      try { hasil[nama] = JSON.parse(potongan.map(b => b.Isi).join("")); } catch { throw new Error("DATA_RUSAK"); }
    }
    return hasil;
  }
  // Tabel disimpan ringkas: {kolom: [...], isi: [[...], ...]}. Semua nilai dibaca sebagai teks.
  const tabel = t => t.isi.map(r => Object.fromEntries(t.kolom.map((k, i) => [k, r[i] == null ? "" : String(r[i])])));

  // Hanya elemen dan atribut tampilan yang diterima dari isi halaman.
  function bersih(html) {
    const isi = new DOMParser().parseFromString(html, "text/html").body;
    for (const e of [...isi.querySelectorAll("*")]) {
      if (!TAG.has(e.localName)) { e.remove(); continue; }
      for (const { name, value } of [...e.attributes]) {
        const aman = name === "href" ? /^https:\/\//.test(value) : name === "src" ? /^data:image\/(png|jpeg);base64,/.test(value) : !/^on|^xlink|^form|^srcdoc/.test(name) && !/url\s*\(/i.test(value);
        if (!aman) e.removeAttribute(name);
      }
      if (e.localName === "a") { e.target = "_blank"; e.rel = "noopener noreferrer"; }
    }
    return [...isi.childNodes];
  }

  const unduh = { save: async ({ filename, data }) => {
    const u = URL.createObjectURL(data), a = document.createElement("a");
    a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  } };

  let pengamat = null, terpasang = false;
  function pasang(wadah, data) {
    pengamat?.disconnect();
    wadah.replaceChildren(...bersih(data.teks.badan));
    // Urutan seperti Timesheet: menu, garis koridor, lalu judul halaman di atas isi.
    const pg = wadah.querySelector(".pg"), menu = pg?.querySelector(":scope > .lekat"), atas = pg?.querySelector(":scope > .atas"), garis = pg?.querySelector(":scope > .strip");
    if (menu && atas) { pg.prepend(menu); if (garis) menu.append(garis); atas.classList.remove("malam", "kepala"); menu.after(atas); }
    // Pengaman: data uji tidak boleh terbaca sebagai data asli. Hilang sendiri setelah data asli masuk.
    if (Object.values(data).some(t => Array.isArray(t.isi) && t.isi.some(r => r.some(v => /^Halte Contoh \d+$/.test(v))))) {
      const p = document.createElement("p"); p.setAttribute("role", "alert");
      p.style.cssText = "margin:0;padding:14px 32px;background:#FFF1C2;color:#0B1B3A;font-weight:700;text-align:center";
      p.textContent = "Sebagian besar angka di halaman ini masih data contoh. Jangan dipakai. Data asli sedang disiapkan."; wadah.prepend(p);
    }
    const gambar = new Map(); let siap = false;
    const satu = nama => {
      for (const el of wadah.querySelectorAll(`[data-draw="${nama}"]`)) {
        try { gambar.get(nama)(el); } catch (e) { console.error(nama, e); el.textContent = "Bagian ini belum bisa digambar."; }
      }
    };
    const semua = () => { for (const nama of gambar.keys()) satu(nama); };
    const tabelJadi = new Map();
    const dash = {
      data(id) {
        if (!data[id]) return { status: "error" };
        if (!tabelJadi.has(id)) tabelJadi.set(id, tabel(data[id]));
        return { status: "ok", data: tabelJadi.get(id) };
      },
      draw(nama, f) { if (f) gambar.set(nama, f); else if (siap && gambar.has(nama)) satu(nama); }
    };
    window.VoHGambar(dash, { use: async n => n === "downloads" ? unduh : null }, data.teks);
    siap = true; semua();
    let lebar = wadah.clientWidth, jeda = 0;
    pengamat = new ResizeObserver(() => { const l = wadah.clientWidth; if (!l || l === lebar) return; clearTimeout(jeda); jeda = setTimeout(() => { lebar = l; semua(); }, 150); });
    pengamat.observe(wadah);
    document.fonts?.ready.then(() => siap && satu("peta"));
  }

  // Sumber utama: skrip Google yang memeriksa bukti login sebelum mengirim data (gzip, base64).
  const buka = async teks => {
    const bita = Uint8Array.from(atob(teks), h => h.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([bita]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  };
  async function dariSkrip(alamat) {
    const minta = async baru => (await fetch(alamat, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", body: JSON.stringify({ bukti: await Masuk.bukti(baru) }) })).json();
    let h = await minta(false);
    if (h.galat === "LOGIN") h = await minta(true);
    if (h.galat) throw new Error(h.galat);
    return [susun(await buka(h.umum)), h.khusus ? susun(await buka(h.khusus)) : {}];
  }
  // Komentar asli ada di List terpisah. Tamu tidak punya akses, dan dashboard tetap terbuka tanpa isi komentar.
  const dariSharePoint = nama => Promise.all([
    Masuk.baris(nama.data).then(susun),
    Masuk.baris(nama.suara).then(susun).catch(e => { if (e.message === "AKSES" || e.message === "TIDAK_ADA") return {}; throw e; })
  ]);

  // Data hanya disimpan di memori tab ini, tidak di penyimpanan browser. Kegagalan tidak disimpan, supaya bisa dicoba lagi.
  let data = null;
  const ambil = c => data ??= (async () => {
    const [umum, khusus] = await (c.skrip ? dariSkrip(c.skrip) : dariSharePoint(c.sharepoint.halte));
    for (const [id, kolom] of Object.entries(khusus)) {
      const t = umum[id]; if (!t) continue;
      for (const [k, nilai] of Object.entries(kolom)) {
        const i = t.kolom.indexOf(k);
        if (i < 0 || nilai.length !== t.isi.length) throw new Error("DATA_RUSAK");
        t.isi.forEach((r, n) => { r[i] = nilai[n]; });
      }
    }
    if (!Object.keys(umum).length) throw new Error("BELUM_ADA");
    if (!umum.teks) throw new Error("DATA_RUSAK");
    return umum;
  })().catch(e => { data = null; throw e; });

  window.Halte = {
    // Dipanggil lebih awal supaya halaman cepat terbuka. Galat di sini diabaikan; buka() mencoba lagi dan menampilkannya.
    siapkanAlat() { siapkanAlat().catch(() => {}); },
    siapkanData(c) { if (c.skrip) ambil(c).catch(() => {}); },
    async buka(c) {
      if (terpasang) return;
      const [umum] = await Promise.all([ambil(c), siapkanAlat()]);
      if (terpasang) return;
      pasang(document.querySelector("#halte-isi"), umum);
      terpasang = true;
    }
  };
})();
