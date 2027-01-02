// Pengaturan portal. Tidak ada rahasia di berkas ini: ketiga ID di bawah memang boleh terlihat publik.
window.PORTAL_CONFIG = {
  // Directory (tenant) ID milik domain transjakarta.co.id
  tenantId: "7b9e7be0-e1aa-4614-834b-5a4fdcfafa12",
  domain: "transjakarta.co.id",

  // Application (client) ID "Portal Pengembangan Prasarana" di Entra ID.
  clientId: "46554f19-3e8c-4ef3-b565-fbf5b8ba8f8d",

  // Voice of Halte: skrip Google yang memeriksa bukti login, lalu mengirim data ke akun yang terdaftar.
  skrip: "https://script.google.com/macros/s/AKfycbwpwqvjmowRMOGNDrIw9E0DXidaBZh-iiuc2OFwx_yHh95xax3KVpGKJm96JL_EhnE7/exec",

  // URL Shortener: script Google tersendiri, dan alamat yang dibagikan. Ganti alamat di sini kalau pindah domain; link lama tetap berlaku.
  link: { skrip: "https://script.google.com/macros/s/AKfycbzhdnl6RSgkGXwS9oNb9uo9fLIe9AvlponHQ3v20BLgRaq78-ZpMLN7Dii-JM9StF1QMg/exec", alamat: "https://prasarana-tj.github.io/s/", rilisQr: "1" },

  // Transmital: script Google tersendiri, berjalan sebagai pemilik folder kirimannya. Dipakai menu Transmital dan halaman konsultan (kirim.html).
  transmital: { skrip: "https://script.google.com/macros/s/AKfycbwwyp9koQcZa_KaN6Hk8HMgCcV00sSo15lvY5EAcyut2PeW2KcbPxu3kxzhQwPLUnnnCw/exec" },

  // Cadangan lewat SharePoint, menunggu izin baca dari TI. Untuk memakainya, kosongkan skrip di atas.
  // Isi daftar dengan "Portal" bila kartu di beranda diatur dari List SharePoint.
  sharepoint: {
    host: "transportasijakarta.sharepoint.com", situs: "/sites/PortalDataPrasarana", daftar: null,
    halte: { data: "VoHData", suara: "VoHSuara" }
  }
};
