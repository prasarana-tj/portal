// Semua angka Rekap absensi. Rumusnya sama dengan dashboard "Kehadiran Tim 2026", tetapi dihitung ulang dari data LinovHR setiap halaman dibuka.
// Masukan d = jawaban script portal: orang[{nik,nama,jabatan,kepala,hari[],koreksi[[tanggal,diajukan,alasan]],cuti[[mulai,C|Z,jenis,hari]],lembur[[tanggal,r|n,menit]]}]
(() => {
  const ALASAN = { lupa_absen: "Lupa tap", tugas_luar_kantor: "Tugas di luar kantor", akun_belum_aktif: "Akun belum aktif", aplikasi_bermasalah: "Aplikasi bermasalah", acara_kantor: "Acara kantor", keperluan_pribadi: "Keperluan pribadi", tanpa_keterangan: "Tanpa keterangan" };
  const STATUS = { I: "tanpa_masuk", O: "tanpa_pulang", K: "tanpa_rekaman", C: "cuti", Z: "izin" };
  const KURANG = ["tanpa_masuk", "tanpa_pulang", "tanpa_rekaman"], LIBUR = ["cuti", "izin"];
  const satu = v => Math.round(v * 10) / 10, persen = (a, b) => b ? Math.round(1000 * a / b) / 10 : null;
  const menit = s => +s.slice(0, 2) * 60 + +s.slice(3, 5), jam = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const tengah = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };
  const banyak = (r, ...s) => r.filter(x => s.includes(x.status)).length, kerja = r => r.length - banyak(r, ...LIBUR), tepat = r => persen(banyak(r, "tepat"), kerja(r));
  const rata = a => a.length ? Math.round(a.reduce((t, x) => t + x, 0) / a.length) : 0, jumlah = (a, f) => a.reduce((t, x) => t + f(x), 0);

  // Satu baris per orang per hari kerja, sejak tap pertamanya. Hari ini belum dihitung karena belum selesai.
  function harian(orang, kini) {
    return orang.flatMap(o => {
      const awal = o.hari.find(h => h.m || h.k)?.t, koreksi = new Set((o.koreksi || []).map(k => k[0]));
      return awal ? o.hari.filter(h => h.t >= awal && h.t < kini && h.s !== "J" && !h.x && new Date(h.t + "T00:00:00Z").getUTCDay() % 6).map(h => ({
        nik: o.nik, nama: o.nama || "Anda", tanggal: h.t, bulan: h.t.slice(0, 7), status: STATUS[h.s] || (h.l ? "telat" : "tepat"), masuk: h.m || "", pulang: h.k || "", telat_menit: h.l || 0, dikoreksi: h.p || koreksi.has(h.t) ? 1 : 0 })) : [];
    });
  }

  window.Hitung = (d, orang, tahun, kini) => {
    const semua = harian(orang, kini), H = semua.filter(r => r.tanggal.startsWith(tahun)), dalam = t => t.startsWith(tahun);
    const hk = [...new Set(semua.map(r => r.tanggal))].sort(), L = new Set(hk.slice(-30)), P = new Set(hk.slice(-60, -30)), l = semua.filter(r => L.has(r.tanggal)), p = semua.filter(r => P.has(r.tanggal));
    const hkTahun = [...new Set(H.map(r => r.tanggal))].sort(), ada = new Set(H.map(r => r.nik)), tim = orang.filter(o => ada.has(o.nik));
    const koreksi = tim.flatMap(o => (o.koreksi || []).filter(k => dalam(k[0])).map(([date, requested, reason]) => ({ nik: o.nik, date, requested, reason })));
    const lembur = tim.flatMap(o => (o.lembur || []).filter(x => dalam(x[0])).map(([date, sumber, m]) => ({ nik: o.nik, date, sumber, menit: m })));
    const cuti = tim.flatMap(o => (o.cuti || []).filter(x => dalam(x[0])).map(([mulai, k, jenis, hari]) => ({ nik: o.nik, mulai, kelompok: k === "C" ? "Cuti" : "Izin", jenis, hari })));
    const jamLembur = (a, s) => satu(jumlah(a.filter(x => x.sumber === s), x => x.menit) / 60), lengkap = H.filter(r => r.masuk && r.pulang), telat = H.filter(r => r.status === "telat");
    const jeda = koreksi.map(k => (Date.parse(k.requested) - Date.parse(k.date)) / 864e5).sort((a, b) => a - b), lupa = koreksi.filter(k => k.reason === "lupa_absen").length;
    const larut = lengkap.filter(r => menit(r.pulang) >= 1140).length, jr = jamLembur(lembur, "r"), jn = jamLembur(lembur, "n");
    const r = {
      tahun, orang: ada.size, hari_kerja: hkTahun.length, hari_orang: H.length, mulai: hkTahun[0], sampai: hkTahun.at(-1),
      pct_tepat: tepat(H), pct_tepat_30: tepat(l), pct_tepat_prev: tepat(p), telat: telat.length, telat_30: banyak(l, "telat"), telat_prev: banyak(p, "telat"), telat_menit_rata: rata(telat.map(x => x.telat_menit)),
      tak_lengkap: banyak(H, "tanpa_masuk", "tanpa_pulang"), tak_lengkap_30: banyak(l, "tanpa_masuk", "tanpa_pulang"), tak_lengkap_prev: banyak(p, "tanpa_masuk", "tanpa_pulang"), tanpa_rekaman: banyak(H, "tanpa_rekaman"), tanpa_rekaman_30: banyak(l, "tanpa_rekaman"),
      cuti: banyak(H, "cuti"), izin: banyak(H, "izin"), koreksi: koreksi.length, koreksi_lupa: lupa, pct_koreksi_lupa: persen(lupa, koreksi.length) || 0, koreksi_akun_app: koreksi.filter(k => /^(akun|aplikasi)/.test(k.reason)).length,
      jeda_median: tengah(jeda) || 0, pct_jeda_7: persen(jeda.filter(x => x > 7).length, jeda.length) || 0, lembur_jam: jr, lembur_rencana_jam: jn, lembur_total: satu(jr + jn),
      masuk_median: lengkap.length ? jam(tengah(lengkap.map(x => menit(x.masuk)))) : "-", pulang_median: lengkap.length ? jam(tengah(lengkap.map(x => menit(x.pulang)))) : "-", pct_pulang_19: persen(larut, lengkap.length) || 0
    };
    const bulanan = [...new Set(H.map(x => x.bulan))].sort().map(bulan => { const b = H.filter(x => x.bulan === bulan), o = { bulan, total: b.length, orang: new Set(b.map(x => x.nik)).size, pct_tepat: tepat(b) }; for (const k of ["tepat", "telat", ...KURANG, ...LIBUR]) o[k] = banyak(b, k); return o; });
    const per = tim.map(o => {
      const b = H.filter(x => x.nik === o.nik), t = b.filter(x => x.status === "telat"), kr = koreksi.filter(k => k.nik === o.nik), lm = lembur.filter(x => x.nik === o.nik), b30 = b.filter(x => L.has(x.tanggal));
      const pl = b.filter(x => x.masuk && x.pulang).map(x => menit(x.pulang)), mk = b.filter(x => x.masuk).map(x => menit(x.masuk)), a = jumlah(lm.filter(x => x.sumber === "r"), x => x.menit), n = jumlah(lm.filter(x => x.sumber === "n"), x => x.menit);
      return { nik: o.nik, nama: o.nama || "Anda", jabatan: o.jabatan || "–", kepala: Boolean(o.kepala), hari: b.length, tepat: banyak(b, "tepat"), pct_tepat: tepat(b), telat: t.length, share_telat: persen(t.length, telat.length) || 0, rata_telat: rata(t.map(x => x.telat_menit)),
        tak_lengkap: banyak(b, "tanpa_masuk", "tanpa_pulang"), tanpa_rekaman: banyak(b, "tanpa_rekaman"), cuti: banyak(b, "cuti"), izin: banyak(b, "izin"), koreksi: kr.length, koreksi_lupa: kr.filter(k => k.reason === "lupa_absen").length,
        lembur_realisasi: satu(a / 60), lembur_rencana: satu(n / 60), lembur_total: satu(satu(a / 60) + satu(n / 60)), masuk_median: mk.length ? jam(tengah(mk)) : "-", pulang_median: pl.length ? jam(tengah(pl)) : "-",
        telat_30: banyak(b30, "telat"), tak_lengkap_30: b30.filter(x => !x.dikoreksi && /^tanpa_(masuk|pulang)$/.test(x.status)).length, mulai: b[0].tanggal };
    });
    const dasar = r.hari_orang - r.cuti - r.izin, bagian = [["tepat", "Tepat waktu dan lengkap", banyak(H, "tepat")], ["telat", "Datang terlambat", r.telat], ["tanpa_masuk", "Tap belum lengkap", r.tak_lengkap], ["tanpa_rekaman", "Tanpa rekaman", r.tanpa_rekaman]];
    const mentah = bagian.map(b => dasar ? 100 * b[2] / dasar : 0), bulat = mentah.map(Math.floor); let sisa = dasar ? 100 - jumlah(bulat, x => x) : 0;
    mentah.map((v, i) => [v - bulat[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (sisa > 0) { bulat[i]++; sisa--; } });
    const top = per.slice().sort((a, b) => b.telat - a.telat)[0] || {}, lain = per.filter(x => x.nik !== top.nik), bl = bulanan.filter(b => b.pct_tepat != null), urut = bl.slice().sort((a, b) => b.pct_tepat - a.pct_tepat);
    const kelompok = (rows, kunci) => { const m = new Map(); for (const x of rows) { const k = kunci(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return [...m]; };
    const sebaran = (jenis, langkah, min, maks) => kelompok(lengkap, x => Math.min(Math.max(Math.floor(menit(x[jenis]) / langkah) * langkah, min), maks)).map(([m, b]) => ({ menit: m, jumlah: b.length })).sort((a, b) => a.menit - b.menit);
    return {
      semua, harian: H, hk, hkTahun, ringkas: r, bulanan, orang: per,
      komposisi: bagian.map((b, i) => ({ status: b[0], label: b[1], hari: b[2], per100: bulat[i] })),
      temuan: { top_telat_nama: top.nama, top_telat: top.telat || 0, top_telat_share: top.share_telat || 0, pct_tepat_tanpa_top: persen(jumlah(lain, x => x.tepat), jumlah(lain, x => x.hari - x.cuti - x.izin)), bulan_terbaik: urut[0]?.bulan, pct_terbaik: urut[0]?.pct_tepat, bulan_terendah: urut.at(-1)?.bulan, pct_terendah: urut.at(-1)?.pct_tepat, bulan_akhir: bl.at(-1)?.bulan, pct_akhir: bl.at(-1)?.pct_tepat, orang_100: per.filter(x => x.pct_tepat === 100).length, orang_bawah80: per.filter(x => x.pct_tepat != null && x.pct_tepat < 80).length },
      tindak: l.filter(x => !x.dikoreksi && KURANG.includes(x.status)).sort((a, b) => a.nama.localeCompare(b.nama) || b.tanggal.localeCompare(a.tanggal)),
      telat30: kelompok(l.filter(x => x.status === "telat"), x => x.nik).map(([nik, b]) => ({ nik, nama: b[0].nama, kali: b.length, menit: jumlah(b, x => x.telat_menit), maks: Math.max(...b.map(x => x.telat_menit)) })).filter(x => x.kali >= 3).sort((a, b) => b.kali - a.kali),
      alasan: kelompok(koreksi, k => k.reason).map(([alasan, b]) => ({ alasan, label: ALASAN[alasan] || alasan, jumlah: b.length, pct: persen(b.length, koreksi.length) })).sort((a, b) => b.jumlah - a.jumlah),
      koreksi_bulan: kelompok(koreksi, k => k.date.slice(0, 7)).map(([bulan, b]) => { const n = b.filter(k => k.reason === "lupa_absen").length; return { bulan, jumlah: b.length, lupa: n, lain: b.length - n }; }).sort((a, b) => a.bulan.localeCompare(b.bulan)),
      masuk: sebaran("masuk", 10, 360, 600), pulang: sebaran("pulang", 30, 900, 1410),
      lembur_bulan: kelompok(lembur, x => x.date.slice(0, 7)).map(([bulan, b]) => ({ bulan, realisasi: jamLembur(b, "r"), rencana: jamLembur(b, "n") })).sort((a, b) => a.bulan.localeCompare(b.bulan)),
      cuti_jenis: kelompok(cuti, x => x.kelompok + "|" + x.jenis).map(([, b]) => ({ kelompok: b[0].kelompok, jenis: b[0].jenis, kali: b.length, hari: jumlah(b, x => x.hari), orang: new Set(b.map(x => x.nik)).size })).sort((a, b) => a.kelompok.localeCompare(b.kelompok) || b.hari - a.hari)
    };
  };
})();
