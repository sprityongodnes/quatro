/* Adaptateur Firebase Realtime Database (REST) + connexion anonyme.
   Il expose la même interface que le jeu attend (window.claude.use('db' | 'user')). */
(function () {
  'use strict';
  var cfg = window.QUATRO_CONFIG || {};
  window.QUATRO_STANDALONE = true;
  var configured = !!(cfg.apiKey && cfg.databaseURL) && !/VOTRE|YOUR|XXXX/i.test(cfg.apiKey + cfg.databaseURL);
  window.QUATRO_CONFIGURED = configured;
  var DBURL = String(cfg.databaseURL || '').replace(/\/+$/, '');
  var AUTH_BASE = cfg.authBase || 'https://identitytoolkit.googleapis.com';
  var TOKEN_BASE = cfg.tokenBase || 'https://securetoken.googleapis.com';
  var AK = 'quatro.auth.v1';
  var auth = null, authP = null;

  try { auth = JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) { auth = null; }
  function saveAuth() { try { localStorage.setItem(AK, JSON.stringify(auth)); } catch (e) {} }
  function fail(code, message) { var e = new Error(message); e.code = code; return e; }

  async function signIn() {
    if (!auth) {
      var r = await fetch(AUTH_BASE + '/v1/accounts:signUp?key=' + encodeURIComponent(cfg.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
      if (!r.ok) { var t = ''; try { t = (await r.json()).error.message; } catch (e) {} throw fail('auth', 'Connexion anonyme refusée (' + (t || r.status) + ')'); }
      var j = await r.json();
      auth = { uid: j.localId, idToken: j.idToken, refresh: j.refreshToken, exp: Date.now() + (+j.expiresIn) * 1000 - 60000 };
      saveAuth(); return;
    }
    if (Date.now() >= auth.exp) {
      var r2 = await fetch(TOKEN_BASE + '/v1/token?key=' + encodeURIComponent(cfg.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(auth.refresh) });
      if (!r2.ok) { auth = null; saveAuth(); return signIn(); }
      var j2 = await r2.json();
      auth = { uid: j2.user_id, idToken: j2.id_token, refresh: j2.refresh_token, exp: Date.now() + (+j2.expires_in) * 1000 - 60000 };
      saveAuth();
    }
  }
  function ready() {
    if (auth && Date.now() < auth.exp) return Promise.resolve();
    if (!authP) authP = signIn().then(function () { authP = null; }, function (e) { authP = null; throw e; });
    return authP;
  }

  async function rq(method, path, body) {
    await ready();
    var url = DBURL + '/' + path + '.json?auth=' + encodeURIComponent(auth.idToken);
    var init = { method: method, cache: 'no-store', headers: {} };
    if (body !== undefined) { init.body = JSON.stringify(body); init.headers['Content-Type'] = 'application/json'; }
    var r;
    try { r = await fetch(url, init); } catch (e) { throw fail('unavailable', 'Réseau indisponible'); }
    if (r.status === 401 || r.status === 403) { var m = ''; try { m = (await r.json()).error; } catch (e) {} throw fail('permission', 'Accès refusé par la base (' + (m || r.status) + '). Les règles sont-elles publiées ?'); }
    if (!r.ok) throw fail('unavailable', 'Erreur base de données ' + r.status);
    return r;
  }
  async function getVal(path) { var r = await rq('GET', path); return await r.json(); }

  function snapOf(id, data) {
    var ex = data !== null && data !== undefined;
    return { id: id, exists: ex, data: function () { return ex ? data : undefined; }, metadata: { fromCache: false, hasPendingWrites: false } };
  }
  function poll(read, next, err, every, sig) {
    var stop = false, last = null, timer = null, deadErr = false;
    async function tick() {
      if (stop) return;
      try {
        var v = await read(); var j = JSON.stringify(sig ? sig(v) : v);
        if (j !== last) { last = j; next(v); }
      } catch (e) {
        if (e && (e.code === 'permission' || e.code === 'auth') && !deadErr) { deadErr = true; stop = true; if (err) err({ code: 'revoked', message: e.message }); return; }
      }
      if (!stop) timer = setTimeout(tick, document.hidden ? every * 4 : every);
    }
    tick();
    return function () { stop = true; clearTimeout(timer); };
  }
  function toRows(obj) {
    if (!obj || typeof obj !== 'object') return [];
    return Object.keys(obj).filter(function (k) { return obj[k] && typeof obj[k] === 'object'; }).sort().map(function (k) { return { id: k, data: obj[k] }; });
  }
  function mkQuery(path, filters, ord, lim) {
    async function run() {
      var rows = toRows(await getVal(path));
      filters.forEach(function (f) {
        rows = rows.filter(function (r) { var x = r.data[f[0]], v = f[2]; var op = f[1]; return op === '==' ? x === v : op === '!=' ? x !== v : op === '>' ? x > v : op === '<' ? x < v : op === '>=' ? x >= v : op === '<=' ? x <= v : true; });
      });
      if (ord) rows.sort(function (a, b) { var x = a.data[ord[0]], y = b.data[ord[0]]; return (x < y ? -1 : x > y ? 1 : 0) * (ord[1] === 'desc' ? -1 : 1); });
      if (lim) rows = rows.slice(0, lim);
      var docs = rows.map(function (r) { return snapOf(r.id, r.data); });
      return { docs: docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false }, docChanges: function () { return []; } };
    }
    return {
      where: function (f, op, v) { return mkQuery(path, filters.concat([[f, op, v]]), ord, lim); },
      orderBy: function (f, d) { return mkQuery(path, filters, [f, d || 'asc'], lim); },
      limit: function (n) { return mkQuery(path, filters, ord, n); },
      get: run,
      onSnapshot: function (next, err) {
        return poll(run, next, err, 1500, function (s) { return s.docs.map(function (d) { return [d.id, d.data()]; }); });
      }
    };
  }
  function mkDoc(path) {
    var id = path.split('/').pop();
    return {
      id: id, path: path,
      get: async function () { return snapOf(id, await getVal(path)); },
      set: async function (d) { await rq('PUT', path, d); },
      update: async function (d) { await rq('PATCH', path, d); },
      delete: async function () { await rq('DELETE', path); },
      /* Bail coopératif : chacun écrit une réservation horodatée par le serveur, le plus ancien gagne. */
      acquire: async function (o) {
        var holder = o.holder, ttl = Math.min(600000, Math.max(1000, o.ttlMs || 30000));
        var key = path.replace(/\//g, '_'), base = 'leases/' + key;
        await rq('PUT', base + '/' + holder, { ts: { '.sv': 'timestamp' }, ttl: ttl });
        var all = await getVal(base) || {};
        var mine = all[holder];
        if (!mine || typeof mine.ts !== 'number') return { acquired: false };
        var live = Object.keys(all).filter(function (h) { return all[h] && typeof all[h].ts === 'number' && all[h].ts + (all[h].ttl || 0) > mine.ts; }).sort(function (a, b) { return (all[a].ts - all[b].ts) || (a < b ? -1 : 1); });
        if (live[0] === holder) return { acquired: true, holder: holder };
        try { await rq('DELETE', base + '/' + holder); } catch (e) {}
        return { acquired: false };
      },
      onSnapshot: function (next, err) { return poll(function () { return getVal(path); }, function (v) { next(snapOf(id, v)); }, err, 900); },
      collection: function (p) { return mkColl(path + '/' + p); }
    };
  }
  function rid() { var s = '', a = 'abcdefghijklmnopqrstuvwxyz0123456789'; for (var i = 0; i < 12; i++) s += a[(Math.random() * a.length) | 0]; return s; }
  function mkColl(path) {
    var q = mkQuery(path, [], null, null);
    q.path = path;
    q.doc = function (i) { return mkDoc(path + '/' + (i || rid())); };
    q.add = async function (d) { var r = mkDoc(path + '/' + rid()); await r.set(d); return r; };
    return q;
  }
  var db = { doc: mkDoc, collection: mkColl };
  var user = {
    id: async function () { await ready(); return auth.uid; },
    me: async function () { await ready(); return { id: auth.uid, name: '', avatarUrl: '', color: '#888', email: null, isOwner: false, canEdit: false }; },
    can: async function () { return true; },
    isOwner: async function () { return false; },
    canEdit: async function () { return false; },
    profiles: async function () { return {}; }
  };
  window.claude = { use: async function (n) { if (!configured) return null; return n === 'db' ? db : n === 'user' ? user : null; } };
})();
