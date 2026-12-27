(() => {
  const $ = s => document.querySelector(s);
  const COR = ["#D62126","#2F489C","#FDCB1C","#512C62","#D46425","#1BAC47","#914900","#DD3393","#45A49E","#9B1F21","#312F92","#7ABF7C","#7A357B","#F58929"];
  for (const w of COR) { const i = document.createElement("i"); i.style.background = w; $("#strip").append(i); }

  const el = (tag, teks, kelas) => { const e = document.createElement(tag); if (teks) e.textContent = teks; if (kelas) e.className = kelas; return e; };
  const lihat = id => { for (const s of document.querySelectorAll("[data-layar]")) s.hidden = s.dataset.layar !== id; };
  const pesan = (judul, isi) => { const p = $("#pesan"); p.hidden = !judul; $("#pesan-judul").textContent = judul || ""; $("#pesan-isi").textContent = isi || ""; };

  const tautan = v => { const u = v && typeof v === "object" ? v.Url : v; try { const x = new URL(u); return x.protocol === "https:" ? x.href : null; } catch { return null; } };
  const tanggal = v => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? "Data per " + d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }) : ""; };

  const GALAT = {
    IZIN: ["Izin baca data belum disetujui", "Minta TI menyetujui izin Sites.Selected untuk aplikasi portal ini."],
    AKSES: ["Akun Anda belum punya akses ke data ini", "Minta pemilik situs SharePoint menambahkan akun Anda, atau minta TI memeriksa izin aplikasi pada situs itu."],
    TIDAK_ADA: ["Data portal tidak ditemukan", "Periksa alamat situs dan nama daftar SharePoint di config.js."]
  };

  function gambar(baris) {
    const w = $("#daftar"); w.replaceChildren();
    baris.sort((a, b) => (a.Urutan ?? 99) - (b.Urutan ?? 99));
    for (const b of baris) {
      const u = tautan(b.Tautan), k = el(u ? "a" : "div", "", "kartu");
      if (u) { k.href = u; k.target = "_blank"; k.rel = "noopener noreferrer"; }
      k.append(el("h3", b.Title), el("p", b.Keterangan, "mut"), el("p", b.Kondisi, "kondisi"), el("p", tanggal(b.DataPer), "kecil"));
      w.append(k);
    }
    if (!baris.length) pesan("Daftar masih kosong", "Tambahkan baris pertama di SharePoint, lalu muat ulang halaman ini.");
  }

  async function dalam(orang) {
    $("#nama").textContent = orang.nama; $("#email").textContent = orang.email;
    $("#siapa").hidden = false; lihat("dalam");
    if (!Masuk.adaData()) return pesan("Login berhasil", "Data dashboard belum disambungkan ke SharePoint.");
    $("#memuat").hidden = false;
    try { gambar(await Masuk.baris()); }
    catch (e) { pesan(...(GALAT[e.message] || ["Data belum bisa dimuat", "Periksa koneksi, lalu muat ulang halaman ini."])); console.error(e); }
    finally { $("#memuat").hidden = true; }
  }

  function gagalMasuk(e) {
    console.error(e);
    const t = String((e && (e.errorMessage || e.message)) || "");
    if (/AADSTS50105/.test(t)) pesan("Akun Anda belum terdaftar untuk portal ini", "Minta pengelola portal menambahkan akun Anda.");
    else if (/access_denied|AADSTS65004/.test(t)) pesan("Login dibatalkan", "Tekan tombol masuk untuk mencoba lagi.");
    else pesan("Login belum berhasil", "Coba lagi. Bila berulang, kirim kode ini ke TI: " + ((t.match(/AADSTS\d+/) || [e && e.errorCode || "tidak diketahui"])[0]));
  }

  async function mulai() {
    const tombol = $("#masuk");
    if (!Masuk.siap()) { lihat("publik"); tombol.disabled = true; return pesan("Login belum aktif", "Client ID dari Microsoft Entra ID belum diisi di config.js."); }
    let orang = null;
    try { orang = await Masuk.mulai(); } catch (e) { gagalMasuk(e); }
    tombol.addEventListener("click", async () => { tombol.disabled = true; pesan(); try { await Masuk.masuk(); } catch (e) { gagalMasuk(e); tombol.disabled = false; } });
    $("#keluar").addEventListener("click", () => Masuk.keluar());
    if (orang) await dalam(orang); else lihat("publik");
  }
  mulai();
})();
