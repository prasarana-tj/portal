// PDF Rekap absensi, dipindahkan dari dashboard "Kehadiran Tim 2026". Dimuat hanya saat tombol unduh ditekan.
(() => {
const WH = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,350,556,350,222,556,333,1000,556,556,333,1000,667,333,1000,350,611,350,350,222,222,333,333,350,556,1000,333,1000,500,333,944,350,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500], WB = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,350,556,350,278,556,500,1000,556,556,333,1000,667,333,1000,350,611,350,350,278,278,500,500,350,556,1000,333,1000,556,333,944,350,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556];
const MAP = {0x2013:0x96, 0x2014:0x97, 0x2018:0x91, 0x2019:0x92, 0x201C:0x93, 0x201D:0x94, 0x2022:0x95, 0x2026:0x85, 0x20AC:0x80};
const enc = s => { let o = ''; for (const ch of String(s == null ? '' : s)) { let c = ch.codePointAt(0); if (MAP[c]) c = MAP[c]; else if (c > 255 || (c < 32)) c = c === 9 ? 32 : 63; o += String.fromCharCode(c); } return o; };
const wid = (s, size, bold) => { const W = bold ? WB : WH; let t = 0; for (const ch of enc(s)) { const c = ch.charCodeAt(0); t += (c >= 32 ? W[c - 32] : 500) || 500; } return t * size / 1000; };
const esc = s => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '); };
function Doc() { this.pages = []; this.W = 595.28; this.H = 841.89; }
Doc.prototype.page = function () { this.c = []; this.pages.push(this.c); return this; };
Doc.prototype.rect = function (x, y, w, h, col) { this.c.push(hex(col) + ' rg ' + x.toFixed(2) + ' ' + (this.H - y - h).toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re f'); return this; };
Doc.prototype.line = function (x1, y1, x2, y2, col, lw, dash) { this.c.push('q ' + hex(col) + ' RG ' + (lw || 1) + ' w ' + (dash ? '[' + dash + '] 0 d ' : '') + x1.toFixed(2) + ' ' + (this.H - y1).toFixed(2) + ' m ' + x2.toFixed(2) + ' ' + (this.H - y2).toFixed(2) + ' l S Q'); return this; };
Doc.prototype.text = function (x, y, s, size, bold, col, align) { let xx = x; if (align === 'right') xx = x - wid(s, size, bold); else if (align === 'center') xx = x - wid(s, size, bold) / 2; this.c.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + hex(col || '#0B1B3A') + ' rg ' + xx.toFixed(2) + ' ' + (this.H - y).toFixed(2) + ' Td (' + esc(enc(s)) + ') Tj ET'); return this; };
Doc.prototype.wrap = function (s, size, bold, maxw) { const out = []; for (const para of String(s || '').split(/\n/)) { let line = ''; for (const w of para.split(/\s+/).filter(Boolean)) { const t = line ? line + ' ' + w : w; if (wid(t, size, bold) <= maxw || !line) line = t; else { out.push(line); line = w; } } out.push(line); } return out; };
Doc.prototype.para = function (x, y, s, size, bold, col, maxw, lh) { const ls = this.wrap(s, size, bold, maxw); ls.forEach((l, i) => this.text(x, y + i * (lh || size * 1.35), l, size, bold, col)); return y + ls.length * (lh || size * 1.35); };
Doc.prototype.bytes = function () {
  const objs = []; const add = s => { objs.push(s); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>'); add('PAGES');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = [];
  for (const c of this.pages) { const st = c.join('\n'); const ci = add('<< /Length ' + st.length + ' >>\nstream\n' + st + '\nendstream'); kids.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + this.W + ' ' + this.H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + ci + ' 0 R >>')); }
  objs[1] = '<< /Type /Pages /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xr = out.length; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info << /Title (Rapor kehadiran ' + TAHUN + ') /Producer (Departemen Pengembangan Prasarana) >> >>\nstartxref\n' + xr + '\n%%EOF';
  const b = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 255; return b;
};
const BL = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const tgl = t => { if (!t) return '-'; const d = new Date(t + 'T00:00:00Z'); return d.getUTCDate() + ' ' + BL[d.getUTCMonth()]; };
let TAHUN = '';
const num = v => v == null ? '-' : (Math.round(v * 10) / 10).toString().replace('.', ',');
const pct = v => num(v) + '%';
const jam = s => s && s !== '-' ? s.replace(':', '.') : '-';
const SC = {tepat:'#2A66C8', telat:'#E86F12', tanpa_masuk:'#DD3393', tanpa_pulang:'#7A357B', tanpa_rekaman:'#D62126', cuti:'#0F9A7C', izin:'#A9B4C5'};
const SL = [['tepat','Tepat dan lengkap'],['telat','Telat'],['tanpa_masuk','Tanpa tap masuk'],['tanpa_pulang','Tanpa tap pulang'],['tanpa_rekaman','Tanpa rekaman'],['cuti','Cuti'],['izin','Izin']];
const STRIP = ['#D62126','#2F489C','#FDCB1C','#512C62','#D46425','#1BAC47','#914900','#DD3393','#45A49E','#9B1F21','#312F92','#7ABF7C','#7A357B','#F58929'];
function rapor(d, r, H, t, catatan, nomor, total) {
  const W = d.W, M = 40, IW = W - 2 * M; d.page();
  d.rect(0, 0, W, 118, '#0B1B3A');
  d.rect(M, 30, 8, 8, '#FDCB1C'); d.text(M + 14, 37.5, 'RAPOR KEHADIRAN ' + TAHUN + '  ·  DEPARTEMEN PENGEMBANGAN PRASARANA', 8.5, true, '#FDCB1C');
  d.text(M, 66, r.nama, 22, true, '#FFFFFF');
  d.text(M, 86, (r.jabatan || '') + '  ·  ' + tgl(r.mulai) + ' sampai ' + tgl(t.sampai) + ' ' + TAHUN + '  ·  ' + r.hari + ' hari kerja', 10, false, '#C9D3E3');
  d.text(W - M, 70, pct(r.pct_tepat), 28, true, '#FFFFFF', 'right'); d.text(W - M, 86, 'tepat waktu dan lengkap', 9.5, false, '#C9D3E3', 'right');
  const sw = W / STRIP.length; STRIP.forEach((c, i) => d.rect(i * sw, 118, sw + 0.5, 6, c));
  let y = 150;
  let n = r.nama + ' tepat waktu dan lengkap di ' + pct(r.pct_tepat) + ' hari kerja sejak ' + tgl(r.mulai) + ', ' + (r.pct_tepat >= t.pct_tepat ? 'di atas' : 'di bawah') + ' rata-rata tim (' + pct(t.pct_tepat) + ').';
  n += r.telat ? ' Telat ' + r.telat + ' hari, rata-rata ' + (r.rata_telat || 0) + ' menit' + (r.telat_30 ? ', ' + r.telat_30 + ' di antaranya dalam 30 hari kerja terakhir.' : '.') : ' Tidak pernah telat.';
  if (r.tak_lengkap_30) n += ' Ada ' + r.tak_lengkap_30 + ' hari tap belum lengkap yang belum diajukan koreksi dalam 30 hari kerja terakhir.';
  y = d.para(M, y, n, 11, false, '#0B1B3A', IW, 15) + 14;
  const K = [['#2A66C8', pct(r.pct_tepat), 'Tepat waktu dan lengkap'], ['#E86F12', r.telat + ' hari', 'Telat, rata-rata ' + (r.rata_telat || 0) + ' menit'], ['#DD3393', r.tak_lengkap + ' hari', 'Tap belum lengkap'], ['#D62126', r.tanpa_rekaman + ' hari', 'Tanpa rekaman'], ['#7A357B', r.koreksi + ' kali', 'Koreksi absen, ' + r.koreksi_lupa + ' karena lupa tap'], ['#0F9A7C', r.cuti + ' dan ' + r.izin + ' hari', 'Cuti dan izin'], ['#234E9B', num(r.lembur_total) + ' jam', 'Lembur: ' + num(r.lembur_realisasi) + ' realisasi + ' + num(r.lembur_rencana) + ' rencana'], ['#6B7A93', jam(r.masuk_median) + ' - ' + jam(r.pulang_median), 'Masuk dan pulang biasanya']];
  const cw = (IW - 3 * 14) / 4;
  K.forEach(([c, v, l], i) => { const x = M + (i % 4) * (cw + 14), yy = y + Math.floor(i / 4) * 62; d.rect(x, yy, cw, 3, c); d.text(x, yy + 24, v, 15, true, '#0B1B3A'); d.para(x, yy + 38, l, 8.5, false, '#4A5A78', cw, 10.5); });
  y += 2 * 62 + 14;
  // bulan
  d.text(M, y, 'Tepat waktu dan lengkap per bulan', 11, true); y += 20;
  const mine = H.filter(x => x.nik === r.nik).sort((a, b) => a.tanggal < b.tanggal ? -1 : 1);
  const bm = {}; for (const x of mine) { const b = x.bulan; const o = bm[b] || (bm[b] = {k:0, t:0}); if (x.status !== 'cuti' && x.status !== 'izin') { o.k++; if (x.status === 'tepat') o.t++; } }
  const ms = Object.keys(bm).sort(); const ch = 110, bw = IW / 12;
  d.line(M, y + ch, M + IW, y + ch, '#B9C6DA', 0.8); d.line(M, y + ch * 0.2, M + IW, y + ch * 0.2, '#E3E8F0', 0.5, '2 2'); d.text(M + IW, y + ch * 0.2 - 3, '80%', 7.5, false, '#6B7A93', 'right');
  for (let i = 0; i < 12; i++) { const b = TAHUN + '-' + String(i + 1).padStart(2, '0'); const x = M + i * bw; d.text(x + bw / 2, y + ch + 12, BL[i], 8.5, false, '#4A5A78', 'center'); const o = bm[b]; if (!o || !o.k) continue; const v = Math.round(100 * o.t / o.k); const h = ch * v / 100; d.rect(x + bw * 0.18, y + ch - h, bw * 0.64, Math.max(h, 0.5), v < 80 ? '#E86F12' : '#2A66C8'); d.text(x + bw / 2, y + ch - h - 4, String(v), 8.5, true, '#0B1B3A', 'center'); }
  y += ch + 34;
  // hari
  d.text(M, y, 'Status setiap hari kerja', 11, true); y += 10;
  const dw = IW / Math.max(mine.length, 1);
  mine.forEach((x, i) => d.rect(M + i * dw, y, Math.max(dw - (dw > 2 ? 0.6 : 0), 0.5), 20, SC[x.status] || '#A9B4C5'));
  let lm = ''; mine.forEach((x, i) => { const m = x.tanggal.slice(5, 7); if (m !== lm) { lm = m; d.text(M + i * dw, y + 31, BL[+m - 1], 7.5, false, '#4A5A78'); } });
  y += 46; let lx = M;
  for (const [k, l] of SL) { if (lx + wid(l, 8.5, false) + 16 > M + IW) { lx = M; y += 13; } d.rect(lx, y - 7, 8, 8, SC[k]); d.text(lx + 11, y, l, 8.5, false, '#4A5A78'); lx += wid(l, 8.5, false) + 26; }
  y += 26;
  // catatan
  d.text(M, y, 'Catatan atasan', 11, true); y += 8;
  const boxH = Math.max(80, d.H - 150 - y); d.rect(M, y, IW, boxH, '#F5F8FC'); d.rect(M, y, 3, boxH, '#234E9B');
  if (catatan && catatan.trim()) d.para(M + 14, y + 20, catatan.trim(), 10.5, false, '#0B1B3A', IW - 28, 14.5);
  else for (let i = 1; i <= 6 && i * 22 < boxH; i++) d.line(M + 14, y + i * 22, M + IW - 14, y + i * 22, '#C9D3E3', 0.6);
  const sy = d.H - 78; d.line(M + IW - 190, sy, M + IW, sy, '#0B1B3A', 0.6); d.text(M + IW - 190, sy + 12, 'Kepala Departemen Pengembangan Prasarana', 8, false, '#4A5A78');
  d.line(M, d.H - 44, M + IW, d.H - 44, '#D9E0EA', 0.6);
  d.text(M, d.H - 30, 'PT Transportasi Jakarta  ·  Data LinovHR sampai ' + tgl(t.sampai) + ' ' + TAHUN + '  ·  Tepat waktu: tap masuk paling lambat 08.00 dan ada tap pulang', 7.5, false, '#6B7A93');
  d.text(M + IW, d.H - 30, nomor + ' / ' + total, 7.5, false, '#6B7A93', 'right');
}
const raporPDF = (people, X) => { TAHUN = X.ringkas.tahun; const harian = X.harian, ringkas = X.ringkas, catatan = {}; const d = new Doc(); people.forEach((r, i) => rapor(d, r, harian, ringkas, (catatan || {})[r.nik] || '', i + 1, people.length)); return d.bytes(); };
// Seluruh dashboard sebagai PDF: ringkasan, per orang, dan yang perlu ditindak
const dashPDF = X => {
  TAHUN = X.ringkas.tahun;
  const d = new Doc(), W = d.W, M = 40, IW = W - 2 * M, r = X.ringkas, t = X.temuan, A = '#4A5A78';
  let y = 0;
  const kaki = () => { d.line(M, d.H - 44, M + IW, d.H - 44, '#D9E0EA', 0.6); d.text(M, d.H - 30, 'PT Transportasi Jakarta  ·  Data LinovHR sampai ' + tgl(r.sampai) + ' ' + TAHUN + '  ·  Tepat waktu: tap masuk paling lambat 08.00 dan ada tap pulang', 7.5, false, '#6B7A93'); d.text(M + IW, d.H - 30, String(d.pages.length), 7.5, false, '#6B7A93', 'right'); };
  const hal = judul => { d.page(); d.rect(0, 0, W, 54, '#0B1B3A'); d.rect(M, 24, 8, 8, '#FDCB1C'); d.text(M + 14, 32, judul, 13, true, '#FFFFFF'); const sw = W / STRIP.length; STRIP.forEach((c, i) => d.rect(i * sw, 54, sw + 0.5, 4, c)); kaki(); y = 84; };
  // halaman 1
  d.page(); d.rect(0, 0, W, 118, '#0B1B3A'); d.rect(M, 30, 8, 8, '#FDCB1C');
  d.text(M + 14, 37.5, 'DEPARTEMEN PENGEMBANGAN PRASARANA  ·  LINOVHR', 8.5, true, '#FDCB1C');
  d.text(M, 66, 'Kehadiran Tim ' + TAHUN, 22, true, '#FFFFFF');
  d.text(M, 86, r.orang + ' anggota tim  ·  ' + tgl(r.mulai) + ' sampai ' + tgl(r.sampai) + ' ' + TAHUN + '  ·  ' + r.hari_kerja + ' hari kerja', 10, false, '#C9D3E3');
  d.text(W - M, 70, pct(r.pct_tepat), 28, true, '#FFFFFF', 'right'); d.text(W - M, 86, 'tepat waktu dan lengkap', 9.5, false, '#C9D3E3', 'right');
  const sw = W / STRIP.length; STRIP.forEach((c, i) => d.rect(i * sw, 118, sw + 0.5, 6, c)); kaki();
  const al = X.alasan[0] || {};
  y = d.para(M, 150, 'Dari ' + Number(r.hari_orang).toLocaleString('id-ID') + ' hari kerja anggota tim, ' + pct(r.pct_tepat) + ' tepat waktu dan lengkap. ' + t.top_telat_nama + ' telat ' + t.top_telat + ' hari, ' + pct(t.top_telat_share) + ' dari semua hari telat tim. Tanpa orang itu, ketepatan tim ' + pct(t.pct_tepat_tanpa_top) + '. Alasan koreksi terbanyak adalah ' + String(al.label || '-').toLowerCase() + ' (' + pct(al.pct) + ').', 11, false, '#0B1B3A', IW, 15) + 12;
  const K = [['#2A66C8', pct(r.pct_tepat), 'Tepat waktu dan lengkap'], ['#E86F12', r.telat + ' hari', 'Datang terlambat, rata-rata ' + r.telat_menit_rata + ' menit'], ['#DD3393', r.tak_lengkap + ' hari', 'Tap belum lengkap'], ['#D62126', r.tanpa_rekaman + ' hari', 'Tanpa rekaman'], ['#7A357B', r.koreksi + ' kali', 'Koreksi absen, ' + r.koreksi_lupa + ' karena lupa tap'], ['#234E9B', num(r.lembur_total) + ' jam', 'Lembur: ' + num(r.lembur_jam) + ' realisasi, ' + num(r.lembur_rencana_jam) + ' rencana']];
  const cw = (IW - 28) / 3;
  K.forEach(([c, v, l], i) => { const x = M + (i % 3) * (cw + 14), yy = y + Math.floor(i / 3) * 58; d.rect(x, yy, cw, 3, c); d.text(x, yy + 23, v, 15, true, '#0B1B3A'); d.para(x, yy + 36, l, 8.5, false, A, cw, 10.5); });
  y += 2 * 58 + 14;
  const batang = (judul, rows, ket) => { // rows: [bulan, [[nilai, warna]...], label]
    d.text(M, y, judul, 11, true); y += 18; const ch = 92, bw = IW / 12, mx = Math.max(1, ...rows.map(q => q[1].reduce((a, b) => a + b[0], 0)));
    d.line(M, y + ch, M + IW, y + ch, '#B9C6DA', 0.8);
    for (let i = 0; i < 12; i++) d.text(M + i * bw + bw / 2, y + ch + 12, BL[i], 8.5, false, A, 'center');
    rows.forEach(([b, seg, lab]) => { const x = M + (+b.slice(5, 7) - 1) * bw; let yy = y + ch; seg.forEach(([v, c]) => { const h = ch * v / mx; if (h > 0) { yy -= h; d.rect(x + bw * 0.18, yy, bw * 0.64, h, c); } }); if (lab) d.text(x + bw / 2, yy - 4, lab, 8, true, '#0B1B3A', 'center'); });
    y += ch + 24; if (ket) { d.text(M, y, ket, 8, false, A); y += 4; } y += 20; };
  batang('Tepat waktu dan lengkap per bulan (%)', X.bulanan.filter(b => b.pct_tepat != null).map(b => [b.bulan, [[b.pct_tepat, b.pct_tepat < 80 ? '#E86F12' : '#2A66C8']], num(b.pct_tepat)]), 'Oranye: di bawah 80%.');
  batang('Jam lembur per bulan', X.lembur_bulan.map(b => { const s = b.realisasi + b.rencana; return [b.bulan, [[b.realisasi, '#234E9B'], [b.rencana, '#A9BFE3']], s ? num(s) : '']; }), 'Biru tua: realisasi. Biru muda: rencana yang belum direalisasi.');
  // alasan koreksi
  hal('Koreksi absen dan rekap per orang');
  d.text(M, y, 'Alasan koreksi absen', 11, true); y += 16; const am = Math.max(1, ...X.alasan.map(a => a.jumlah));
  X.alasan.forEach(a => { d.text(M, y, a.label, 9, false, '#0B1B3A'); d.rect(M + 170, y - 7.5, (IW - 250) * a.jumlah / am, 9, '#7A357B'); d.text(M + IW, y, a.jumlah + ' (' + pct(a.pct) + ')', 9, true, '#0B1B3A', 'right'); y += 15; });
  y += 18; d.text(M, y, 'Rekap per orang', 11, true); y += 10;
  const C = [['Nama', 0], ['Tepat', 192], ['Telat', 238], ['Belum lengkap', 296], ['Tanpa rekaman', 356], ['Koreksi', 402], ['Cuti', 434], ['Izin', 464], ['Lembur', IW - 6]];
  const kep = () => { d.rect(M, y, IW, 28, '#0B1B3A'); C.forEach(([l, x], i) => { const p = l.split(' '); if (!i) d.text(M + 6, y + 17, l, 8, true, '#FFFFFF'); else if (p.length > 1) { d.text(M + x, y + 12, p[0], 8, true, '#FFFFFF', 'right'); d.text(M + x, y + 22, p[1], 8, true, '#FFFFFF', 'right'); } else d.text(M + x, y + 17, l, 8, true, '#FFFFFF', 'right'); }); y += 28; };
  kep();
  X.orang.slice().sort((a, b) => (a.pct_tepat == null ? 999 : a.pct_tepat) - (b.pct_tepat == null ? 999 : b.pct_tepat)).forEach((o, i) => {
    if (y + 20 > d.H - 60) { hal('Rekap per orang'); kep(); }
    if (i % 2) d.rect(M, y, IW, 20, '#F5F8FC');
    [o.nama, pct(o.pct_tepat), o.telat, o.tak_lengkap, o.tanpa_rekaman, o.koreksi, o.cuti, o.izin, num(o.lembur_total)].forEach((v, j) => d.text(M + (j ? C[j][1] : 6), y + 13.5, v, 9, j < 2, '#0B1B3A', j ? 'right' : undefined)); y += 20; });
  y += 14; d.text(M, y, 'Tepat: persen hari kerja di luar cuti dan izin. Kolom lain dalam hari, koreksi dalam kali, lembur dalam jam (realisasi dan rencana).', 8, false, A);
  // perlu ditindak
  hal('Perlu ditindak, 30 hari kerja terakhir');
  const by = new Map(); X.tindak.forEach(q => { const o = by.get(q.nik) || {nama: q.nama, a: [], b: []}; (q.status === 'tanpa_rekaman' ? o.b : o.a).push(q.tanggal); by.set(q.nik, o); });
  const daftar = (judul, baris, kosong) => { if (y + 50 > d.H - 60) hal('Perlu ditindak, 30 hari kerja terakhir'); d.text(M, y, judul, 11, true); y += 18; if (!baris.length) { d.text(M, y, kosong, 9.5, false, A); y += 26; return; }
    baris.forEach(([n, s]) => { const ls = d.wrap(s, 9, false, IW - 150); if (y + ls.length * 12 + 8 > d.H - 60) hal('Perlu ditindak, 30 hari kerja terakhir'); d.text(M, y, n, 9, true); ls.forEach((l, i) => d.text(M + 150, y + i * 12, l, 9, false, '#0B1B3A')); y += ls.length * 12 + 3; d.line(M, y - 7, M + IW, y - 7, '#E3E8F0', 0.5); y += 6; }); y += 16; };
  const tg = a => a.slice().sort().map(tgl).join(', '); const org = [...by.values()];
  daftar('Tap belum lengkap, belum diajukan koreksi', org.filter(o => o.a.length).map(o => [o.nama, o.a.length + ' hari: ' + tg(o.a)]), 'Tidak ada.');
  daftar('Tidak ada rekaman sama sekali', org.filter(o => o.b.length).map(o => [o.nama, o.b.length + ' hari: ' + tg(o.b)]), 'Tidak ada.');
  daftar('Telat 3 kali atau lebih', X.telat30.map(o => [o.nama, o.kali + ' kali, total ' + o.menit + ' menit, paling lama ' + o.maks + ' menit']), 'Tidak ada.');
  return d.bytes();
};
window.RaporPDF = { rapor: raporPDF, tim: dashPDF };
})();
