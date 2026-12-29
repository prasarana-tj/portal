// Login Microsoft 365 (MSAL) dan pembacaan SharePoint lewat Microsoft Graph.
(() => {
  const c = window.PORTAL_CONFIG;
  const GRAPH = "https://graph.microsoft.com/v1.0";
  const DATA = ["https://graph.microsoft.com/Sites.Selected"];
  // Izin SharePoint ikut diminta saat login, supaya admin TI cukup menyetujui satu kali.
  const LOGIN = ["openid", "profile", ...DATA];
  let app, akun = null, sesi = "", idSitus = null;
  // Sesi kode email disimpan di cookie sesi: berlaku di semua tab sampai browser ditutup, paling lama 12 jam.
  const KUE = "portal-sesi", kue = (v, umur) => { document.cookie = `${KUE}=${v}; path=${location.pathname.replace(/[^/]*$/, "")}; secure; samesite=strict${umur === 0 ? "; max-age=0" : ""}`; };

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
    adaData: () => Boolean(c.sharepoint),

    async mulai() {
      app = new msal.PublicClientApplication({
        auth: {
          clientId: c.clientId,
          authority: "https://login.microsoftonline.com/" + c.tenantId,
          redirectUri: location.origin + location.pathname.replace(/index\.html$/, "")
        },
        // Login berlaku di semua tab sampai browser ditutup. MSAL mengenkripsi isinya dengan kunci di cookie sesi.
        cache: { cacheLocation: "localStorage" }
      });
      await app.initialize();
      // Keluar di satu tab juga menutup tab lain, supaya data tidak tertinggal di layar.
      app.addEventCallback(k => { if (k.eventType === "msal:logoutSuccess") localStorage.setItem("portal-keluar", String(Date.now())); });
      addEventListener("storage", e => { if (e.key === "portal-keluar" && e.newValue) location.reload(); });
      const hasil = await app.handleRedirectPromise();
      akun = (hasil && hasil.account) || app.getAllAccounts()[0] || null;
      if (akun && akun.tenantId !== c.tenantId) akun = null;
      if (akun) return { jenis: "365", nama: akun.name || akun.username, email: akun.username };
      sesi = (document.cookie.match(/(?:^|; )portal-sesi=([0-9a-f]{64})(?:;|$)/) || [])[1] || "";
      return sesi ? { jenis: "kode", nama: "", email: "" } : null;
    },
    simpanSesi: r => kue(r.sesi),
    lupakanSesi: () => { sesi = ""; kue("", 0); },
    // Tanda pengenal untuk script Google: bukti login 365, atau sesi kode email.
    async kredensial(baru) {
      if (akun) return { bukti: await this.bukti(baru) };
      if (!sesi || baru) throw new Error("LOGIN");
      return { sesi };
    },

    masuk: () => app.loginRedirect({ scopes: LOGIN, prompt: "select_account" }),
    async keluar() {
      sessionStorage.removeItem("izin-diminta"); sessionStorage.removeItem("portal-izin");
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
