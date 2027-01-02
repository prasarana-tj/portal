// Kepala semua menu: garis menu tetap terlihat saat halaman digulir, dan halte kuning ikut bergerak.
// Di puncak halaman halte berada di tengah menunya, lalu meluncur ke ujung ruas menu itu sampai halaman habis.
// Saat pindah menu, halte meluncur dari menu lama. Voice of Halte punya garis bagiannya sendiri (halte.js).
(() => {
  const nav = document.querySelector("#nav"), akar = document.documentElement, tenang = matchMedia("(prefers-reduced-motion:reduce)"), LAMA = 380;
  let bingkai = 0, kini = null, dari = 0, mulai = 0;
  const minta = () => { bingkai ||= requestAnimationFrame(hitung); };
  const tengah = a => a.offsetLeft + a.offsetWidth / 2;
  function hitung(waktu) {
    bingkai = 0;
    // Baca semua ukuran dulu, baru menulis, supaya gulir tetap ringan.
    const ada = nav.offsetHeight > 0, atas = nav.offsetTop, tinggi = ada ? nav.offsetHeight - 8 : 0, a = ada && nav.querySelector("[aria-current=page]");
    const habis = akar.scrollHeight - innerHeight, t = habis > 60 ? Math.min(1, Math.max(0, scrollY / habis)) : 0, x = a ? t * (a.offsetWidth / 2 - 12) : 0;
    const sisa = mulai ? Math.max(0, 1 - (waktu - mulai) / LAMA) : 0, pindah = dari * sisa ** 3, lebar = nav.clientWidth, ujung = nav.scrollWidth - lebar, pusat = a ? tengah(a) : 0;
    akar.style.setProperty("--kepala", atas + "px"); akar.style.setProperty("--lekat", tinggi + "px");
    if (!a) return;
    nav.style.setProperty("--geser", (tenang.matches ? 0 : x + pindah).toFixed(1) + "px");
    if (a !== kini) { kini = a; if (ujung > 0) nav.scrollTo({ left: Math.min(ujung, Math.max(0, pusat - lebar / 2)), behavior: tenang.matches || !mulai ? "auto" : "smooth" }); }
    if (sisa) minta(); else mulai = 0;
  }
  // Menu aktif berganti: ingat letak halte yang lama, lalu luncurkan dari sana.
  new MutationObserver(() => {
    const a = nav.querySelector("[aria-current=page]");
    if (a && kini && a !== kini && nav.offsetHeight && kini.offsetWidth) { dari = tengah(kini) + (parseFloat(nav.style.getPropertyValue("--geser")) || 0) - tengah(a); mulai = performance.now(); }
    minta();
  }).observe(nav, { subtree: true, attributeFilter: ["aria-current", "hidden"], attributes: true });
  const ukuran = new ResizeObserver(minta); ukuran.observe(nav); ukuran.observe(nav.parentElement); ukuran.observe(document.body);
  addEventListener("scroll", minta, { passive: true }); addEventListener("resize", minta, { passive: true }); minta();
})();
