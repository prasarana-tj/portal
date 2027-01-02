// Rekap absensi LinovHR. Script Google yang menentukan data siapa yang dikirim: diri sendiri, atau seluruh tim untuk pengelola.
// Datanya hanya ada di memori halaman ini dan hilang saat halaman ditutup.
(() => {
  const LINOV = "https://hcms.linovhr.com/ess/time/attendance/attendance-history", AWAL = "2026-01";
  const el = (tag, isi, sifat) => { const e = document.createElement(tag); if (typeof isi === "string") e.textContent = isi; else if (isi) e.append(...isi.filter(Boolean)); const { data, ...s } = sifat || {}; Object.assign(e, s); for (const k in data || {}) e.setAttribute(k, data[k]); return e; };
  const wadah = () => document.querySelector("#absensi-isi");
  const tgl = (t, o) => new Date(t + "T00:00:00Z").toLocaleDateString("id-ID", { timeZone: "UTC", ...o });
  const pendek = t => tgl(t, { day: "numeric", month: "short" }), panjang = t => tgl(t, { weekday: "long", day: "numeric", month: "long" }), namaBulan = b => tgl(b + "-01", { month: "long", year: "numeric" });
  const hariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
  const geser = (b, n) => { const d = new Date(b + "-01T00:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  const semuaHari = b => Array.from({ length: new Date(Date.UTC(+b.slice(0, 4), +b.slice(5), 0)).getUTCDate() }, (_, i) => `${b}-${String(i + 1).padStart(2, "0")}`);
  const akhirPekan = t => [0, 6].includes(new Date(t + "T00:00:00Z").getUTCDay());
  const lama = m => m < 60 ? `${m} menit` : `${Math.floor(m / 60)} jam${m % 60 ? ` ${m % 60} menit` : ""}`;

  const KURANG = { I: "tanpa jam masuk", O: "tanpa jam pulang", K: "tanpa rekaman" };
  const kurang = h => h.s in KURANG, belum = h => kurang(h) && !h.p;
  const jenis = h => !h ? "" : belum(h) ? "belum" : kurang(h) ? "aju" : h.s === "C" || h.s === "Z" ? "cuti" : h.s === "J" ? "jalan" : h.l ? "telat" : "hadir";
  const TANDA = { belum: "!", aju: "…", cuti: "C", telat: "T" };
  const ket = h => !h ? "Tidak ada catatan" : [h.s === "C" ? "Cuti" : h.s === "Z" ? "Izin" : h.s === "J" ? "Masih berjalan" : h.s === "K" ? "Tanpa rekaman" : h.x ? "Masuk di hari libur" : "",
    h.m || h.k ? `${h.m || "--.--"} sampai ${h.k || "--.--"}`.replaceAll(":", ".") : "", h.l ? `terlambat ${lama(h.l)}` : "", h.a ? `pulang ${lama(h.a)} lebih awal` : "", h.s === "I" || h.s === "O" ? KURANG[h.s] : "", kurang(h) ? h.p ? "sudah diajukan" : "belum diajukan" : ""].filter(Boolean).join(", ");
  const jumlah = o => { const r = { hadir: 0, telat: 0, menit: 0, belum: 0, aju: 0, cuti: 0 }; for (const h of o.hari) { if (h.m || h.k) r.hadir++; if (h.l) { r.telat++; r.menit += h.l; } if (belum(h)) r.belum++; else if (kurang(h)) r.aju++; if (h.s === "C" || h.s === "Z") r.cuti++; } return r; };
  const nama = (o, d) => o.nama || (o.nik === d.saya ? "Anda" : o.nik);

  let bulan = hariIni().slice(0, 7), lihat = null, data = null, simpan = new Map(), giliran = 0;

  const kotak = h => { const j = jenis(h); return el("i", TANDA[j] || "", { className: "k " + j, data: { "aria-hidden": "true" } }); };
  const legenda = () => el("ul", [["hadir", "Hadir"], ["telat", "Terlambat"], ["belum", "Belum diajukan"], ["aju", "Sudah diajukan"], ["cuti", "Cuti atau izin"]].map(([k, t]) => el("li", [el("i", TANDA[k] || "", { className: "k " + k, data: { "aria-hidden": "true" } }), t])), { className: "ab-legenda" });
  const tombol = (teks, kerja, kelas = "btn g") => { const b = el("button", teks, { type: "button", className: kelas }); b.addEventListener("click", () => kerja(b)); return b; };

  function kepala() {
    const akhir = hariIni().slice(0, 7), arah = (n, label, tanda) => { const b = tombol(tanda, () => { bulan = geser(bulan, n); muat(); }, "ab-arah"); b.setAttribute("aria-label", label); b.disabled = n < 0 ? bulan <= AWAL : bulan >= akhir; return b; };
    document.querySelector("#absensi-bulan").replaceChildren(arah(-1, "Bulan sebelumnya", "‹"), el("b", namaBulan(bulan), { data: { "aria-live": "polite" } }), arah(1, "Bulan berikutnya", "›"));
  }

  function kabarData(d) {
    const w = new Date(d.waktu), jam = w.toLocaleString("id-ID", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
    if (!d.tertunda) return el("p", `Data LinovHR per ${jam} WIB.`, { className: "mut ab-waktu" });
    return el("div", [el("p", d.tertunda === "LINOV_TOKEN" ? `Akses ke LinovHR sudah habis masa berlakunya. Yang tampil adalah data per ${jam} WIB.${d.tim ? " Buka LinovHR di Chrome, lalu tekan bookmark Token LinovHR." : ""}` : `LinovHR belum bisa dihubungi. Yang tampil adalah data per ${jam} WIB.`)], { className: "tunda" });
  }

  // ---- Satu orang: kalender sebulan ----
  function pribadi(o, d, sendiri) {
    const r = jumlah(o), peta = new Map(o.hari.map(h => [h.t, h])), hari = semuaHari(d.bulan), kini = hariIni(), perlu = o.hari.filter(belum), libur = new Set(d.libur);
    const depan = (new Date(hari[0] + "T00:00:00Z").getUTCDay() + 6) % 7;
    const sel = t => { const h = peta.get(t), j = jenis(h), merah = libur.has(t) || akhirPekan(t);
      return el("li", [el("b", String(+t.slice(8))), h && (h.m || h.k) ? el("span", [el("span", (h.m || "--.--").replace(":", ".")), el("span", (h.k || "--.--").replace(":", "."))], { className: "jam" }) : el("span", h ? { C: "Cuti", Z: "Izin", K: "Kosong", J: "" }[h.s] || "" : libur.has(t) ? "Libur" : "", { className: "jam" }), el("span", `${panjang(t)}: ${h ? ket(h) : merah ? "libur" : "belum ada catatan"}`, { className: "sr" })], { className: ["hr", j, merah && !h ? "libur" : "", t === kini ? "kini" : "", t > kini ? "nanti" : ""].filter(Boolean).join(" "), title: h ? ket(h) : "" }); };
    const angka = [[r.hadir, "hari hadir"], [r.telat, r.telat ? `kali terlambat, total ${lama(r.menit)}` : "kali terlambat"], [r.belum, "hari belum diajukan"], [r.cuti, "hari cuti atau izin"]];
    return [
      el("dl", angka.map(([n, t], i) => el("div", [el("dt", t), el("dd", String(n))], { className: i === 2 && n ? "perlu" : "" })), { className: "kartu ab-angka" }),
      perlu.length ? el("section", [el("h2", sendiri ? "Perlu Anda ajukan" : "Belum diajukan"), el("ul", perlu.map(h => el("li", [el("i", "!", { className: "k belum", data: { "aria-hidden": "true" } }), el("b", panjang(h.t)), el("span", KURANG[h.s])])), { className: "kartu ab-perlu" }),
        sendiri ? el("p", [el("a", "Ajukan koreksi di LinovHR", { href: LINOV, target: "_blank", rel: "noopener noreferrer", className: "btn" })], { className: "ab-aksi" }) : null]) : el("p", o.hari.length ? "Semua absen bulan ini lengkap atau sudah diajukan." : "Belum ada hari kerja yang tercatat di bulan ini.", { className: "ab-beres" }),
      el("section", [el("h2", "Kalender"), el("div", ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map(x => el("span", x)), { className: "ab-pekan", data: { "aria-hidden": "true" } }), el("ol", [...Array.from({ length: depan }, () => el("li", "", { className: "kosongan", data: { "aria-hidden": "true" } })), ...hari.map(sel)], { className: "ab-kalender" }), legenda()])
    ];
  }

  // ---- Seluruh tim: satu baris per orang, satu kotak per tanggal ----
  function tim(d) {
    const orang = d.orang.filter(o => !o.kepala), hari = semuaHari(d.bulan), libur = new Set(d.libur), kini = hariIni();
    const perlu = orang.map(o => ({ o, h: o.hari.filter(belum) })).filter(x => x.h.length).sort((a, b) => b.h.length - a.h.length), total = perlu.reduce((n, x) => n + x.h.length, 0);
    const baris = o => { const r = jumlah(o), peta = new Map(o.hari.map(h => [h.t, h]));
      const b = el("button", [el("span", nama(o, d), { className: "nm" }), el("span", hari.map(t => { const h = peta.get(t), k = kotak(h); if (!h && (akhirPekan(t) || libur.has(t))) k.className = "k off"; if (t === kini) k.classList.add("kini"); if (h) k.title = `${pendek(t)}: ${ket(h)}`; return k; }), { className: "garis", data: { "aria-hidden": "true" } }),
        el("span", String(r.telat), { className: "n" + (r.telat ? "" : " nol"), data: { "aria-label": `${r.telat} kali terlambat` } }), el("span", String(r.belum), { className: "n" + (r.belum ? " perlu" : " nol"), data: { "aria-label": `${r.belum} hari belum diajukan` } })], { type: "button", className: "br" });
      b.addEventListener("click", () => { lihat = o.nik; gambar(); scrollTo(0, 0); }); return el("li", [b]); };
    const daftar = el("div", [
      el("div", [el("span", "Nama", { className: "nm" }), el("span", hari.map(t => el("i", String(+t.slice(8)), { className: akhirPekan(t) || libur.has(t) ? "off" : "" })), { className: "garis" }), el("span", "Terlambat", { className: "n" }), el("span", "Belum diajukan", { className: "n" })], { className: "br jd", data: { "aria-hidden": "true" } }),
      el("ul", orang.map(baris))], { className: "kartu ab-tim" });
    daftar.style.setProperty("--hari", hari.length);
    return [
      el("section", [el("h2", total ? `${total} absen dari ${perlu.length} orang belum diajukan` : "Semua absen tim lengkap atau sudah diajukan"),
        total ? el("ul", perlu.map(({ o, h }) => el("li", [el("b", nama(o, d)), el("span", h.map(x => `${pendek(x.t)} ${KURANG[x.s]}`).join(", "))])), { className: "kartu ab-perlu tim" }) : null]),
      el("section", [el("h2", "Seluruh tim"), el("p", "Pilih nama untuk melihat jam masuk dan pulangnya.", { className: "mut" }), daftar, legenda()]),
      akses(d)
    ];
  }

  // ---- Siapa di tim yang boleh melihat absensinya sendiri ----
  let buka = false;
  function akses(d) {
    const kabar = el("p", "", { className: "ab-kabar", data: { role: "status" } }), ya = d.akses.filter(a => a.boleh).length, isi = el("ul", null, { className: "kartu" });
    const atur = async (a, boleh) => { const o = d.orang.find(x => x.nik === a.nik); await Akses.minta("aturAbsensi", { nik: a.nik, id: a.id, nama: o.nama, boleh }); a.boleh = boleh; a.pasti = true; a.email ||= a.nik + "@transjakarta.co.id"; };
    const kerja = async (b, f, teks) => { b.disabled = true; kabar.textContent = "Menyimpan…"; try { await f(); gambar(); document.querySelector(".ab-kabar").textContent = teks; } catch (e) { console.error(e); kabar.textContent = "Belum tersimpan. Coba lagi."; b.disabled = false; } };
    isi.append(...d.akses.map(a => { const o = d.orang.find(x => x.nik === a.nik);
      return el("li", [el("div", [el("b", o.nama), el("span", a.boleh ? a.email : a.pasti ? "Belum punya akses" : `Mungkin sama dengan ${a.email} yang sudah terdaftar di portal`)]),
        tombol(a.boleh ? "Cabut" : a.pasti ? "Beri akses" : "Ya, beri akses", b => kerja(b, () => atur(a, !a.boleh), a.boleh ? `Akses ${o.nama} dicabut.` : `${o.nama} sekarang bisa melihat absensinya sendiri.`), a.boleh ? "teks" : "btn g")]); }));
    const sisa = d.akses.filter(a => !a.boleh && a.pasti), semua = sisa.length > 1 ? tombol(`Beri akses ke ${sisa.length} orang`, b => kerja(b, async () => { for (const a of sisa) { kabar.textContent = `Menyimpan ${sisa.indexOf(a) + 1} dari ${sisa.length}…`; await atur(a, true); } }, `${sisa.length} orang sekarang bisa melihat absensinya sendiri.`)) : null;
    const k = el("details", [el("summary", `Akses anggota tim (${ya} dari ${d.akses.length})`), el("p", "Setiap orang hanya melihat absensinya sendiri. Mereka masuk ke portal dengan akun Microsoft 365 NIK@transjakarta.co.id.", { className: "mut" }), semua, kabar, isi], { className: "lipat ab-akses", open: buka });
    k.addEventListener("toggle", () => { buka = k.open; }); return k;
  }

  function gambar() {
    const d = data, sendiri = d.orang.find(o => o.nik === d.saya), w = wadah(), isi = [];
    if (d.tim) {
      const pilih = (teks, nilai) => { const b = tombol(teks, () => { lihat = nilai; gambar(); }, ""); b.setAttribute("aria-pressed", String(lihat === nilai)); return b; };
      const orang = lihat && lihat !== d.saya && d.orang.find(o => o.nik === lihat);
      if (orang) isi.push(el("div", [tombol("‹ Seluruh tim", () => { lihat = null; gambar(); }, "teks"), el("h2", nama(orang, d))], { className: "ab-orang" }), ...pribadi(orang, d, false));
      else { if (lihat && lihat !== d.saya) lihat = null; isi.push(el("div", [pilih("Tim saya", null), pilih("Absensi saya", d.saya)], { className: "ab-pilih" }), ...(lihat ? sendiri ? pribadi(sendiri, d, true) : [el("p", "Absensi Anda belum tercatat di bulan ini.")] : tim(d))); }
    } else if (sendiri) isi.push(...pribadi(sendiri, d, true));
    else isi.push(el("p", "Belum ada catatan absensi Anda di bulan ini. Kalau seharusnya ada, hubungi pengelola portal.", { className: "ab-beres" }));
    w.replaceChildren(kabarData(d), ...isi);
  }

  const rangka = () => el("div", [el("p", "Mengambil data absensi…", { data: { role: "status" } }), ...[1, 2, 3, 4, 5, 6].map(() => el("i"))], { className: "ab-rangka" });
  const GALAT = { NIK_KOSONG: ["NIK Anda belum dihubungkan", "Minta pengelola portal menghubungkannya dari halaman Rekap absensi."], LINOV: ["LinovHR belum bisa dihubungi", "Coba lagi beberapa menit lagi."], LINOV_TOKEN: ["Akses ke LinovHR perlu diperbarui", "Pengelola perlu membuka LinovHR di Chrome, lalu menekan bookmark Token LinovHR."], BATAS: ["Terlalu sering dimuat", "Coba lagi satu jam lagi."] };

  async function muat() {
    const ini = ++giliran, b = bulan; kepala();
    const ada = simpan.get(b); if (ada && Date.now() - ada.x < 6e5) { data = ada.d; return gambar(); }
    wadah().replaceChildren(rangka());
    try { const d = await Akses.minta("absensi", { bulan: b }); simpan.set(b, { d, x: Date.now() }); if (ini === giliran) { data = d; gambar(); } }
    catch (e) {
      if (ini !== giliran) return;
      if (!GALAT[e.message] && /^(TIDAK_|LOGIN)/.test(e.message)) { wadah().replaceChildren(); throw e; }
      console.error(e); const [j, t] = GALAT[e.message] || ["Data absensi belum bisa dimuat", "Periksa koneksi, lalu coba lagi."];
      wadah().replaceChildren(el("div", [el("h3", j), el("p", t), tombol("Coba lagi", muat, "btn")], { className: "pesan", data: { role: "alert" } }));
    }
  }
  window.Absensi = { buka: () => { lihat = null; return muat(); } };
})();
