// Pengaturan portal. Tidak ada rahasia di berkas ini: ketiga ID di bawah memang boleh terlihat publik.
window.PORTAL_CONFIG = {
  // Directory (tenant) ID milik domain transjakarta.co.id
  tenantId: "7b9e7be0-e1aa-4614-834b-5a4fdcfafa12",
  domain: "transjakarta.co.id",

  // Application (client) ID "Portal Pengembangan Prasarana" di Entra ID.
  clientId: "46554f19-3e8c-4ef3-b565-fbf5b8ba8f8d",

  // Data dibaca dari SharePoint dengan akses milik orang yang masuk. Isi null bila hanya login yang dipakai.
  sharepoint: {
    host: "transportasijakarta.sharepoint.com", situs: "/sites/PortalDataPrasarana", daftar: "Portal",
    halte: { data: "VoHData", suara: "VoHSuara" }
  }
};
