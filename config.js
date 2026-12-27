// Pengaturan portal. Tidak ada rahasia di berkas ini: ketiga ID di bawah memang boleh terlihat publik.
window.PORTAL_CONFIG = {
  // Directory (tenant) ID milik domain transjakarta.co.id
  tenantId: "7b9e7be0-e1aa-4614-834b-5a4fdcfafa12",
  domain: "transjakarta.co.id",

  // Application (client) ID "Portal Pengembangan Prasarana" di Entra ID.
  clientId: "46554f19-3e8c-4ef3-b565-fbf5b8ba8f8d",

  // Tahap 2: SharePoint List berisi baris dashboard. Kosongkan selama tahap 1 (login saja).
  // Contoh: { host: "NAMA.sharepoint.com", situs: "/sites/PortalPrasarana", daftar: "Portal" }
  sharepoint: null
};
