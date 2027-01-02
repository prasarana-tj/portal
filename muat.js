// Layar menunggu bersama untuk semua halaman portal. Dimuat paling awal, jadi tampil sebelum login selesai diperiksa.
// Isinya judul halaman, bus yang melintas, dan kerangka halaman yang dituju.
// Halaman baru cukup menambah satu baris di HALAMAN dan satu <div data-rangka> di index.html, lalu memanggil Muat.buka(nama).
(() => {
  const $ = s => document.querySelector(s);
  const COR = ["#D62126","#2F489C","#FDCB1C","#512C62","#D46425","#1BAC47","#914900","#DD3393","#45A49E","#9B1F21","#312F92","#7ABF7C","#7A357B","#F58929"];
  for (const w of COR) { const i = document.createElement("i"); i.style.background = w; $("#strip").append(i); }
  const HALAMAN = { dalam: "Dashboard prasarana", halte: "Voice of Halte", kelola: "Akses portal", absensi: "Rekap absensi", gambar: "Standar gambar kerja", pekerjaan: "Monitoring pekerjaan", link: "URL Shortener", transmital: "Transmital", tugas: "Tugas tim", datahalte: "Data halte", pintu: "Portal Prasarana" };
  let kini = "", jam = [];
  const tutup = () => { jam.forEach(clearTimeout); kini = ""; };
  function buka(nama) {
    if (nama === kini || !HALAMAN[nama]) return;
    tutup(); kini = nama; $("#muat").dataset.jenis = nama; $("#muat-judul").textContent = HALAMAN[nama]; $("#muat-kata").textContent = "Sedang dimuat…";
    for (const r of document.querySelectorAll("#muat [data-rangka]")) r.hidden = r.dataset.rangka !== nama;
    jam = [[6000, "Pertama dibuka bisa perlu sekitar 10 detik."], [20000, "Lebih lama dari biasanya. Portal masih mencoba."]].map(([t, k]) => setTimeout(() => { $("#muat-kata").textContent = k; }, t));
  }
  window.Muat = { buka, tutup };

  // Sebelum login diketahui: orang yang pernah masuk di browser ini langsung melihat bentuk halamannya,
  // pengunjung lain melihat warna halaman masuk, supaya tidak ada kerangka yang lalu hilang.
  let pernah = false;
  try { pernah = /(^|; )portal-sesi=/.test(document.cookie) || Object.keys(localStorage).some(k => /^msal\..*account\.keys/.test(k) && localStorage.getItem(k).length > 4); } catch {}
  const d = new URLSearchParams(location.search).get("d");
  // Menu ikut tampil sejak awal, supaya isi halaman tidak bergeser turun saat login selesai diperiksa.
  if (pernah && d !== "halte") { $("#nav").hidden = false; if (d) $("#nav a").removeAttribute("aria-current"); }
  buka(pernah ? { halte: "halte", akses: "kelola", "data-halte": "datahalte" }[d] || (HALAMAN[d] ? d : "dalam") : "pintu");
})();
