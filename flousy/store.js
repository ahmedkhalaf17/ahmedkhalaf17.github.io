/* Ahmed Khalaf — Finance · storage.
   Primary: the artifact's private database (data/users/<id>/…), synced across phone and computer.
   Fallback: this browser only (localStorage), used when the database is not available.
   Layout:
     data/users/<id>/settings                 one document
     data/users/<id>/lists/<kind>/<itemId>    one document per account, debt, goal, asset, bill, plan, reminder
     data/users/<id>/lists/txm/<YYYY-MM>      one document per month: { items: { <txId>: tx | null } } */
(function (G) {
  'use strict';
  const KINDS = ['accounts', 'debts', 'goals', 'assets', 'bills', 'plans', 'reminders'];
  const LS = 'akf-finance-v1';

  const Store = {
    mode: 'loading', // 'cloud' | 'local' | 'loading'
    S: { settings: {}, accounts: [], tx: [], debts: [], goals: [], assets: [], bills: [], plans: [], reminders: [] },
    ready: false, confirmed: false, listeners: [], db: null, base: '', months: {}, error: '',

    on(fn) { this.listeners.push(fn); },
    emit(why) { for (const f of this.listeners) try { f(why); } catch (e) { console.error(e); } },

    async init() {
      let db = null, uid = null;
      try {
        if (G.claude && G.claude.use) {
          const [d, u] = await Promise.all([G.claude.use('db'), G.claude.use('user')]);
          db = d; uid = u && (await u.id());
        }
      } catch (e) { db = null; }
      if (db && uid) return this.initCloud(db, uid);
      return this.initLocal();
    },

    /* ---------------- local (this browser only) ---------------- */
    initLocal() {
      this.mode = 'local';
      try { const raw = localStorage.getItem(LS); if (raw) Object.assign(this.S, JSON.parse(raw)); } catch (e) { /* storage blocked */ }
      this.ready = true; this.confirmed = true; this.emit('load');
    },
    persistLocal() { try { localStorage.setItem(LS, JSON.stringify(this.S)); } catch (e) { this.error = 'المتصفح مش سامح بالحفظ'; } },

    /* ---------------- cloud (synced) ---------------- */
    initCloud(db, uid) {
      this.mode = 'cloud'; this.db = db; this.base = 'data/users/' + uid;
      const got = new Set(); const need = KINDS.length + 2;
      const timer = setTimeout(() => { if (!this.confirmed) { this.error = 'البيانات لسه بتتحمل… لو النت ضعيف ممكن تكون مش آخر نسخة'; this.emit('slow'); } }, 10000);
      const mark = (k, snap) => {
        if (!snap.metadata.fromCache) got.add(k);
        if (!this.ready) { this.ready = true; }
        if (got.size >= need && !this.confirmed) { this.confirmed = true; clearTimeout(timer); this.error = ''; }
        this.emit(k);
      };
      const fail = (k) => (e) => { clearTimeout(timer); this.error = 'مشكلة في الاتصال بقاعدة البيانات (' + (e && e.code) + ')'; got.add(k); this.emit('error'); };

      db.doc(this.base + '/settings').onSnapshot((snap) => { this.S.settings = snap.exists ? JSON.parse(JSON.stringify(snap.data())) : {}; mark('settings', snap); }, fail('settings'));
      for (const k of KINDS) {
        db.doc(this.base + '/lists').collection(k).onSnapshot((snap) => {
          this.S[k] = snap.docs.map((d) => ({ ...JSON.parse(JSON.stringify(d.data())), id: d.id }));
          mark(k, snap);
        }, fail(k));
      }
      db.doc(this.base + '/lists').collection('txm').onSnapshot((snap) => {
        const all = []; this.months = {};
        for (const d of snap.docs) {
          this.months[d.id] = true; const items = (d.data() || {}).items || {};
          for (const [id, t] of Object.entries(items)) if (t) all.push({ ...JSON.parse(JSON.stringify(t)), id });
        }
        all.sort((a, b) => (a.date + (a.time || '')) < (b.date + (b.time || '')) ? 1 : -1);
        this.S.tx = all; mark('tx', snap);
      }, fail('tx'));
    },

    /* serialize writes per document: one at a time */
    _q: {},
    _write(path, fn) {
      const prev = this._q[path] || Promise.resolve();
      const next = prev.catch(() => {}).then(fn);
      this._q[path] = next; return next;
    },
    async _retry(fn) {
      try { return await fn(); } catch (e) {
        if (e && e.code === 'unavailable') { await new Promise((r) => setTimeout(r, 600 + Math.random() * 900)); return fn(); }
        throw e;
      }
    },
    _err(e) {
      const c = e && e.code;
      const msg = c === 'quota_exceeded' ? 'المساحة خلصت — امسح مرفقات أو بيانات قديمة' : c === 'invalid_argument' ? 'البيانات مترفضتش تتحفظ (صيغة غير صحيحة)' : 'متحفظش — جرب تاني';
      this.error = msg; this.emit('error'); throw new Error(msg);
    },

    /* ---------------- public API ---------------- */
    async saveSettings(patch) {
      const next = { ...this.S.settings, ...patch };
      if (this.mode !== 'cloud') { this.S.settings = next; this.persistLocal(); this.emit('settings'); return; }
      const path = this.base + '/settings';
      this.S.settings = next; this.emit('settings');
      return this._write(path, () => this._retry(() => this.db.doc(path).set(JSON.parse(JSON.stringify(next))))).catch((e) => this._err(e));
    },

    async put(kind, obj) {
      if (!obj.id) obj.id = G.FIN.uid(kind[0]);
      obj.updated = Date.now();
      const clean = JSON.parse(JSON.stringify(obj));
      const list = this.S[kind]; const i = list.findIndex((x) => x.id === obj.id);
      if (i >= 0) list[i] = clean; else list.push(clean);
      if (this.mode !== 'cloud') { this.persistLocal(); this.emit(kind); return clean; }
      this.emit(kind);
      const ref = this.db.doc(this.base + '/lists').collection(kind).doc(obj.id);
      const { id, ...body } = clean;
      await this._write(ref.path, () => this._retry(() => ref.set(body))).catch((e) => this._err(e));
      return clean;
    },

    async remove(kind, id) {
      this.S[kind] = this.S[kind].filter((x) => x.id !== id);
      if (this.mode !== 'cloud') { this.persistLocal(); this.emit(kind); return; }
      this.emit(kind);
      const ref = this.db.doc(this.base + '/lists').collection(kind).doc(id);
      await this._write(ref.path, () => this._retry(() => ref.delete())).catch((e) => this._err(e));
    },

    /* transactions live in month documents */
    async putTx(tx) {
      if (!tx.id) tx.id = G.FIN.uid('t');
      tx.updated = Date.now(); if (!tx.created) tx.created = Date.now();
      const clean = JSON.parse(JSON.stringify(tx));
      const old = this.S.tx.find((x) => x.id === tx.id);
      this.S.tx = this.S.tx.filter((x) => x.id !== tx.id).concat([clean]);
      this.S.tx.sort((a, b) => (a.date + (a.time || '')) < (b.date + (b.time || '')) ? 1 : -1);
      if (this.mode !== 'cloud') { this.persistLocal(); this.emit('tx'); return clean; }
      this.emit('tx');
      const m = clean.date.slice(0, 7);
      if (old && old.date.slice(0, 7) !== m) await this._txWrite(old.date.slice(0, 7), old.id, null);
      const { id, ...body } = clean;
      await this._txWrite(m, id, body);
      return clean;
    },
    async removeTx(id) {
      const old = this.S.tx.find((x) => x.id === id); if (!old) return;
      this.S.tx = this.S.tx.filter((x) => x.id !== id);
      if (this.mode !== 'cloud') { this.persistLocal(); this.emit('tx'); return; }
      this.emit('tx');
      await this._txWrite(old.date.slice(0, 7), id, null);
    },
    _txWrite(month, id, body) {
      const ref = this.db.doc(this.base + '/lists').collection('txm').doc(month);
      return this._write(ref.path, async () => {
        const patch = { items: { [id]: body } };
        if (this.months[month]) {
          try { return await this._retry(() => ref.update(patch)); } catch (e) { if (!(e && e.code === 'invalid_argument')) throw e; }
        }
        const snap = await ref.get();
        if (snap.exists) return this._retry(() => ref.update(patch));
        if (body === null) return;
        this.months[month] = true;
        return this._retry(() => ref.set(patch));
      }).catch((e) => this._err(e));
    },

    /** Many transactions at once: one write per month document. */
    async putTxBatch(list) {
      const clean = list.map((t) => { const x = JSON.parse(JSON.stringify({ ...t, id: t.id || G.FIN.uid('t'), created: t.created || Date.now(), updated: Date.now() })); return x; });
      const ids = new Set(clean.map((t) => t.id));
      this.S.tx = this.S.tx.filter((x) => !ids.has(x.id)).concat(clean);
      this.S.tx.sort((a, b) => (a.date + (a.time || '')) < (b.date + (b.time || '')) ? 1 : -1);
      if (this.mode !== 'cloud') { this.persistLocal(); this.emit('tx'); return clean; }
      this.emit('tx');
      const byM = {}; for (const t of clean) { const { id, ...body } = t; (byM[t.date.slice(0, 7)] = byM[t.date.slice(0, 7)] || {})[id] = body; }
      for (const [m, items] of Object.entries(byM)) await this._txWriteMany(m, items);
      return clean;
    },
    async removeTxBatch(ids) {
      const set = new Set(ids); const gone = this.S.tx.filter((t) => set.has(t.id));
      this.S.tx = this.S.tx.filter((t) => !set.has(t.id));
      if (this.mode !== 'cloud') { this.persistLocal(); this.emit('tx'); return; }
      this.emit('tx');
      const byM = {}; for (const t of gone) (byM[t.date.slice(0, 7)] = byM[t.date.slice(0, 7)] || {})[t.id] = null;
      for (const [m, items] of Object.entries(byM)) await this._txWriteMany(m, items);
    },
    _txWriteMany(month, items) {
      const ref = this.db.doc(this.base + '/lists').collection('txm').doc(month);
      return this._write(ref.path, async () => {
        const patch = { items };
        const snap = this.months[month] ? { exists: true } : await ref.get();
        if (snap.exists) { try { return await this._retry(() => ref.update(patch)); } catch (e) { if (!(e && e.code === 'invalid_argument')) throw e; } }
        const only = {}; for (const [k, v] of Object.entries(items)) if (v) only[k] = v;
        if (!Object.keys(only).length) return;
        this.months[month] = true; return this._retry(() => ref.set({ items: only }));
      }).catch((e) => this._err(e));
    },

    /** Replace everything (restore from backup). */
    async replaceAll(data, onProgress) {
      const S = this.S; const total = KINDS.reduce((s, k) => s + S[k].length + ((data[k] || []).length), 0) + S.tx.length + 1; let done = 0;
      const tick = () => onProgress && onProgress(++done, total);
      for (const k of KINDS) { for (const x of S[k].slice()) { await this.remove(k, x.id); tick(); } }
      await this.removeTxBatch(S.tx.map((t) => t.id)); done += S.tx.length;
      await this.saveSettings(data.settings || {});
      for (const k of KINDS) for (const x of data[k] || []) { await this.put(k, x); tick(); }
      await this.putTxBatch(data.tx || []); onProgress && onProgress(total, total);
    },

    exportAll() {
      const S = this.S;
      return { app: 'ahmed-khalaf-finance', version: 1, exported: new Date().toISOString(), settings: S.settings, accounts: S.accounts, tx: S.tx, debts: S.debts, goals: S.goals, assets: S.assets, bills: S.bills, plans: S.plans, reminders: S.reminders };
    }
  };
  G.Store = Store;
})(window);
