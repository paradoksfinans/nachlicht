// Google-Anmeldung und Online-Spielstand über die REST-Schnittstellen von Firebase.
// Die Anmeldung wechselt mit der ganzen Seite zu Google und zurück, weil Popups in Home-Bildschirm-Apps auf dem iPhone nicht zuverlässig sind.
import { CLOUD as C } from './cloud-config.js';

const SAVE = 'nachlicht1', ENDS = 'nachlicht-enden', AUTH = 'nachlicht-konto', FLOW = 'nachlicht-anmeldung', SYNC = 'nachlicht-abgleich';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const del = k => { try { localStorage.removeItem(k); } catch { } };
const ID = 'https://identitytoolkit.googleapis.com/v1/accounts:', here = () => new URL('./', location.href.split(/[?#]/)[0]).href;
const rnd = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

async function call(url, o = {}) {
  const r = await fetch(url, { ...o, signal: AbortSignal.timeout(12000) }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error?.message || 'HTTP ' + r.status), { status: r.status, code: j.error?.status || '' }); return j;
}
const post = (url, b) => call(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });

let auth = get(AUTH), busy = null, timer = 0, lastUp = 0;
export const cloud = {
  ready: !!(C.apiKey && C.projectId && C.clientId), state: 'aus', onState() { }, conflict: false,
  get user() { return auth && { uid: auth.uid, email: auth.email }; },
  set(s) { this.state = s; this.onState(s); },

  async signIn() {
    const nonce = rnd(), state = rnd(); if (!set(FLOW, { nonce, state, t: Date.now() })) throw new Error('Speicher gesperrt');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: C.clientId, redirect_uri: here(), response_type: 'id_token', scope: 'openid email', nonce: await sha(nonce), state, prompt: 'select_account' }));
  },
  // Rückkehr von Google auswerten. Liefert 'ok', 'abbruch', 'fehler' oder null
  async finish() {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('id_token') && !h.has('error')) return null;
    history.replaceState(null, '', here()); const f = get(FLOW); del(FLOW);
    if (!this.ready || !f || f.state !== h.get('state') || Date.now() - f.t > 9e5) return 'fehler';
    if (h.has('error')) return h.get('error') === 'access_denied' ? 'abbruch' : 'fehler';
    try {
      const j = await post(ID + 'signInWithIdp?key=' + C.apiKey, { postBody: new URLSearchParams({ id_token: h.get('id_token'), providerId: 'google.com', nonce: f.nonce }).toString(), requestUri: 'http://localhost', returnSecureToken: true });
      auth = { uid: j.localId, email: j.email || '', id: j.idToken, ref: j.refreshToken, exp: Date.now() + j.expiresIn * 1000 }; set(AUTH, auth);
      if (get(SYNC)?.uid !== auth.uid) { const o = get(SYNC); set(SYNC, { uid: auth.uid, rev: null, at: 0, foreign: !!o }); } return 'ok';
    } catch (e) { console.warn('Anmeldung:', e.message); return 'fehler'; }
  },
  async token() {
    if (auth.exp - Date.now() > 12e4) return auth.id;
    try { const j = await call('https://securetoken.googleapis.com/v1/token?key=' + C.apiKey, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: auth.ref }) });
      auth = { ...auth, id: j.id_token, ref: j.refresh_token, exp: Date.now() + j.expires_in * 1000 }; set(AUTH, auth); return auth.id;
    } catch (e) { if (e.status === 400 && /TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN/.test(e.message)) { auth = null; del(AUTH); this.set('abgelaufen'); } throw e; }
  },
  url: () => `https://firestore.googleapis.com/v1/projects/${C.projectId}/databases/(default)/documents/saves/${auth.uid}`,
  async head() { return { authorization: 'Bearer ' + await this.token(), 'content-type': 'application/json' }; },
  local: () => ({ save: get(SAVE), ends: get(ENDS) || [], at: get(SAVE + '-zeit') || 0 }),

  // Beim Titelbild: Stand auf dem Gerät und online vergleichen. ask(lokal, online) fragt bei zwei verschiedenen Ständen nach
  async sync(ask, idle = () => true) {
    if (!this.ready || !auth) return; this.set('gleicht ab'); this.conflict = false;
    try {
      let on = null, rev = null; try { const d = await call(this.url(), { headers: await this.head(), cache: 'no-store' }); on = JSON.parse(d.fields.data.stringValue); on.at = +d.fields.at.integerValue; rev = d.updateTime; } catch (e) { if (e.status !== 404) throw e; }
      const s = get(SYNC) || {}, me = this.local(), changed = me.at > (s.at || 0), moved = rev !== (s.rev || null), use = o => { o.save ? set(SAVE, o.save) : del(SAVE); set(SAVE + '-zeit', o.at); };
      if (on) { const e = [...new Set([...me.ends, ...on.ends])]; if (e.length) set(ENDS, e); }
      // Wer schon spielt, bekommt nichts untergeschoben und überschreibt auch nichts: später am Titelbild entscheiden
      const later = () => { this.conflict = true; this.set('konflikt'); };
      if (on && moved && !idle()) return later();
      let up = !on; if (on && moved) { if (!me.save && !(changed && s.rev)) use(on); else if (!changed && !s.foreign) use(on); else if (JSON.stringify(me.save) === JSON.stringify(on.save)) use(on); else { const a = await ask(me, on); if (!idle()) return later(); if (a === 'online') use(on); else { up = true; if (me.at <= on.at) set(SAVE + '-zeit', Date.now()); } } } else if (on && changed) up = true;
      if (!on && s.foreign && me.save && await ask(me, null) === 'online') { del(SAVE); set(SAVE + '-zeit', 0); }
      set(SYNC, { uid: auth.uid, rev, at: up ? 0 : this.local().at }); if (up) await this.push(); else this.set('gesichert');
    } catch (e) { console.warn('Abgleich:', e.message); if (auth) this.set('offline'); }
  },
  // Nach jedem Speichern im Spiel, höchstens einmal pro Minute hochladen
  changed(now) { set(SAVE + '-zeit', Date.now()); if (!this.ready || !auth || this.conflict) return; clearTimeout(timer); const w = now ? 0 : Math.max(0, 6e4 - (Date.now() - lastUp)); if (now) this.push(true); else timer = setTimeout(() => this.push(), w); },
  async push(leaving) {
    if (busy) { await busy; } if (!auth || this.conflict) return false; const me = this.local(), s = get(SYNC) || { uid: auth.uid }; if (s.uid !== auth.uid || (s.at && me.at <= s.at)) return true;
    return busy = (async () => {
      try { lastUp = Date.now(); const body = JSON.stringify({ fields: { data: { stringValue: JSON.stringify({ save: me.save, ends: me.ends }) }, at: { integerValue: String(me.at || Date.now()) } } });
        const d = await call(this.url() + '?' + (s.rev ? 'currentDocument.updateTime=' + encodeURIComponent(s.rev) : 'currentDocument.exists=false'), { method: 'PATCH', headers: await this.head(), body, keepalive: !!leaving && body.length < 6e4 });
        set(SYNC, { uid: auth.uid, rev: d.updateTime, at: me.at || 1 }); this.set('gesichert'); return true;
      } catch (e) { console.warn('Hochladen:', e.message); if (/FAILED_PRECONDITION|ALREADY_EXISTS/.test(e.code) || (e.status === 404 && s.rev)) { this.conflict = true; if (e.status === 404) set(SYNC, { uid: auth.uid, rev: null, at: 0 }); this.set('konflikt'); } else if (auth) this.set('offline'); return false; }
      finally { busy = null; }
    })();
  },
  // Abmelden: erst sichern, dann den Stand vom Gerät nehmen. Klappt das Sichern nicht, bleibt alles, wie es ist
  async signOut(force) { clearTimeout(timer); if (!force && !await this.push()) return false; auth = null; del(AUTH); del(SYNC); del(SAVE); del(SAVE + '-zeit'); del(ENDS); this.conflict = false; this.set('aus'); return true; },
  async erase() { clearTimeout(timer); if (busy) await busy; await call(this.url(), { method: 'DELETE', headers: await this.head() }); let full = true; try { await post(ID + 'delete?key=' + C.apiKey, { idToken: await this.token() }); } catch { full = false; } auth = null; del(AUTH); del(SYNC); this.set('aus'); return full; },
};
