// Layar menunggu bersama untuk semua halaman portal. Dimuat paling awal, jadi tampil sebelum login selesai diperiksa.
// Bus berjalan dari halte ke halte sesuai tahap yang benar-benar sudah selesai, di atas kerangka halaman yang dituju.
// Halaman baru cukup menambah satu baris di HALAMAN, lalu memanggil Muat.buka(nama, tahap).
(() => {
  const $ = s => document.querySelector(s);
  const COR = ["#D62126","#2F489C","#FDCB1C","#512C62","#D46425","#1BAC47","#914900","#DD3393","#45A49E","#9B1F21","#312F92","#7ABF7C","#7A357B","#F58929"];
  for (const w of COR) { const i = document.createElement("i"); i.style.background = w; $("#strip").append(i); }
  const HALAMAN = {
    dalam: { judul: "Dashboard prasarana", halte: ["Login", "Akses", "Dashboard"], kata: ["Memeriksa login Anda", "Memeriksa dashboard yang boleh Anda buka", "Menyiapkan dashboard"] },
    halte: { judul: "Voice of Halte", halte: ["Login", "Data halte", "Peta"], kata: ["Memeriksa login Anda", "Mengambil data halte", "Menggambar peta dan grafik"] },
    kelola: { judul: "Akses portal", halte: ["Login", "Hak kelola", "Daftar"], kata: ["Memeriksa login Anda", "Memeriksa hak pengelola", "Mengambil daftar orang"] },
    pintu: { judul: "Portal Prasarana", halte: ["Login", "Akses", "Dashboard"], kata: ["Membuka portal"] }
  };
  let kini = "", ke = -1, jam = [];
  function tahap(n) {
    const h = HALAMAN[kini]; if (!h || n === ke) return; ke = n;
    $("#muat-kata").textContent = h.kata[Math.min(n, h.kata.length - 1)] + "…";
    [...$("#muat-halte").children].forEach((l, i) => { l.className = i < n ? "lewat" : i === n ? "tuju" : ""; });
    // Bus mendekati halte berikutnya pelan-pelan, dan baru sampai setelah tahapnya selesai.
    $("#muat-bus").style.setProperty("--x", (n + .78) / h.halte.length * 100 + "%");
  }
  function buka(nama, n = 0) {
    const h = HALAMAN[nama]; if (!h) return;
    if (nama !== kini) {
      kini = nama; ke = -1; $("#muat").dataset.jenis = nama; $("#muat-judul").textContent = h.judul; $("#muat-lama").textContent = "";
      $("#muat-halte").replaceChildren(...h.halte.map(t => { const l = document.createElement("li"); l.textContent = t; return l; }));
      for (const r of document.querySelectorAll("#muat [data-rangka]")) r.hidden = r.dataset.rangka !== nama;
      const bus = $("#muat-bus"); bus.style.transition = "none"; bus.style.setProperty("--x", "0%"); void bus.offsetWidth; bus.style.transition = "";
      jam.forEach(clearTimeout);
      jam = [setTimeout(() => { $("#muat-lama").textContent = "Pertama dibuka bisa perlu sekitar 10 detik."; }, 5000), setTimeout(() => { $("#muat-lama").textContent = "Lebih lama dari biasanya. Portal masih mencoba."; }, 20000)];
    }
    tahap(n);
  }
  const tutup = () => { jam.forEach(clearTimeout); kini = ""; ke = -1; };
  window.Muat = { HALAMAN, buka, tahap, tutup };

  // Sebelum login diketahui: orang yang pernah masuk di browser ini langsung melihat bentuk halamannya,
  // pengunjung lain melihat warna halaman masuk, supaya tidak ada kerangka yang lalu hilang.
  let pernah = false;
  try { pernah = /(^|; )portal-sesi=/.test(document.cookie) || Object.keys(localStorage).some(k => /^msal\..*account\.keys/.test(k) && localStorage.getItem(k).length > 4); } catch {}
  const d = new URLSearchParams(location.search).get("d");
  // Menu ikut tampil sejak awal, supaya isi halaman tidak bergeser turun saat login selesai diperiksa.
  if (pernah && d !== "halte") { $("#nav").hidden = false; if (d) $("#nav a").removeAttribute("aria-current"); }
  buka(pernah ? { halte: "halte", akses: "kelola" }[d] || (HALAMAN[d] ? d : "dalam") : "pintu");
})();
