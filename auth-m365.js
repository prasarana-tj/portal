// Login Microsoft 365 (MSAL) dan pembacaan SharePoint lewat Microsoft Graph.
(() => {
  const c = window.PORTAL_CONFIG;
  const GRAPH = "https://graph.microsoft.com/v1.0";
  const DATA = ["https://graph.microsoft.com/Sites.Selected"];
  // Izin SharePoint ikut diminta saat login, supaya admin TI cukup menyetujui satu kali.
  const LOGIN = ["openid", "profile", ...DATA];
  let app, akun = null;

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
        cache: { cacheLocation: "sessionStorage" }
      });
      await app.initialize();
      const hasil = await app.handleRedirectPromise();
      akun = (hasil && hasil.account) || app.getAllAccounts()[0] || null;
      if (akun && akun.tenantId !== c.tenantId) akun = null;
      return akun && { nama: akun.name || akun.username, email: akun.username };
    },

    masuk: () => app.loginRedirect({ scopes: LOGIN, domainHint: c.domain, prompt: "select_account" }),
    keluar: () => { sessionStorage.removeItem("izin-diminta"); return app.logoutRedirect({ account: akun }); },

    async baris() {
      const t = await token(), s = c.sharepoint;
      const situs = await graph(`${GRAPH}/sites/${s.host}:${s.situs}`, t);
      const daftar = await graph(`${GRAPH}/sites/${situs.id}/lists/${encodeURIComponent(s.daftar)}`, t);
      let url = `${GRAPH}/sites/${situs.id}/lists/${daftar.id}/items?expand=fields&$top=200`;
      const semua = [];
      while (url) {
        const h = await graph(url, t);
        semua.push(...h.value.map(x => x.fields));
        url = h["@odata.nextLink"];
      }
      sessionStorage.removeItem("izin-diminta");
      return semua;
    }
  };
})();
