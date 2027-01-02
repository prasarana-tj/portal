/**
 * URL Shortener Pengembangan Prasarana.
 *
 * Project ini berdiri sendiri, terpisah dari script data portal: membuka link pendek boleh dilakukan siapa saja,
 * jadi tempatnya tidak boleh bercampur dengan data dashboard dan daftar orang.
 *
 * Aturan, semuanya diperiksa di sini:
 * - Membuat link: orang yang terdaftar di portal. Login diperiksa dengan bertanya ke script portal.
 * - Melihat dan mengubah: pembuatnya. Pengelola portal melihat dan mengubah semuanya.
 * - Link SharePoint yang tidak terbukti meminta login mendapat akhiran acak dan tanggal berakhir, supaya berkasnya tidak
 *   terbuka lewat nama yang mudah ditebak. Pengecualiannya hanya bila pembuatnya menyatakan isinya memang untuk umum.
 */
const SKRIP_PORTAL = 'https://script.google.com/macros/s/AKfycbwpwqvjmowRMOGNDrIw9E0DXidaBZh-iiuc2OFwx_yHh95xax3KVpGKJm96JL_EhnE7/exec';
const HURUF = 'abcdefghjkmnpqrstuvwxyz23456789'; // tanpa huruf dan angka yang mirip
const NAMA = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TERLARANG = ['index', '404', 'admin', 'login', 'masuk', 'portal'];
const BATAS = { link: 1200, total: 440000, url: 2000, buatPerJam: 200, periksaPerJam: 400, hariTerbuka: 365, ingatLogin: 300, hariCatat: 60, salahSandi: 10 };
const GALAT = ['PERMINTAAN', 'LOGIN', 'TIDAK_TERDAFTAR', 'PORTAL', 'URL', 'NAMA', 'NAMA_DIPAKAI', 'TANGGAL', 'PERLU_TANGGAL', 'JADI_TERBUKA', 'TIDAK_ADA', 'BERAKHIR', 'MATI', 'BATAS', 'PENUH', 'SANDI', 'SANDI_SALAH', 'SANDI_BATAS', 'SANDI_PENDEK', 'HABIS', 'JUMLAH', 'LAIN_TERBUKA'];

const sifat_ = () => PropertiesService.getScriptProperties();
const simpanan_ = () => CacheService.getScriptCache();
const salah_ = k => { throw new Error(k); };
const sidik_ = t => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8).map(x => ((x + 256) % 256).toString(16).padStart(2, '0')).join('');
const rapi_ = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const terkunci_ = f => { const g = LockService.getScriptLock(); g.waitLock(20000); try { return f(); } finally { g.releaseLock(); } };
const hariIni_ = () => Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');

function doGet() { return ContentService.createTextOutput('Link pendek dibuka lewat alamat pendeknya.'); }

