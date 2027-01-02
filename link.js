// URL Shortener: membuat, mengatur, menghitung, dan kode QR. Aturannya diperiksa script Google "URL Shortener"; halaman ini hanya menampilkan hasilnya.
(() => {
  const $ = s => document.querySelector(s), K = PORTAL_CONFIG.link;
  // Link yang dibawa tombol bookmark ada di bagian # alamat, jadi tidak pernah terkirim ke server. Disimpan dulu, karena login bisa memindahkan halaman.
  const TITIP = "portal-link-titip";
  if (location.hash.startsWith("#u=")) {
    try { sessionStorage.setItem(TITIP, decodeURIComponent(location.hash.slice(3)).slice(0, 2000)); } catch {}
    history.replaceState(null, "", location.pathname + location.search);
  }
  const el = (tag, isi, kelas, sifat) => { const e = document.createElement(tag); if (isi != null) e.append(...[].concat(isi).filter(x => x != null && x !== "")); if (kelas) e.className = kelas; for (const k in sifat) e.setAttribute(k, sifat[k]); return e; };
  const PESAN = {
    URL: "Tempel link lengkapnya, yang diawali https://.", NAMA: "Nama pendek berisi 3 sampai 40 huruf atau angka. Pisahkan kata dengan tanda hubung.",
    NAMA_DIPAKAI: "Nama itu sudah dipakai link lain. Coba nama lain.", TANGGAL: "Pilih tanggal mulai hari ini. Untuk berkas yang bisa dibuka siapa pun, paling lama satu tahun dari sekarang.",
    PERLU_TANGGAL: "Isi tanggal berhentinya, karena berkas ini mungkin bisa dibuka tanpa login.",
    JADI_TERBUKA: "Berkas baru itu mungkin bisa dibuka tanpa login, sedangkan nama pendek ini mudah ditebak orang. Buat link baru untuk berkas itu.",
    LAIN_TERBUKA: "Salah satu alamat di pengaturan tambahan menuju berkas yang mungkin bisa dibuka tanpa login. Pakai alamat lain.",
    SANDI_PENDEK: "Kata sandi berisi 6 sampai 60 huruf atau angka.", JUMLAH: "Batas dibuka diisi angka, mulai dari 1.",
    BATAS: "Terlalu banyak link dalam satu jam. Coba lagi nanti.", PENUH: "Tempat penyimpanan penuh. Hapus link yang sudah tidak dipakai.",
    TIDAK_ADA: "Link ini sudah berubah. Muat ulang halaman.", LOGIN: "Login perlu diperbarui. Tekan Keluar, lalu masuk kembali.", TIDAK_TERDAFTAR: "Akun Anda belum terdaftar di portal."
  };
  const kata = e => PESAN[e.message] || "Belum berhasil. Periksa koneksi, lalu coba lagi.";
  const alamat = n => K.alamat + n, tampak = n => alamat(n).replace(/^https:\/\//, "");
  const tgl = t => new Date(t + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const hari = n => { const d = new Date(Date.now() + n * 864e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const keadaan = x => x.mati ? "Dimatikan" : x.berakhir && x.berakhir < hari(0) || x.batas && x.dibuka >= x.batas ? "Tidak berlaku lagi" : "";
  const angka = n => n.toLocaleString("id-ID");
  // Jumlah dibuka per hari, yang terakhir hari ini. Server menyimpannya sampai tanggal terakhir dibuka saja.
  function perHari(x, n) { const l = x.hari ? x.hari.split(",").map(Number) : [], jeda = x.terakhir ? Math.round((Date.parse(hari(0)) - Date.parse(x.terakhir)) / 864e5) : 0; return [...Array(n).fill(0), ...l, ...Array(Math.max(0, jeda)).fill(0)].slice(-n); }
  const jumlah = l => l.reduce((a, b) => a + b, 0);

  async function kirim(isi) {
    const r = await (await fetch(K.skrip, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", body: JSON.stringify(isi) })).json();
    if (r.galat) throw new Error(r.galat);
    return r;
  }
  async function minta(aksi, isi = {}) {
    try { return await kirim({ ...isi, aksi, ...await Masuk.kredensial() }); }
    catch (e) { if (e.message !== "LOGIN") throw e; return kirim({ ...isi, aksi, ...await Masuk.kredensial(true) }); }
  }

  /* ---------- kode QR: koreksi galat tertinggi, lambang menutup sekitar 6% ---------- */
  let pustaka = null;
  const muatQr = () => pustaka ||= new Promise((ok, gagal) => { const s = document.createElement("script"); s.src = "qr.js?v=" + K.rilisQr; s.onload = ok; s.onerror = () => { pustaka = null; gagal(new Error("QR")); }; document.head.append(s); });
  const NAVY = "#0B1B3A", BIRU = "#234E9B", TEPI = 4;
  async function modul(teks) { await muatQr(); const q = qrcode(0, "H"); q.addData(teks, "Byte"); q.make(); return q; }
  // Lambang Transjakarta bulat tanpa tulisan, digambar ulang dari logo resmi supaya tetap tajam di ukuran berapa pun. Satuannya 0 sampai 100.
  const LAMBANG = '<circle cx="50" cy="50" r="49.9" fill="' + BIRU + '"/><circle cx="50" cy="50" r="45.6" fill="#fff"/><circle cx="50" cy="50" r="42.5" fill="' + BIRU + '"/><g fill="#fff"><circle cx="41.4" cy="41.4" r="8"/><circle cx="58.6" cy="58.6" r="8"/><path d="M35.74 35.74 47.06 47.06 11.7 82.42.38 71.1zM64.26 64.26 52.94 52.94 88.3 17.58 99.62 28.9z"/></g>';
  // Kode QR sebagai SVG. Titik di bawah lambang tidak digambar.
  async function svg(teks) {
    const q = await modul(teks), n = q.getModuleCount(), s = n + 2 * TEPI, j = n * .135, gelap = (r, i) => i < n && q.isDark(r, i) && Math.hypot(r + .5 - n / 2, i + .5 - n / 2) > j + 1; let d = "";
    for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) if (gelap(r, i)) { let p = 1; while (gelap(r, i + p)) p++; d += `M${i + TEPI} ${r + TEPI}h${p}v1h-${p}z`; i += p; }
    return { n: s, isi: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="1200" height="1200"><path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="${NAVY}" shape-rendering="crispEdges" d="${d}"/><g transform="translate(${s / 2 - j} ${s / 2 - j}) scale(${j / 50})">${LAMBANG}</g></svg>` };
  }
  async function kanvas(teks, sisi) {
    const { n, isi } = await svg(teks), u = Math.max(1, Math.round(sisi / n)) * n, g = new Image(), c = document.createElement("canvas");
    await new Promise((ok, gagal) => { g.onload = ok; g.onerror = () => gagal(new Error("QR")); g.src = "data:image/svg+xml," + encodeURIComponent(isi.replace('width="1200" height="1200"', `width="${u}" height="${u}"`)); });
    c.width = c.height = u; c.getContext("2d").drawImage(g, 0, 0, u, u); return c;
  }
  function unduh(blob, nama) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }

  /* ---------- halaman ---------- */
  let data = null, jemput = null, jenis = "", urutPeriksa = 0, urutNama = 0, kelompok = "", tampakLink = [];
  const IKON = {
    tautan: "M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.3 1.3M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.3-1.3", awan: "M7 18h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4-1.2A4.7 4.7 0 0 0 7 18z", web: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9.5h17M3.5 14.5h17M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18",
    salin: "M9 9h10v11H9zM15 9V4H5v11h4", qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM16 16h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z", grafik: "M4 20h16M7 20v-7M12 20V5M17 20v-10", ubah: "M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3",
    jam: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2", kunci: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3", batas: "M5 12a7 7 0 1 1 7 7M5 12l-2-2M5 12l2-2M12 8v4l2 2", belok: "M4 7h9a4 4 0 0 1 4 4v8M13.5 15.5 17 19l3.5-3.5", hp: "M8 3h8v18H8zM11 18h2", tanda: "M4 12V4h8l8 8-8 8zM8 8h.01",
    orang: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5", cek: "M5 12.5l4.5 4.5L19 7.5", kirim: "M4 12 20 4l-5 16-3.5-6.5z", unduh: "M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14", tambah: "M12 5v14M5 12h14", tempel: "M8 5H5v16h14V5h-3M8 3h8v4H8z"
  };
  const ikon = n => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "lk-ik"); p.setAttribute("d", IKON[n]); s.append(p); return s; };
  const kabar = t => { const k = $("#link-kabar"); k.textContent = t; k.classList.add("ada"); clearTimeout(kabar.j); kabar.j = setTimeout(() => k.classList.remove("ada"), 3200); };
  async function salin(teks, tombol) {
    try { await navigator.clipboard.writeText(teks); kabar("Link tersalin, tinggal ditempel"); } catch { getSelection().selectAllChildren(tombol.closest("[data-link]").querySelector(".lk-nama")); kabar("Tekan Ctrl+C untuk menyalin"); }
  }
  const tombol = (isi, f, kelas = "teks") => { const b = el("button", isi, kelas, { type: "button" }); b.addEventListener("click", () => f(b)); return b; };
  // Hapus meminta tekan dua kali.
  const yakin = (teks, tanya, f) => tombol(teks, b => { if (b.dataset.yakin) return f(b); b.dataset.yakin = 1; b.textContent = tanya; b.classList.add("yakin"); setTimeout(() => { delete b.dataset.yakin; b.textContent = teks; b.classList.remove("yakin"); }, 4000); });
  const tautan = (isi, href, kelas) => el("a", isi, kelas, { href, target: "_blank", rel: "noopener noreferrer" });
  const SP = /^https:\/\/[^/]*(sharepoint\.com|1drv\.ms|onedrive\.live\.com)\//i;
  const butir = (i, t) => el("li", [ikon(i), el("span", t)]);

  /** Ringkasan di sebelah kode QR: siapa yang bisa membuka, sampai kapan, dan syaratnya. Dipakai pratinjau dan link jadi. */
  const syarat = x => el("ul", [
    x.jenis === "login" ? butir("orang", "Hanya orang yang Anda beri akses di SharePoint") : x.jenis ? butir("orang", x.jenis === "terbuka" && !x.umum ? "Siapa pun yang punya link ini" : "Siapa pun bisa membuka") : null,
    butir("jam", x.berakhir ? "Berlaku sampai " + tgl(x.berakhir) : "Berlaku terus"), x.sandi ? butir("kunci", "Perlu kata sandi") : null, x.batas ? butir("batas", `Paling banyak dibuka ${angka(+x.batas)} kali`) : null
  ], "lk-syarat");
  /** Kartu siap bagi: kode QR, link, dan semua cara membagikannya. */
  function bagikan(x, judul) {
    // Alamat di dalam QR diberi ?qr supaya jumlah yang memindai bisa dihitung terpisah.
    const q = el("div", null, "lk-qr"), a = alamat(x.nama), aq = a + "?qr";
    kanvas(aq, 440).then(c => { c.setAttribute("role", "img"); c.setAttribute("aria-label", "Kode QR " + tampak(x.nama)); q.replaceChildren(c); }).catch(() => q.replaceChildren(el("p", "Kode QR belum bisa dibuat. Muat ulang halaman.")));
    return el("div", [judul ? el("p", [ikon("cek"), judul], "lk-jadi") : null, q, el("p", tampak(x.nama), "lk-nama"), x.judul ? el("p", x.judul, "mut") : null,
      el("div", [tombol([ikon("salin"), "Salin link"], b => salin(a, b), "btn"), tautan([ikon("kirim"), "Kirim lewat WhatsApp"], "https://wa.me/?text=" + encodeURIComponent((x.judul ? x.judul + "\n" : "") + a), "btn g")], "lk-aksi"),
      el("div", [el("span", [ikon("unduh"), "Unduh kode QR"]), tombol("Gambar PNG", async () => (await kanvas(aq, 1200)).toBlob(b => unduh(b, "qr-" + x.nama + ".png"))), tombol("SVG untuk cetak", async () => unduh(new Blob([(await svg(aq)).isi], { type: "image/svg+xml" }), "qr-" + x.nama + ".svg"))], "lk-unduh"), syarat(x)], "lk-bagi", { "data-link": x.nama });
  }
  function hasil(x) { const w = $("#link-hasil"); w.classList.toggle("jadi", Boolean(x)); if (!x) { delete w.dataset.link; return pratinjau(); } w.dataset.link = x.nama; w.replaceChildren(bagikan(x, "Link siap dibagikan")); }
  let urutQr = 0;
  function pratinjau() {
    const w = $("#link-hasil"), f = F(); if (w.dataset.link) return;
    const v = Object.fromEntries(new FormData(f)), nama = rapiNama(v.nama), jaga = jenis === "terbuka" && !v.umum, n = (nama || "nama-pendek") + (jaga && nama ? "-xxxxxxxx" : "");
    let g = w.querySelector(".lk-qr");
    if (!g || !w.querySelector(".lk-contoh")) { g = el("div", [el("img", null, "", { alt: "" })], "lk-qr pudar"); w.replaceChildren(el("div", [el("p", "Pratinjau", "lk-contoh"), g, el("p", "", "lk-nama"), el("div")], "lk-bagi")); }
    w.querySelector(".lk-nama").replaceChildren(K.alamat.replace(/^https:\/\//, ""), el("b", n));
    w.querySelector(".lk-bagi>:last-child").replaceChildren(syarat({ jenis: jenis || (/^https:\/\/[^/]+\.[^/]/i.test(v.url.trim()) && !SP.test(v.url.trim()) ? "web" : ""), umum: v.umum, berakhir: /^20\d\d-/.test(v.berakhir) ? v.berakhir : "", sandi: v.sandi, batas: /^[1-9]\d*$/.test(v.batas) ? v.batas : "" }));
    const ini = ++urutQr; clearTimeout(pratinjau.j); pratinjau.j = setTimeout(async () => { try { const { isi } = await svg(alamat(nama || "nama-pendek") + "?qr"); if (ini === urutQr) g.firstChild.src = "data:image/svg+xml," + encodeURIComponent(isi); } catch (e) { console.error(e); } }, g.firstChild.src ? 180 : 0);
  }

  const kepala = (judul, d) => el("div", [el("h2", judul), Object.assign(el("button", "✕", "tutup", { type: "button", "aria-label": "Tutup" }), { onclick: () => d.close() })], "dialog-kop");
  function jendela(nama, isi) { const d = $("#link-ubah"); d.setAttribute("aria-label", nama); d.replaceChildren(isi(d)); d.showModal(); d.scrollTop = 0; }

  /** Batang per hari. Nilai tiap hari terbaca di atas grafik saat disentuh, dilewati kursor, atau digeser dengan panah. */
  function grafik(l, tinggi) {
    const m = Math.max(...l, 1), n = l.length, puncak = l.indexOf(Math.max(...l)), baca = el("p", null, "lk-baca", { "aria-hidden": "true" }), tulis = i => { baca.replaceChildren(el("b", `${angka(l[i])} kali`), ` ${i === n - 1 ? "hari ini" : tgl(hari(i - n + 1))}`); w.querySelector(".pilih")?.classList.remove("pilih"); w.children[i].classList.add("pilih"); };
    const w = el("div", l.map(v => { const b = el("i", [el("u")], v ? "" : "nol"); b.style.setProperty("--t", v / m); return b; }), "lk-batang", { role: "img", tabindex: "0", "aria-label": `Dibuka ${angka(jumlah(l))} kali dalam ${n} hari terakhir. Paling ramai ${angka(l[puncak])} kali pada ${tgl(hari(puncak - n + 1))}.` });
    w.style.setProperty("--tinggi", tinggi + "px"); let di = puncak;
    w.addEventListener("pointermove", e => { const k = w.getBoundingClientRect(); tulis(di = Math.min(n - 1, Math.max(0, Math.floor((e.clientX - k.left) / k.width * n)))); }); w.addEventListener("pointerleave", () => tulis(di = puncak));
    w.addEventListener("keydown", e => { const g = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (g) { e.preventDefault(); tulis(di = Math.min(n - 1, Math.max(0, di + g))); } });
    tulis(puncak); return el("div", [baca, w, el("div", [el("span", tgl(hari(1 - n))), el("span", "Hari ini")], "lk-sumbu")], "lk-grafik");
  }
  /** Perbandingan dua bagian, misalnya kode QR dan link. */
  function belah(a, ta, b, tb) { const p = el("div", [el("i"), el("i")], "lk-pita", { "aria-hidden": "true" }); p.children[0].style.flexGrow = a; p.children[1].style.flexGrow = b; p.children[0].hidden = !a; p.children[1].hidden = !b; return el("div", [p, el("p", [el("span", [el("i"), ta + " ", el("b", angka(a))]), el("span", [el("i"), tb + " ", el("b", angka(b))])])], "lk-belah"); }
  function statistik(x) {
    const l = perHari(x, 30), hp = Math.min(x.hp, x.dibuka), qr = Math.min(x.qr, x.dibuka);
    jendela("Statistik link", d => el("div", [kepala("Seberapa sering dibuka", d), el("div", [el("p", tampak(x.nama), "lk-nama"), x.judul ? el("p", x.judul, "mut") : null]),
      el("div", [[x.dibuka, "kali dibuka"], [jumlah(l.slice(-7)), "dalam 7 hari terakhir"], [l[29], "hari ini"]].map(([n, t]) => el("div", [el("b", angka(n)), el("span", t)])), "lk-tiga"),
      jumlah(l) ? grafik(l, 130) : el("p", "Belum ada yang membuka dalam 30 hari terakhir.", "lk-sepi"), x.dibuka ? el("div", [belah(qr, "Kode QR", x.dibuka - qr, "Link"), belah(hp, "HP", x.dibuka - hp, "Komputer")], "lk-dua2") : null,
      el("p", "Yang dicatat hanya jumlahnya. Portal tidak menyimpan siapa yang membuka atau dari mana.", "mut kecil2")], "form")); $("#link-ubah .tutup").focus();
  }

  function baris(x) {
    const k = keadaan(x), sp = x.jenis !== "web", l = perHari(x, 14), m = Math.max(...l, 1);
    const tanda = [k ? el("em", k, "mati") : null, x.sandi ? el("em", [ikon("kunci"), "Kata sandi"]) : null, x.berakhir && !k ? el("em", [ikon("jam"), "Sampai " + tgl(x.berakhir)]) : null, x.batas ? el("em", [ikon("batas"), `Batas ${angka(x.batas)} kali`]) : null, x.kelompok ? el("em", x.kelompok, "kel") : null].filter(Boolean);
    const mini = el("div", l.map(v => { const b = el("i", null, v ? "" : "nol"); b.style.setProperty("--t", v / m); return b; }), "lk-mini", { "aria-hidden": "true" });
    const aksi = (i, t, f) => tombol([ikon(i), el("span", t)], f, "lk-ikon");
    return el("li", [el("span", [ikon(sp ? "awan" : "web")], "lk-jenis", { title: sp ? "SharePoint atau OneDrive" : "Situs web" }),
      el("div", [el("p", x.judul || tampak(x.nama), x.judul ? "lk-jdl" : "lk-jdl lk-nama"), x.judul ? el("p", tampak(x.nama), "lk-nama") : el("p", new URL(x.url).hostname, "mut"), x.milik ? null : el("p", "Dibuat oleh " + (x.oleh || "orang lain"), "mut"), tanda.length ? el("p", tanda, "lk-tanda") : null], "lk-isi"),
      el("button", [mini, el("span", x.dibuka ? [el("b", angka(x.dibuka)), " kali dibuka"] : "Belum dibuka")], "lk-ramai", { type: "button", "aria-label": `Dibuka ${angka(x.dibuka)} kali. Lihat statistik` }),
      el("div", [aksi("salin", "Salin", b => salin(alamat(x.nama), b)), aksi("qr", "Kode QR", () => jendela("Bagikan link", d => el("div", [kepala("Bagikan link", d), bagikan(x)], "form"))), aksi("grafik", "Statistik", () => statistik(x)), aksi("ubah", "Ubah", () => ubah(x))], "aksi")], k ? "redup" : "", { "data-link": x.nama });
  }
  const SARING = { aktif: x => !keadaan(x), mati: x => Boolean(keadaan(x)), saya: x => x.milik }, URUT = { baru: (a, b) => b.waktu.localeCompare(a.waktu), ramai: (a, b) => b.dibuka - a.dibuka, nama: (a, b) => a.nama.localeCompare(b.nama) };
  function ringkasan(semua) {
    const w = $("#link-ringkas"); w.hidden = !semua.length; if (!semua.length) return; // Tanpa satu pun link yang pernah dibuka, ringkasannya disembunyikan.
    const hari30 = semua.map(x => perHari(x, 30)), total = hari30.reduce((a, l) => a.map((v, i) => v + l[i]), Array(30).fill(0)), minggu = jumlah(total.slice(-7)), lalu = jumlah(total.slice(-14, -7)), beda = minggu - lalu, ada = jumlah(total);
    const top = semua.map((x, i) => [x, jumlah(hari30[i])]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 4), m = top[0]?.[1];
    if (!ada) { w.hidden = true; return; }
    w.replaceChildren(el("div", [el("h2", "Dibuka 7 hari terakhir"), el("p", [el("strong", angka(minggu)), el("span", beda ? `${angka(Math.abs(beda))} kali lebih ${beda > 0 ? "banyak" : "sedikit"} dari 7 hari sebelumnya` : "Sama dengan 7 hari sebelumnya")], "lk-besar"),
      el("p", [el("b", angka(semua.filter(x => !keadaan(x)).length)), " link aktif"], "mut")]),
      el("div", [el("h2", "30 hari terakhir"), grafik(total, 92)]),
      el("div", [el("h2", "Paling sering dibuka"), el("ol", top.map(([x, n]) => { const b = tombol([el("span", x.judul || x.nama), el("b", angka(n)), el("i")], () => statistik(x), ""); b.style.setProperty("--t", n / m); return el("li", b); }), "lk-top")]));
  }
  function daftar() {
    const semua = data.link, hit = {}; for (const x of semua) if (x.kelompok) hit[x.kelompok] = (hit[x.kelompok] || 0) + 1;
    const kel = Object.keys(hit).sort((a, b) => a.localeCompare(b)); if (!hit[kelompok]) kelompok = "";
    $("#link-kelompok").replaceChildren(...kel.length ? [["", "Semua", semua.length], ...kel.map(k => [k, k, hit[k]])].map(([v, t, n]) => { const b = tombol([t, el("span", angka(n))], () => { kelompok = v; daftar(); $(`#link-kelompok [aria-pressed=true]`).focus(); }, "lk-chip"); b.setAttribute("aria-pressed", String(v === kelompok)); return b; }) : []);
    $("#link-kelompok-pilihan").replaceChildren(...kel.map(k => el("option", null, "", { value: k })));
    const t = $("#link-cari").value.trim().toLowerCase(), f = SARING[$("#link-saring").value] || (() => true);
    tampakLink = semua.filter(x => (!kelompok || x.kelompok === kelompok) && f(x) && (!t || [x.nama, x.judul, x.kelompok, x.oleh, x.url].some(v => String(v).toLowerCase().includes(t)))).sort(URUT[$("#link-urut").value]);
    ringkasan(semua); $("#link-judul").textContent = data.kelola ? "Semua link tim" : "Link saya"; $("#link-alat").hidden = semua.length < 2; $("#link-csv").hidden = !semua.length;
    $("#link-daftar").hidden = !semua.length; $("#link-kosong").hidden = Boolean(semua.length);
    $("#link-daftar").replaceChildren(...tampakLink.length ? tampakLink.map(baris) : [el("li", "Tidak ada link yang cocok.", "kosong")]);
    for (const b of $("#link-daftar").querySelectorAll(".lk-ramai")) b.addEventListener("click", () => statistik(data.link.find(x => x.nama === b.parentNode.dataset.link)));
  }
  // Untuk Excel: UTF-16 dengan pemisah tab terbuka rapi di Excel berbahasa Indonesia maupun Inggris. Isi yang diawali tanda rumus diberi kutip.
  function unduhDaftar() {
    const sel = v => { const s = String(v).replace(/[\t\r\n"]/g, " "); return /^[=+\-@]/.test(s) ? "'" + s : s; };
    const isi = [["Link pendek", "Link panjang", "Catatan", "Kelompok", "Keadaan", "Berlaku sampai", "Jumlah dibuka", "Lewat QR", "Terakhir dibuka", "Dibuat oleh", "Tanggal dibuat"], ...tampakLink.map(x => [alamat(x.nama), x.url, x.judul, x.kelompok, keadaan(x) || "Aktif", x.berakhir, x.dibuka, x.qr, x.terakhir, x.oleh, x.waktu.slice(0, 10)])].map(b => b.map(sel).join("\t")).join("\r\n");
    const b = new Uint16Array(isi.length + 1); b[0] = 0xFEFF; for (let i = 0; i < isi.length; i++) b[i + 1] = isi.charCodeAt(i);
    unduh(new Blob([b], { type: "text/csv" }), "daftar-link-" + hari(0) + ".csv");
  }
  const terima = x => { const i = data.link.findIndex(y => y.nama === x.nama); if (i < 0) data.link.unshift(x); else data.link[i] = x; daftar(); };

  const isian = (teks, nama, nilai, sifat, ket) => el("label", [teks, Object.assign(el("input", null, "", { name: nama, autocomplete: "off", ...sifat }), { value: nilai }), ket ? el("small", ket) : null]);
  const ALAMAT = { type: "url", maxlength: 1000, spellcheck: "false", placeholder: "https://" };
  /**
   * Pengaturan yang boleh ditambahkan, sama di formulir baru dan di jendela ubah. Tiap tombol membuka isiannya sendiri;
   * menutupnya lagi mengosongkan isian itu, jadi yang tidak terlihat tidak pernah ikut terkirim.
   */
  function tambahan(x = {}, baru = false) {
    const B = [
      ["berakhir", "jam", "Tanggal berhenti", x.berakhir, () => { const i = isian("Link berhenti berfungsi setelah", "berakhir", x.berakhir || "", { type: "date", min: hari(0) }, " "); return [i, el("div", [[7, "1 minggu"], [30, "1 bulan"], [90, "3 bulan"], [365, "1 tahun"]].map(([n, t]) => tombol(t, () => { const o = i.querySelector("input"); o.value = hari(n); o.dispatchEvent(new Event("input", { bubbles: true })); }, "lk-chip")), "lk-cepat", { role: "group", "aria-label": "Pilihan cepat" })]; }],
      ["sandi", "kunci", "Kata sandi", x.sandi, () => [isian(x.sandi ? "Kata sandi baru" : "Kata sandi", "sandi", "", { maxlength: 60, placeholder: x.sandi ? "Sudah ada, isi untuk mengganti" : "Paling sedikit 6 huruf atau angka" }, x.sandi ? "Tutup bagian ini untuk menghapus kata sandinya." : "Orang harus mengisinya sebelum link terbuka.")]],
      ["batas", "batas", "Batas dibuka", x.batas, () => [isian("Berhenti setelah dibuka berapa kali", "batas", x.batas || "", { inputmode: "numeric", maxlength: 6, placeholder: "50" })]],
      ["setelah", "belok", "Alamat pengganti", x.setelah, () => [isian("Kalau link sudah tidak berlaku, buka", "setelah", x.setelah || "", ALAMAT, "Misalnya halaman pengumuman.")]],
      ["hp", "hp", "iPhone dan Android", x.ios || x.android, () => [isian("Khusus iPhone", "ios", x.ios || "", ALAMAT, "Misalnya aplikasi di App Store."), isian("Khusus Android", "android", x.android || "", ALAMAT, "Misalnya aplikasi di Play Store.")]],
      baru ? ["utm", "tanda", "Google Analytics", false, () => [isian("Sumber", "utm_source", "", { maxlength: 60, placeholder: "instagram" }), isian("Jenis", "utm_medium", "", { maxlength: 60, placeholder: "media-sosial" }), isian("Nama kegiatan", "utm_campaign", "", { maxlength: 60, placeholder: "pembukaan-halte" })]] : null
    ].filter(Boolean);
    const w = el("fieldset", [el("legend", "Tambahkan bila perlu"), el("div", null, "lk-chips"), el("div", null, "lk-bagian")], "lk-lagi");
    for (const [id, i, t, ada, isi] of B) {
      const p = el("div", isi(), "", { "data-bagian": id }), c = tombol([ikon(i), t], () => bukaBagian(w, id, p.hidden, true), "lk-chip"); p.hidden = !ada; c.dataset.untuk = id; c.setAttribute("aria-expanded", String(Boolean(ada)));
      w.children[1].append(c); w.children[2].append(p);
    }
    return w;
  }
  function bukaBagian(w, id, buka, fokus) {
    const p = w.querySelector(`[data-bagian=${id}]`), c = w.querySelector(`[data-untuk=${id}]`); if (!buka && c.dataset.wajib) return kabar("Tanggal ini wajib diisi untuk berkas yang bisa dibuka tanpa login");
    p.hidden = !buka; c.setAttribute("aria-expanded", String(buka)); if (!buka) for (const i of p.querySelectorAll("input")) i.value = ""; if (buka && fokus) p.querySelector("input").focus();
    p.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const bacaTambahan = (v, x) => ({ berakhir: v.berakhir, batas: v.batas.trim(), setelah: v.setelah.trim(), ios: v.ios.trim(), android: v.android.trim(), ...v.sandi ? { sandi: v.sandi } : x?.sandi && $("#link-ubah [data-bagian=sandi]").hidden ? { sandi: "" } : {} });

  function ubah(x) {
    jendela("Ubah link", d => {
      const f = el("form", null, "form", { novalidate: "" }), g = el("p", "", "galat", { role: "alert" }), s = el("button", "Simpan", "btn", { type: "submit" });
      const kirimUbah = async isi => { g.textContent = ""; s.disabled = true; try { terima((await minta("ubah", { nama: x.nama, ...isi })).link); d.close(); kabar("Perubahan tersimpan"); if ($("#link-hasil").dataset.link === x.nama) hasil(null); } catch (e) { console.error(e); g.textContent = kata(e); g.scrollIntoView({ block: "nearest" }); } finally { s.disabled = false; } };
      f.append(kepala("Ubah link", d), el("p", ["Link pendeknya tetap ", el("b", tampak(x.nama)), ", jadi kode QR yang sudah dicetak masih bisa dipakai."], "mut"),
        isian("Link panjang yang dituju", "url", x.url, { type: "url", maxlength: 2000, spellcheck: "false" }),
        el("div", [isian("Catatan", "judul", x.judul, { maxlength: 100 }), isian("Kelompok", "kelompok", x.kelompok, { maxlength: 40, list: "link-kelompok-pilihan" })], "isian"), tambahan(x), g,
        el("div", [s, tombol(x.mati ? "Nyalakan lagi" : "Matikan sementara", () => kirimUbah({ mati: !x.mati }), "btn g"), tombol("Buat link serupa", () => { d.close(); serupa(x); }, "btn g"), yakin("Hapus link", "Tekan lagi untuk menghapus", async () => { try { await minta("hapus", { nama: x.nama }); data.link = data.link.filter(y => y.nama !== x.nama); daftar(); if ($("#link-hasil").dataset.link === x.nama) hasil(null); d.close(); kabar("Link dihapus"); } catch (e) { g.textContent = kata(e); } })], "tombol"));
      f.addEventListener("submit", e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); kirimUbah({ judul: v.judul, kelompok: v.kelompok, ...bacaTambahan(v, x), ...v.url.trim() !== x.url ? { url: v.url } : {} }); });
      return f;
    });
  }
  function serupa(x) {
    const f = F(), w = f.querySelector(".lk-lagi"); kosongkan(); mode("satu");
    for (const [id, ada] of [["berakhir", x.berakhir], ["sandi", x.sandi], ["batas", x.batas], ["setelah", x.setelah], ["hp", x.ios || x.android]]) if (ada) bukaBagian(w, id, true);
    for (const k of ["judul", "kelompok", "berakhir", "batas", "setelah", "ios", "android"]) f.elements[k].value = x[k] || "";
    f.url.value = x.url; hasil(null); periksa(); f.scrollIntoView({ block: "start" }); f.nama.focus({ preventScroll: true }); kabar(x.sandi ? "Isi nama pendek dan kata sandinya" : "Isi nama pendeknya");
  }

  /** Satu link per baris: link, nama pendek, catatan. Cocok untuk ditempel dari Excel. */
  function bacaBanyak(teks) {
    return teks.split(/\r?\n/).map(b => b.trim()).filter(Boolean).map(b => { const [url, nama = "", judul = ""] = b.includes("\t") ? b.split("\t").map(s => s.trim()) : (/^(\S+)(?:\s+(\S+))?(?:\s+(.*))?$/.exec(b) || []).slice(1); return { url, nama: rapiNama(nama), judul }; });
  }
  function lihatBanyak() {
    const l = bacaBanyak($("#link-banyak").value), b = $("#link-banyak-buat"), w = $("#link-banyak-lihat"); b.textContent = l.length ? `Pendekkan ${angka(l.length)} link` : "Pendekkan semua"; w.hidden = !l.length;
    w.replaceChildren(el("thead", el("tr", ["Link panjang", "Nama pendek", "Catatan"].map(t => el("th", t, "", { scope: "col" })))), el("tbody", l.slice(0, 50).map(x => el("tr", [el("td", /^https:\/\/[^/]+\./i.test(x.url) ? x.url : [el("b", "Bukan link: "), x.url]), el("td", x.nama || "otomatis"), el("td", x.judul || "")]))));
  }
  async function buatBanyak() {
    const b = $("#link-banyak-buat"), w = $("#link-banyak-hasil"), l = bacaBanyak($("#link-banyak").value), sisa = []; let jadi = 0;
    if (!l.length) return $("#link-banyak").focus();
    if (l.length > 50) { w.replaceChildren(el("li", "Paling banyak 50 baris sekali jalan.")); return; }
    b.disabled = true; w.replaceChildren();
    for (const [i, x] of l.entries()) {
      b.textContent = `Membuat ${i + 1} dari ${l.length}…`;
      try {
        let r; const isi = { ...x, kelompok: $("#link-banyak-kelompok").value };
        try { r = await minta("buat", isi); } catch (e) { if (e.message !== "PERLU_TANGGAL") throw e; r = await minta("buat", { ...isi, berakhir: hari(30) }); }
        jadi++; data.link.unshift(r.link); w.append(el("li", [ikon("cek"), el("span", [el("b", tampak(r.link.nama)), r.link.berakhir ? ` berlaku sampai ${tgl(r.link.berakhir)}, karena berkasnya mungkin bisa dibuka tanpa login` : ""])]));
      } catch (e) { console.error(e); sisa.push([x.url, x.nama, x.judul].join("\t").trim()); w.append(el("li", el("span", [el("b", x.nama || x.url.slice(0, 60)), " belum jadi. " + kata(e)]), "galat")); if (["BATAS", "PENUH", "LOGIN"].includes(e.message)) { sisa.push(...l.slice(i + 1).map(y => [y.url, y.nama, y.judul].join("\t").trim())); break; } }
    }
    $("#link-banyak").value = sisa.join("\n"); b.disabled = false; lihatBanyak(); daftar(); kabar(`${jadi} dari ${l.length} link jadi`);
  }

  /* ---------- formulir ---------- */
  const F = () => $("#link-form"), rapiNama = t => t.toLowerCase().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "");
  function mode(m) { for (const b of document.querySelectorAll("#link-mode button")) b.setAttribute("aria-pressed", String(b.value === m)); F().hidden = $("#link-hasil").hidden = m !== "satu"; $("#link-banyak-form").hidden = m === "satu"; }
  function kosongkan() { const f = F(); f.reset(); for (const c of f.querySelectorAll("[data-wajib]")) delete c.dataset.wajib; for (const c of f.querySelectorAll(".lk-lagi [aria-expanded=true]")) bukaBagian(f.querySelector(".lk-lagi"), c.dataset.untuk, false); delete f.berakhir.dataset.bawaan; aturJenis(""); $("#link-nama-ket").textContent = BIASA; $("#link-nama-ket").className = ""; f.querySelector(".lk-tempel").dataset.jenis = ""; f.querySelector(".lk-tempel .lk-ik").replaceWith(ikon("tautan")); f.querySelector("[data-untuk=utm]").hidden = false; }
  const BIASA = "Kosongkan kalau ingin dibuatkan otomatis.";
  function aturJenis(j) {
    jenis = j; const f = F(), w = f.querySelector(".lk-lagi"), jaga = j === "terbuka" && !f.umum.checked, c = w.querySelector("[data-untuk=berakhir]");
    $("#link-aman").hidden = j !== "login"; $("#link-terbuka").hidden = j !== "terbuka"; $("#link-acak").hidden = !jaga;
    if (jaga) { c.dataset.wajib = 1; if (!f.berakhir.value) { bukaBagian(w, "berakhir", true); f.berakhir.value = hari(30); f.berakhir.dataset.bawaan = 1; } } else { delete c.dataset.wajib; if (f.berakhir.dataset.bawaan) { delete f.berakhir.dataset.bawaan; bukaBagian(w, "berakhir", false); } }
    w.querySelector("[data-bagian=berakhir] small").textContent = jaga ? "Wajib untuk berkas ini, paling lama satu tahun." : "Setelah tanggal ini, link tidak bisa dibuka lagi.";
    pratinjau(); periksaNama();
  }
  async function periksa() {
    const ini = ++urutPeriksa, u = F().url.value.trim(), s = $("#link-periksa"), web = /^https:\/\/[^/]+\.[^/]/i.test(u) && !SP.test(u); aturJenis(""); s.textContent = "";
    F().querySelector(".lk-tempel").dataset.jenis = SP.test(u) ? "sp" : web ? "web" : ""; F().querySelector(".lk-tempel .lk-ik").replaceWith(ikon(SP.test(u) ? "awan" : web ? "web" : "tautan"));
    F().querySelector("[data-untuk=utm]").hidden = SP.test(u); if (SP.test(u) && !F().querySelector("[data-bagian=utm]").hidden) bukaBagian(F().querySelector(".lk-lagi"), "utm", false);
    if (/^http:\/\//i.test(u)) { s.textContent = "Link ini diawali http://. Pakai versi https:// supaya aman."; return; }
    if (!SP.test(u)) return;
    s.textContent = "Sebentar, memeriksa siapa saja yang bisa membuka berkas ini…";
    try { const r = await minta("periksa", { url: u }); if (ini === urutPeriksa) aturJenis(r.jenis); } catch (e) { console.error(e); }
    if (ini === urutPeriksa) s.textContent = "";
  }
  /** Memberi tahu lebih awal kalau nama sudah dipakai. Penentunya tetap server saat link dibuat. */
  function periksaNama() {
    const ini = ++urutNama, n = rapiNama(F().nama.value), k = $("#link-nama-ket"), tulis = (t, c = "") => { k.textContent = t; k.className = c; }; clearTimeout(periksaNama.j);
    if (!n) return tulis(BIASA); if (n.length < 3) return tulis("Paling sedikit 3 huruf."); if (jenis === "terbuka" && !F().umum.checked) return tulis("Portal menambahkan 8 huruf acak di belakang nama ini.");
    tulis("");
    periksaNama.j = setTimeout(async () => { try { const r = await minta("nama", { nama: n }); if (ini === urutNama) r.ada ? tulis("Nama ini sudah dipakai. Coba nama lain.", "galat") : tulis("Nama ini masih tersedia.", "oke"); } catch (e) { if (ini === urutNama && e.message === "NAMA") tulis(PESAN.NAMA, "galat"); } }, 500);
  }
  const isiUrl = u => { mode("satu"); F().url.value = u; hasil(null); periksa(); F().nama.focus(); };

  // UTM: penanda yang dibaca Google Analytics di situs tujuan.
  function denganUtm(u, v) {
    const isi = [["utm_source", v.utm_source], ["utm_medium", v.utm_medium], ["utm_campaign", v.utm_campaign]].filter(([, n]) => n && n.trim()); if (!isi.length || SP.test(u)) return u;
    try { const a = new URL(u); for (const [k, n] of isi) a.searchParams.set(k, n.trim()); return a.href; } catch { return u; }
  }
  function pasang() {
    const f = F(), b = f.querySelector("[type=submit]"), g = f.querySelector(".galat[role]"); let jam;
    $("#link-tambahan").replaceWith(tambahan({}, true)); $("#link-url").before(ikon("tautan")); $("#link-tempel").prepend(ikon("tempel")); $("#link-csv").prepend(ikon("unduh")); for (const e of document.querySelectorAll("#link-isi [data-ikon]")) e.prepend(ikon(e.dataset.ikon));
    $("#link-awal").textContent = K.alamat.replace(/^https:\/\//, "");
    for (const t of document.querySelectorAll("#link-mode button")) t.addEventListener("click", () => mode(t.value));
    f.addEventListener("input", e => { if (e.target !== f && $("#link-hasil").dataset.link) hasil(null); else pratinjau(); });
    f.url.addEventListener("input", () => { clearTimeout(jam); jam = setTimeout(periksa, 400); }); f.umum.addEventListener("change", () => aturJenis(jenis));
    f.berakhir.addEventListener("input", () => { delete f.berakhir.dataset.bawaan; });
    f.nama.addEventListener("input", () => { const p = f.nama.selectionStart, v = f.nama.value.toLowerCase().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, ""); if (v !== f.nama.value) { const beda = f.nama.value.length - v.length; f.nama.value = v; f.nama.setSelectionRange(p - beda, p - beda); } periksaNama(); });
    $("#link-tempel").addEventListener("click", async () => { try { isiUrl((await navigator.clipboard.readText()).trim()); } catch { f.url.focus(); kabar("Tekan Ctrl+V di kotak link"); } });
    f.addEventListener("submit", async e => {
      e.preventDefault(); if (b.disabled) return; const v = Object.fromEntries(new FormData(f)); g.textContent = ""; b.disabled = true; b.textContent = "Membuat link…";
      try {
        const x = (await minta("buat", { url: denganUtm(f.url.value.trim(), v), nama: rapiNama(f.nama.value), judul: v.judul, kelompok: v.kelompok, ...bacaTambahan(v), umum: f.umum.checked })).link;
        urutPeriksa++; $("#link-periksa").textContent = ""; kosongkan(); terima(x); hasil(x); const k = $("#link-hasil").getBoundingClientRect(); if (k.top < 0 || k.bottom > innerHeight) $("#link-hasil").scrollIntoView({ block: k.height > innerHeight ? "start" : "center" });
      } catch (x) { console.error(x); if (x.message === "PERLU_TANGGAL") aturJenis("terbuka"); g.textContent = kata(x); }
      finally { b.disabled = false; b.textContent = "Pendekkan link"; }
    });
    for (const s of ["#link-cari", "#link-saring", "#link-urut"]) $(s).addEventListener("input", daftar);
    $("#link-csv").addEventListener("click", unduhDaftar); $("#link-banyak").addEventListener("input", lihatBanyak); $("#link-banyak-form").addEventListener("submit", e => { e.preventDefault(); buatBanyak(); });
    const t = $("#link-bookmark"); t.href = `javascript:(async()=>{let t="";try{t=(await navigator.clipboard.readText()).trim()}catch(e){}open("${location.origin + location.pathname}?d=link#u="+encodeURIComponent(/^https:/.test(t)?t:""),"_blank")})()`;
    t.addEventListener("click", e => { e.preventDefault(); kabar("Tahan tombol ini, lalu geser ke baris bookmark"); });
    aturJenis("");
  }
  let terpasang = false;
  async function buka() {
    if (!terpasang) { terpasang = true; pasang(); }
    if (!data) { jemput ||= minta("daftar").finally(() => { jemput = null; }); data = await jemput; }
    if (!data.kelola) $("#link-saring [value=saya]")?.remove();
    daftar(); $("#link-isi").hidden = false;
    let u = ""; try { u = sessionStorage.getItem(TITIP) || ""; sessionStorage.removeItem(TITIP); } catch {}
    if (u) isiUrl(u);
  }
  window.Link = { buka, adaData: () => Boolean(data), siap: () => Boolean(K && K.skrip) };
})();
