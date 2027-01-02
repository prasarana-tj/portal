// Login Microsoft 365 (MSAL) dan pembacaan SharePoint lewat Microsoft Graph.
(() => {
  const c = window.PORTAL_CONFIG;
  const GRAPH = "https://graph.microsoft.com/v1.0";
  const DATA = ["https://graph.microsoft.com/Sites.Selected"];
  // Izin SharePoint ikut diminta saat login, supaya admin TI cukup menyetujui satu kali.
  const LOGIN = ["openid", "profile", ...DATA];
  let app, akun = null, sesi = "", idSitus = null;
  // Sesi kode email disimpan di cookie sesi: berlaku di semua tab sampai browser ditutup, paling lama 12 jam.
  // Cookie berlaku untuk seluruh situs, karena timesheet di alamat yang sama ikut memakainya (satu login untuk keduanya).
  const kue = (nama, v, path = "/") => { document.cookie = `${nama}=${v}; path=${path}; secure; samesite=strict${v ? "" : "; max-age=0"}`; };
  const sesiKue = v => { kue("portal-sesi", "", location.pathname.replace(/[^/]*$/, "")); kue("portal-sesi", v); };
  const sinyal = nama => { try { localStorage.setItem(nama, String(Date.now())); } catch {} };
  // Ditulis halaman timesheet selama seorang pembimbing masuk di sana. h: alamat login 365, kosong bila masuk dengan kode email.
  const diTimesheet = () => { try { const v = JSON.parse(localStorage.getItem("tsm-pembimbing")); return v && typeof v.h === "string" ? v : null; } catch { return null; } };

  const orangnya = () => ({ jenis: "365", nama: akun.name || akun.username, email: akun.username, tanda: akun.localAccountId });

  // Login memakai jendela kecil, seperti timesheet. Setelah login, Microsoft membuka alamat portal di jendela itu;
  // jawabannya diteruskan ke halaman utama lewat jembatan resmi MSAL, lalu jendelanya menutup sendiri.
  function jendelaKecil() {
    const s = new URLSearchParams(location.hash.slice(1)).get("state");
    try { return JSON.parse(atob(s.split("|")[0].replace(/-/g, "+").replace(/_/g, "/"))).meta.interactionType === "popup"; } catch { return false; }
  }
  const JEMBATAN = ["https://cdn.jsdelivr.net/npm/@azure/msal-browser@5.32.0/lib/redirect-bridge/msal-redirect-bridge.min.js", "sha384-jsEvH6tz21Fjo7rnkPOv5uscAe3M2KHBeeS3veqf+kmdQwh260PZmrhhW5MEYbZB"];
  const teruskan = () => new Promise((_, gagal) => {
    document.body.hidden = true;
    document.head.append(Object.assign(document.createElement("script"), { src: JEMBATAN[0], integrity: JEMBATAN[1], crossOrigin: "anonymous", onerror: gagal, onload: () => msalRedirectBridge.broadcastResponseToMainFrame().catch(gagal) }));
  }).catch(e => { document.body.hidden = false; throw e; });

  async function token() {
    try {
      const r = await app.acquireTokenSilent({
        scopes: DATA, account: akun,
        cacheLookupPolicy: msal.CacheLookupPolicy.AccessTokenAndRefreshToken
      });
      return r.accessToken;
    } catch (e) {
      if (!(e instanceof msal.InteractionRequiredAuthError)) throw e;
      // Satu kali saja per tab, supaya penolakan izin tidak menjadi putaran login tanpa akhir.
      if (sessionStorage.getItem("izin-diminta")) throw new Error("IZIN");
      sessionStorage.setItem("izin-diminta", "1");
      await app.acquireTokenRedirect({ scopes: DATA, account: akun });
      return new Promise(() => {}); // halaman sedang berpindah
    }
  }

  async function graph(url, t) {
    const r = await fetch(url, { headers: { Authorization: "Bearer " + t } });
    if (r.status === 401 || r.status === 403) throw new Error("AKSES");
    if (r.status === 404) throw new Error("TIDAK_ADA");
    if (!r.ok) throw new Error("GRAPH_" + r.status);
    return r.json();
  }

  window.Masuk = {
    siap: () => Boolean(c.clientId),
    jendelaKecil,
    // Komputer memakai jendela kecil. Ponsel berpindah halaman, karena jendela kecil di sana menjadi tab baru.
    pakaiJendela: () => Boolean(window.BroadcastChannel) && matchMedia("(min-width: 761px) and (pointer: fine)").matches,
    adaData: () => Boolean(c.sharepoint),

    diTimesheet,
    // Login portal yang punya izin Timesheet diberitahukan ke halaman timesheet, supaya di sana tidak perlu login lagi.
    tandai(pembimbing) { kue("portal-akun", akun && pembimbing ? encodeURIComponent(akun.username) : ""); },

    // saatLanjut dipanggil bila login dilanjutkan dari timesheet, sebelum halaman berpindah sebentar ke Microsoft.
    async mulai(saatLanjut) {
      if (jendelaKecil()) await teruskan();
      app = new msal.PublicClientApplication({
        auth: {
          clientId: c.clientId,
          authority: "https://login.microsoftonline.com/" + c.tenantId,
          redirectUri: location.origin + location.pathname.replace(/index\.html$/, "")
        },
        // Login berlaku di semua tab sampai browser ditutup. MSAL mengenkripsi isinya dengan kunci di cookie sesi.
        cache: { cacheLocation: "localStorage" },
        system: { popupBridgeTimeout: 900000 }
      });
      await app.initialize();
      // Keluar di satu tab juga menutup tab lain, supaya data tidak tertinggal di layar.
      app.addEventCallback(k => { if (k.eventType === "msal:logoutSuccess") localStorage.setItem("portal-keluar", String(Date.now())); });
      addEventListener("storage", e => { if (e.key === "portal-keluar" && e.newValue) { localStorage.removeItem("portal-izin"); location.reload(); } });
      const diam = sessionStorage.getItem("portal-coba") === "jalan"; if (diam) sessionStorage.setItem("portal-coba", "sudah");
      // Login diam-diam yang ditolak Microsoft bukan galat: tampilkan halaman masuk biasa.
      const hasil = await app.handleRedirectPromise().catch(e => { if (!diam) throw e; console.warn(e.errorCode); return null; });
      akun = (hasil && hasil.account) || app.getAllAccounts()[0] || null;
      if (akun && akun.tenantId !== c.tenantId) akun = null;
      if (akun) { sessionStorage.removeItem("portal-coba"); if (hasil) sinyal("portal-masuk"); return orangnya(); }
      sesi = (document.cookie.match(/(?:^|; )portal-sesi=([0-9a-f]{64})(?:;|$)/) || [])[1] || "";
      if (sesi) return { jenis: "kode", nama: "", email: "", tanda: sesi.slice(-12) };
      // Sudah masuk di timesheet dengan akun 365: pakai akun itu tanpa bertanya lagi. Dicoba sekali per tab.
      const t = diTimesheet();
      if (t && t.h && !sessionStorage.getItem("portal-coba")) {
        sessionStorage.setItem("portal-coba", "jalan"); saatLanjut?.();
        await app.loginRedirect({ scopes: LOGIN, prompt: "none", loginHint: t.h });
        return new Promise(() => {}); // halaman sedang berpindah
      }
      return null;
    },
    simpanSesi: r => { sesiKue(r.sesi); sinyal("portal-masuk"); },
    lupakanSesi: () => { sesi = ""; localStorage.removeItem("portal-izin"); sesiKue(""); },
    // Tanda pengenal untuk script Google: bukti login 365, atau sesi kode email.
    async kredensial(baru) {
      if (akun) return { bukti: await this.bukti(baru) };
      if (!sesi || baru) throw new Error("LOGIN");
      return { sesi };
    },

    // Mengembalikan orangnya, atau null bila digantikan oleh tekanan tombol berikutnya.
    async masuk() {
      const minta = { scopes: LOGIN, prompt: "select_account" };
      if (!this.pakaiJendela()) return app.loginRedirect(minta);
      try {
        const r = await app.loginPopup({ ...minta, overrideInteractionInProgress: true, popupWindowAttributes: { popupSize: { width: 520, height: 700 } } });
        if (r.account.tenantId !== c.tenantId) throw new Error("LOGIN");
        akun = r.account; sinyal("portal-masuk"); return orangnya();
      } catch (e) {
        if (e.errorCode === "interaction_in_progress_cancelled") return null;
        // Browser memblokir jendela kecil: pindah halaman seperti biasa.
        if (e.errorCode === "popup_window_error" || e.errorCode === "empty_window_error") return app.loginRedirect({ ...minta, overrideInteractionInProgress: true });
        throw e;
      }
    },
    async keluar() {
      sessionStorage.removeItem("izin-diminta"); localStorage.removeItem("portal-izin");
      // Keluar berlaku juga di timesheet. Penandanya tetap ada sampai timesheet dibuka, kalau tabnya sedang tertutup.
      localStorage.removeItem("tsm-pembimbing"); localStorage.removeItem("tsm-portal"); sinyal("tsm-keluar"); kue("portal-akun", "");
      if (akun) return app.logoutRedirect({ account: akun });
      const lama = sesi; this.lupakanSesi(); localStorage.setItem("portal-keluar", String(Date.now()));
      try { await fetch(c.skrip, { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true, body: JSON.stringify({ aksi: "keluar", sesi: lama }) }); } catch {}
      location.assign(location.pathname);
    },

    // Bukti login (ID token) untuk skrip data. Diperbarui bila hampir habis masa berlakunya.
    async bukti(baru) {
      const minta = forceRefresh => app.acquireTokenSilent({ scopes: ["openid", "profile"], account: akun, forceRefresh, cacheLookupPolicy: forceRefresh ? msal.CacheLookupPolicy.RefreshToken : msal.CacheLookupPolicy.AccessTokenAndRefreshToken });
      try {
        let r = await minta(Boolean(baru));
        if (!baru && !(r.idTokenClaims.exp > Date.now() / 1000 + 120)) r = await minta(true);
        return r.idToken;
      } catch (e) {
        if (e instanceof msal.InteractionRequiredAuthError) throw new Error("LOGIN");
        throw e;
      }
    },

    // Membaca semua baris satu SharePoint List. Kolom dikenali dari nama yang tampil di SharePoint,
    // karena List hasil impor Excel memakai nama internal seperti field_1.
    async baris(nama) {
      const t = await token(), s = c.sharepoint;
      const situs = await (idSitus ??= graph(`${GRAPH}/sites/${s.host}:${s.situs}`, t).catch(e => { idSitus = null; throw e; }));
      const daftar = `${GRAPH}/sites/${situs.id}/lists/${encodeURIComponent(nama)}`;
      const kolom = (await graph(`${daftar}/columns?$select=name,displayName`, t)).value;
      let url = `${daftar}/items?expand=fields&$top=500`;
      const semua = [];
      while (url) {
        const h = await graph(url, t);
        for (const { fields } of h.value) {
          const b = { ...fields };
          for (const k of kolom) if (k.name in fields && !(k.displayName in b)) b[k.displayName] = fields[k.name];
          semua.push(b);
        }
        url = h["@odata.nextLink"];
      }
      sessionStorage.removeItem("izin-diminta");
      return semua;
    }
  };
})();