function doPost(e) {
  let hasil;
  try {
    const teks = (e && e.postData && e.postData.contents) || '';
    if (teks.length > 20000) salah_('PERMINTAAN');
    let isi; try { isi = JSON.parse(teks); } catch (x) { salah_('PERMINTAAN'); }
    if (!isi || typeof isi !== 'object') salah_('PERMINTAAN');
    if (isi.buka !== undefined) hasil = buka_(isi);
    else {
      if (typeof isi.aksi !== 'string' || !Object.prototype.hasOwnProperty.call(AKSI, isi.aksi)) salah_('PERMINTAAN');
      hasil = AKSI[isi.aksi](isi, siapa_(isi));
    }
  } catch (x) {
    const kenal = GALAT.includes(x.message);
    if (!kenal) console.error(x);
    hasil = { galat: kenal ? x.message : 'SERVER' };
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Dipanggil halaman pembuka tanpa login. Yang keluar hanya alamat tujuan: tanpa judul dan nama pembuatnya.
 * Yang dicatat hanya jumlah: per hari, dari kode QR, dan dari HP. Tidak ada alamat IP, lokasi, atau identitas pembuka.
 */
function buka_(isi) {
  const nama = String(isi.buka).toLowerCase(), p = sifat_();
  if (nama.length > 60 || !NAMA.test(nama)) salah_('TIDAK_ADA');
  const t = JSON.parse(p.getProperty('L_' + nama) || 'null');
  if (!t) salah_('TIDAK_ADA');
  if (t.m) salah_('MATI');
  if (t.x && t.x < hariIni_()) { if (t.e) return { u: t.e }; salah_('BERAKHIR'); }
  if (t.s) cocokSandi_(nama, t.s, isi.sandi);
  const catat = () => { const h = JSON.parse(p.getProperty('H_' + nama) || 'null'); if (t.b && h && h[0] >= t.b) return false; p.setProperty('H_' + nama, JSON.stringify(tambah_(h, isi))); return true; };
  if (t.b) { if (!terkunci_(catat)) { if (t.e) return { u: t.e }; salah_('HABIS'); } }
  // Tanpa batas jumlah, hitungannya kira-kira: dua orang yang membuka tepat bersamaan bisa terhitung satu. Gagal mencatat tidak menahan pembukaan.
  else try { catat(); } catch (x) { console.error(x); }
  return { u: isi.os === 'ios' && t.i || isi.os === 'android' && t.r || t.u };
}
/** Catatan: [jumlah, tanggal terakhir, jumlah per hari yang berakhir di tanggal itu, dari QR, dari HP]. */
function tambah_(h, isi) {
  const kini = hariIni_(), l = h && h[2] ? String(h[2]).split(',').map(Number) : [0], lama = h && h[1] || kini;
  for (let n = Math.min(BATAS.hariCatat, Math.round((Date.parse(kini) - Date.parse(lama)) / 864e5)); n > 0; n--) l.push(0);
  l[l.length - 1]++;
  return [(h ? h[0] : 0) + 1, kini, l.slice(-BATAS.hariCatat).join(','), (h && h[3] || 0) + (isi.qr === true ? 1 : 0), (h && h[4] || 0) + (isi.os === 'ios' || isi.os === 'android' ? 1 : 0)];
}
const sandi_ = (v, garam) => { let x = garam + '|' + v; for (let i = 0; i < 40; i++) x = sidik_(garam + x); return garam + ':' + x.slice(0, 40); };
function sandiBaru_(v) { const s = String(v); if (s.length < 6 || s.length > 60) salah_('SANDI_PENDEK'); return sandi_(s, acak_(8)); }
/** Sepuluh kali salah dalam 10 menit: link itu berhenti menerima percobaan sampai waktunya lewat. */
function cocokSandi_(nama, simpan, v) {
  if (typeof v !== 'string' || !v) salah_('SANDI');
  const c = simpanan_(), k = 'P_' + nama, n = Number(c.get(k) || 0);
  if (n >= BATAS.salahSandi) salah_('SANDI_BATAS');
  if (v.length > 60 || sandi_(v, simpan.split(':')[0]) !== simpan) { c.put(k, String(n + 1), 600); salah_('SANDI_SALAH'); }
}

/** Login diperiksa oleh script portal, lalu diingat sebentar. Pencabutan akses berlaku paling lama 5 menit kemudian. */
function siapa_(isi) {
  const kirim = typeof isi.bukti === 'string' ? { bukti: isi.bukti } : typeof isi.sesi === 'string' ? { sesi: isi.sesi } : salah_('LOGIN');
  const c = simpanan_(), k = 'S_' + sidik_(JSON.stringify(kirim)), lama = c.get(k);
  if (lama) return JSON.parse(lama);
  const r = UrlFetchApp.fetch(SKRIP_PORTAL, { method: 'post', contentType: 'text/plain', payload: JSON.stringify(Object.assign({ aksi: 'saya' }, kirim)), muteHttpExceptions: true });
  let j = null; try { j = JSON.parse(r.getContentText()); } catch (x) { j = null; }
  if (!j || j.galat && j.galat !== 'LOGIN') salah_('PORTAL');
  if (j.galat) salah_('LOGIN');
  if (j.terdaftar !== true || !j.email) salah_('TIDAK_TERDAFTAR');
  const w = { email: String(j.email).toLowerCase(), nama: rapi_(j.nama, 80), kelola: j.kelola === true };
  c.put(k, JSON.stringify(w), BATAS.ingatLogin);
  return w;
}

function jatah_(nama, batas) {
  const c = simpanan_(), k = 'J_' + sidik_(nama).slice(0, 32) + '_' + Math.floor(Date.now() / 3600000), n = Number(c.get(k) || 0);
  if (n >= batas) salah_('BATAS');
  c.put(k, String(n + 1), 3600);
}

/** Apps Script tidak punya URL(), jadi alamat dibaca dengan pola yang ketat: https, tanpa nama pengguna, tanpa spasi. */
function url_(v) {
  const u = String(v == null ? '' : v).trim(), m = /^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?::443)?([\/?#][^\s<>"\\^`{|}]*)?$/i.exec(u);
  if (!m || u.length > BATAS.url) salah_('URL');
  const host = m[1].toLowerCase();
  if (host === 'prasarana-tj.github.io' && /^\/s(\/|$)/.test(m[2] || '')) salah_('URL'); // link pendek ke link pendek bisa berputar
  return { u, host };
}
const diSharepoint_ = host => /(^|\.)(sharepoint\.com|1drv\.ms|onedrive\.live\.com)$/.test(host);

/**
 * 'login' hanya bila SharePoint terbukti meminta login kepada pengunjung tanpa akun. Selain itu, termasuk bila ragu, 'terbuka'.
 * 'web' = bukan SharePoint atau OneDrive.
 */
function jenis_(t) {
  if (!diSharepoint_(t.host)) return 'web';
  try {
    const r = UrlFetchApp.fetch(t.u, { followRedirects: false, muteHttpExceptions: true }), kode = r.getResponseCode(), kepala = r.getHeaders();
    const ke = String(kepala.Location || kepala.location || '');
    if (kode === 401 || kode === 403) return 'login';
    if (kode >= 300 && kode < 400 && (/^https:\/\/login\.microsoftonline\.com\//i.test(ke) || /^(https:\/\/[a-z0-9-]+\.sharepoint\.com)?\/[^?#]*(_layouts\/15\/Authenticate\.aspx|_forms\/default\.aspx)/i.test(ke))) return 'login';
  } catch (x) { console.error(x); }
  return 'terbuka';
}

const acak_ = n => { const h = sidik_([1, 2, 3].map(() => Utilities.getUuid()).join('.')); let t = ''; for (let i = 0; i < n; i++) t += HURUF[parseInt(h.slice(i * 4, i * 4 + 4), 16) % HURUF.length]; return t; };
function tanggal_(v) {
  const t = String(v || ''); if (!t) return '';
  const d = new Date(t + 'T00:00:00Z');
  if (!/^20\d\d-\d\d-\d\d$/.test(t) || isNaN(d) || d.toISOString().slice(0, 10) !== t || t < hariIni_()) salah_('TANGGAL');
  return t;
}
/** Link terbuka yang bukan untuk umum wajib berakhir, paling lama setahun. */
function batasTerbuka_(x) {
  if (!x) salah_('PERLU_TANGGAL');
  if (Date.parse(x) > Date.parse(hariIni_()) + BATAS.hariTerbuka * 864e5) salah_('TANGGAL');
}
/** Alamat tambahan (khusus iPhone, khusus Android, sesudah berakhir) tidak boleh berkas yang terbuka tanpa login. */
function lain_(v) { if (!v) return ''; const t = url_(v); if (t.u.length > 1000) salah_('URL'); if (jenis_(t) === 'terbuka') salah_('LAIN_TERBUKA'); return t.u; }
function jumlah_(v) { if (v === '' || v == null) return 0; const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 100000) salah_('JUMLAH'); return n; }
/** Isian yang boleh kosong. Hanya yang dikirim yang diubah. Dihitung di luar kunci, karena memeriksa alamat butuh waktu. */
function pilihan_(isi) {
  const o = {};
  if (isi.kelompok !== undefined) o.l = rapi_(isi.kelompok, 40);
  if (isi.batas !== undefined) o.b = jumlah_(isi.batas);
  if (isi.ios !== undefined) o.i = lain_(isi.ios);
  if (isi.android !== undefined) o.r = lain_(isi.android);
  if (isi.setelah !== undefined) o.e = lain_(isi.setelah);
  if (isi.sandi !== undefined) o.s = isi.sandi === '' ? '' : sandiBaru_(isi.sandi);
  return o;
}
const pakai_ = (t, o) => { for (const k in o) if (o[k]) t[k] = o[k]; else delete t[k]; };
const tampil_ = (nama, t, h, w) => ({ nama, url: t.u, judul: t.j, jenis: t.g, umum: Boolean(t.p), berakhir: t.x || '', mati: Boolean(t.m), waktu: t.w, milik: t.o === w.email, oleh: t.n, dibuka: h ? h[0] : 0, terakhir: h ? h[1] || '' : '', hari: h && h[2] || '', qr: h && h[3] || 0, hp: h && h[4] || 0,
  kelompok: t.l || '', sandi: Boolean(t.s), batas: t.b || 0, ios: t.i || '', android: t.r || '', setelah: t.e || '' });
function milik_(nama, w) {
  const n = String(nama || ''), t = NAMA.test(n) && n.length <= 60 ? JSON.parse(sifat_().getProperty('L_' + n) || 'null') : null;
  if (!t || t.o !== w.email && !w.kelola) salah_('TIDAK_ADA');
  return t;
}
const hitung_ = nama => JSON.parse(sifat_().getProperty('H_' + nama) || 'null');

const AKSI = {
  periksa(isi, w) { const t = url_(isi.url); jatah_('periksa ' + w.email, BATAS.periksaPerJam); return { jenis: jenis_(t) }; },

  daftar(isi, w) {
    const s = sifat_().getProperties();
    return { kelola: w.kelola, link: Object.keys(s).filter(k => k.startsWith('L_')).map(k => [k.slice(2), JSON.parse(s[k])]).filter(([, t]) => w.kelola || t.o === w.email)
      .map(([n, t]) => tampil_(n, t, JSON.parse(s['H_' + n] || 'null'), w)).sort((a, b) => b.waktu.localeCompare(a.waktu)) };
  },

  buat(isi, w) {
    const t = url_(isi.url), minta = String(isi.nama || '').trim().toLowerCase(), judul = rapi_(isi.judul, 100), x = tanggal_(isi.berakhir), umum = isi.umum === true;
    if (minta && (minta.length < 3 || minta.length > 40 || !NAMA.test(minta) || TERLARANG.includes(minta))) salah_('NAMA');
    jatah_('buat ' + w.email, BATAS.buatPerJam);
    const g = jenis_(t), jaga = g === 'terbuka' && !umum;
    if (jaga) batasTerbuka_(x);
    const o = pilihan_(isi);
    return terkunci_(() => {
      const s = sifat_().getProperties(), kunci = Object.keys(s);
      if (kunci.filter(k => k.startsWith('L_')).length >= BATAS.link || kunci.reduce((a, k) => a + k.length + s[k].length, 0) > BATAS.total) salah_('PENUH');
      const nama = !minta ? acak_(8) : jaga ? minta + '-' + acak_(8) : minta;
      if (s['L_' + nama]) salah_('NAMA_DIPAKAI');
      const v = { u: t.u, j: judul, g, o: w.email, n: w.nama, w: new Date().toISOString() };
      if (x) v.x = x; if (umum && g === 'terbuka') v.p = 1; if (!minta || jaga) v.a = 1; pakai_(v, o);
      sifat_().setProperty('L_' + nama, JSON.stringify(v));
      return { link: tampil_(nama, v, null, w) };
    });
  },

  /** Nama tidak bisa diubah, supaya QR yang sudah dicetak tetap berlaku. Tujuannya bisa diganti. */
  ubah(isi, w) {
    milik_(isi.nama, w); jatah_('buat ' + w.email, BATAS.buatPerJam);
    const baru = isi.url === undefined ? null : url_(isi.url), g = baru && jenis_(baru), o = pilihan_(isi);
    return terkunci_(() => {
      const t = milik_(isi.nama, w);
      if (baru && baru.u !== t.u) {
        t.u = baru.u; t.g = g; if (g !== 'terbuka') delete t.p;
        if (g === 'terbuka' && isi.umum === true) t.p = 1;
      }
      pakai_(t, o);
      if (isi.judul !== undefined) t.j = rapi_(isi.judul, 100);
      if (isi.berakhir !== undefined && isi.berakhir !== (t.x || '')) { const x = tanggal_(isi.berakhir); if (x) t.x = x; else delete t.x; }
      if (isi.mati !== undefined) { if (isi.mati === true) t.m = 1; else delete t.m; }
      if (t.g === 'terbuka' && !t.p && !t.m) { if (!t.a) salah_('JADI_TERBUKA'); batasTerbuka_(t.x); }
      sifat_().setProperty('L_' + isi.nama, JSON.stringify(t));
      return { link: tampil_(isi.nama, t, hitung_(isi.nama), w) };
    });
  },

  hapus(isi, w) { return terkunci_(() => { milik_(isi.nama, w); const p = sifat_(); p.deleteProperty('L_' + isi.nama); p.deleteProperty('H_' + isi.nama); return { ok: true }; }); }
};

/** Jalankan sekali dari editor setelah memasang, untuk memberi izin dan memastikan script portal menjawab. */
function periksaPasang() { try { siapa_({ sesi: '0'.repeat(64) }); } catch (x) { console.log(x.message === 'LOGIN' ? 'Siap: script portal menjawab.' : 'Belum siap: ' + x.message); } }
/** Jalankan dari editor untuk melihat apakah satu alamat dikenali meminta login. */
function cobaJenis(alamat) { console.log(jenis_(url_(alamat))); }
/** Salinan semua link ke log, sebelum mengganti versi. */
function cadangkan() { console.log(JSON.stringify(sifat_().getProperties())); }
