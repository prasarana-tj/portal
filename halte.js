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

  // Halte kuning meluncur di garis koridor mengikuti gulir: berangkat saat bagian berikutnya mulai terlihat
  // di bawah layar, dan tiba saat bagian itu sampai di bawah menu.
  let lepas = null;
  function ikutGulir(wadah) {
    lepas?.abort(); lepas = new AbortController();
    const nav = wadah.querySelector(".lekat .pergi"); if (!nav) return;
    const titik = [...nav.querySelectorAll("[data-go]")].map(b => ({ b, e: document.getElementById(b.dataset.go) })).filter(t => t.e);
    if (!titik.length) return;
    const tinggi = parseFloat(getComputedStyle(titik[0].e).scrollMarginTop) || 0, tenang = matchMedia("(prefers-reduced-motion:reduce)"), akhir = titik.length - 1;
    let bingkai = 0, geserMenu = false;
    const hitung = () => {
      bingkai = 0;
      if (!nav.isConnected || !nav.clientWidth) return;
      // Baca semua ukuran dulu, baru menulis, supaya gulir tetap ringan.
      const y = scrollY, layar = innerHeight, maks = document.documentElement.scrollHeight - layar;
      const tiba = titik.map(({ e }, i) => Math.min(y + e.getBoundingClientRect().top - tinggi, maks - (akhir - i) * 60));
      const tengah = titik.map(({ b }) => b.offsetLeft + b.offsetWidth / 2), kiri = nav.scrollLeft, lebar = nav.clientWidth, ujung = nav.scrollWidth - lebar;
      let i = 0; while (i < akhir && y >= tiba[i + 1] - 1) i++;
      let x = tengah[i], aktif = i;
      if (i < akhir) {
        const mulai = Math.max(tiba[i], tiba[i + 1] - layar * .85), t = Math.min(1, Math.max(0, (y - mulai) / Math.max(1, tiba[i + 1] - mulai)));
        x += (tengah[i + 1] - x) * t; if (t >= .5) aktif = i + 1;
      }
      titik.forEach(({ b }, n) => { const v = String(n === aktif); if (b.getAttribute("aria-current") !== v) b.setAttribute("aria-current", v); });
      nav.style.setProperty("--geser", (tenang.matches ? 0 : x - tengah[aktif]).toFixed(1) + "px");
      // Di layar sempit menunya ikut bergeser dengan halus supaya halte selalu terlihat.
      if (geserMenu && ujung > 0) {
        const beda = Math.min(ujung, Math.max(0, x - lebar / 2)) - kiri;
        if (Math.abs(beda) > 1) { nav.scrollLeft = kiri + (tenang.matches || Math.abs(beda) < 6 ? beda : beda * .2); if (!tenang.matches) minta(); return; }
      }
      geserMenu = false;
    };
    const minta = () => { bingkai ||= requestAnimationFrame(hitung); };
    const opsi = { passive: true, signal: lepas.signal };
    addEventListener("scroll", () => { geserMenu = true; minta(); }, opsi);
    addEventListener("resize", () => { geserMenu = true; minta(); }, opsi);
    // Menu yang sedang digeser dengan jari tidak ditarik kembali.
    nav.addEventListener("pointerdown", () => { geserMenu = false; }, opsi);
    const ubah = new MutationObserver(hitung), ukuran = new ResizeObserver(minta);
    ubah.observe(nav, { subtree: true, attributeFilter: ["aria-current"] }); ukuran.observe(nav); ukuran.observe(wadah);
    lepas.signal.addEventListener("abort", () => { ubah.disconnect(); ukuran.disconnect(); cancelAnimationFrame(bingkai); });
  }

  // Isi penting dulu: tabel panjang, catatan, dan rincian uji dibuka saat diperlukan. Tidak ada isi yang dihapus.
  const buat = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks) e.textContent = teks; return e; };
  function lipat(judul, isi, saatBuka) {
    const d = buat("details", "tutupan"); isi[0].before(d); d.append(buat("summary", "", judul), ...isi);
    if (saatBuka) d.addEventListener("toggle", () => { if (d.open) saatBuka(); });
  }
  function ringkas(wadah, satu) {
    // Dari kepala halaman langsung ke pencarian halte atau rekomendasi, tanpa menggulir.
    const atas = wadah.querySelector(".atas .m"), langkah = wadah.querySelector("#langkah");
    if (atas) {
      const p = buat("div", "pintas"), cari = buat("button", "", "Cari halte"); cari.type = "button";
      cari.addEventListener("click", () => { const i = wadah.querySelector("[data-draw=cari] input"); if (!i) return; i.focus({ preventScroll: true }); i.scrollIntoView({ block: "center" }); });
      p.append(cari);
      if (langkah) { const r = buat("button", "g", "Lihat rekomendasi"); r.type = "button"; r.addEventListener("click", () => langkah.scrollIntoView()); p.append(r); }
      atas.after(p);
    }
    for (const isi of wadah.querySelectorAll("table.rj tbody")) {
      const t = isi.closest("table"), n = isi.rows.length; if (n <= 7) continue;
      const b = buat("button", "kcl semua"); b.type = "button";
      const atur = pendek => { t.classList.toggle("pendek", pendek); b.textContent = pendek ? `Tampilkan semua ${n} halte` : "Ringkas"; b.setAttribute("aria-expanded", String(!pendek)); };
      b.addEventListener("click", () => { const tutup = !t.classList.contains("pendek"); atur(tutup); if (tutup) b.scrollIntoView({ block: "center" }); });
      atur(true); t.parentElement.after(b);
    }
    for (const p of wadah.querySelectorAll(".bg p.m")) {
      if (p.textContent.length < 220 || p.closest("details,li,#uji") || p.previousElementSibling?.matches("h2,h3")) continue;
      lipat("Cara membaca angka ini", [p]);
    }
    const uji = [...wadah.querySelectorAll("#uji > .dua, #uji > .tiga")];
    if (uji.length) lipat("Lihat cara dan hasil ujinya", uji, () => satu("uiv"));
  }

  // Panel satu halte menautkan ke profilnya di Data halte: luas, fasilitas, dan kondisi bangunannya.
  async function keDataHalte(el) {
    const h = el.querySelector(".pf > h2"); if (!h || !window.DataHalte) return;
    let u = null; try { u = await DataHalte.alamat(h.textContent); } catch { return; }
    if (!u || !h.isConnected || h.nextElementSibling?.matches(".ke-data")) return;
    const a = document.createElement("a"); a.className = "ke-data"; a.href = u; a.textContent = "Luas, fasilitas, dan pekerjaannya";
    a.addEventListener("click", e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); DataHalte.ke(u); });
    h.after(a);
    const lain = await DataHalte.luasLain(h.textContent).catch(() => null); if (!lain || !a.isConnected) return;
    const p = document.createElement("p"); p.className = "luas-lain"; p.textContent = `Luas menurut Master Data Halte: ${lain}. Angka luas dan kepadatan di bawah memakai versi Voice of Halte.`; a.after(p);
  }

  let pengamat = null, terpasang = false;
  function pasang(wadah, data) {
    pengamat?.disconnect();
    wadah.replaceChildren(...bersih(data.teks.badan));
    // Urutan seperti Timesheet: menu, garis koridor, lalu judul halaman di atas isi.
    const pg = wadah.querySelector(".pg"), menu = pg?.querySelector(":scope > .lekat"), atas = pg?.querySelector(":scope > .atas"), garis = pg?.querySelector(":scope > .strip");
    if (menu && atas) { pg.prepend(menu); if (garis) menu.append(garis); atas.classList.remove("malam", "kepala"); menu.after(atas); }
    // Footer halaman diganti footer bersama; tanggal datanya ikut dipindahkan.
    const kaki = pg?.querySelector(":scope > .kaki"), tgl = document.querySelector("#kaki-data");
    if (kaki && tgl) { tgl.textContent = kaki.querySelector(".m")?.textContent || ""; tgl.hidden = !tgl.textContent || !wadah.offsetParent; kaki.remove(); }
    // Pengaman: data uji tidak boleh terbaca sebagai data asli. Hilang sendiri setelah data asli masuk.
    if (Object.values(data).some(t => Array.isArray(t.isi) && t.isi.some(r => r.some(v => /^Halte Contoh \d+$/.test(v))))) {
      const p = document.createElement("p"); p.setAttribute("role", "alert");
      p.style.cssText = "margin:0;padding:14px 32px;background:#FFF1C2;color:#0B1B3A;font-weight:700;text-align:center";
      p.textContent = "Sebagian besar angka di halaman ini masih data contoh. Jangan dipakai. Data asli sedang disiapkan."; wadah.prepend(p);
    }
    const gambar = new Map(); let siap = false;
    const satu = nama => {
      for (const el of wadah.querySelectorAll(`[data-draw="${nama}"]`)) {
        try { gambar.get(nama)(el); if (nama === "sisi") keDataHalte(el); } catch (e) { console.error(nama, e); el.textContent = "Bagian ini belum bisa digambar."; }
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
    siap = true; semua(); ringkas(wadah, satu);
    let lebar = wadah.clientWidth, jeda = 0;
    pengamat = new ResizeObserver(() => { const l = wadah.clientWidth; if (!l || l === lebar) return; clearTimeout(jeda); jeda = setTimeout(() => { lebar = l; semua(); }, 150); });
    pengamat.observe(wadah);
    document.fonts?.ready.then(() => siap && satu("peta"));
    ikutGulir(wadah);
  }

  // Sumber utama: skrip Google yang memeriksa bukti login sebelum mengirim data (gzip, base64).
  const buka = async teks => {
    const bita = Uint8Array.from(atob(teks), h => h.charCodeAt(0));
    return JSON.parse(await new Response(new Blob([bita]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
  };
  async function dariSkrip(alamat) {
    const minta = async baru => (await fetch(alamat, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", body: JSON.stringify(await Masuk.kredensial(baru)) })).json();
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
    terbuka: () => terpasang,
    // Untuk Beranda: empat halte dengan akun netizen terbanyak, dan tanggal akhir datanya.
    async cuplikan(c) {
      const d = await ambil(c), atas = tabel(d.titik).map(t => ({ nama: t.titik, akun: Number(t.netizen) || 0 })).filter(t => t.akun).sort((a, b) => b.akun - a.akun).slice(0, 4);
      if (!atas.length) throw new Error("DATA_RUSAK");
      return { atas, sampai: (String(d.teks.badan).match(/sampai (\d{1,2} [A-Z][a-z]+ \d{4})/) || [])[1] || "" };
      },
    // Untuk profil halte: ringkasan, kapasitas, dan laporan pelanggan. Halte bisa tercatat dengan nama lain di sini.
    async tentang(c, nama) {
      const d = await ambil(c), isi = id => d[id] ? tabel(d[id]) : [], satu = id => nama.map(n => isi(id).find(r => r.titik === n)).filter(Boolean).pop();
      const titik = satu("titik"), prasarana = satu("prasarana");
      return { titik, prasarana, nama: (titik || prasarana)?.titik, laporan: isi("laporan").filter(r => nama.includes(r.halte)).sort((a, b) => b.tanggal.localeCompare(a.tanggal)) };
    },
    // Luas per halte menurut Voice of Halte.
    async luas(c) { const d = await ambil(c); return new Map((d.prasarana ? tabel(d.prasarana) : []).map(r => [r.titik, +r.luas || 0])); },
    // Membuka satu halte di peta, lewat kotak pencarian yang sama dengan yang dipakai orang.
    pilih(nama) {
      const w = document.querySelector("#halte-isi [data-draw=cari]"), i = w?.querySelector("input"); if (!i) return;
      i.value = nama; i.dispatchEvent(new Event("input"));
      [...w.querySelectorAll("li")].find(l => l.firstChild?.textContent === nama)?.click();
      i.blur(); document.querySelector("#peta")?.scrollIntoView();
    },
    async buka(c, saatData) {
      if (terpasang) return;
      const [umum] = await Promise.all([ambil(c), siapkanAlat()]);
      await saatData?.();
      if (terpasang) return;
      pasang(document.querySelector("#halte-isi"), umum);
      terpasang = true;
    }
  };
})();
