/* Ahmed Khalaf — Finance · app: boot, navigation, actions, forms, quick add (text + voice), exports */
{
  const F = window.FIN, U = window.UI, V = window.VIEWS, Store = window.Store, P = window.PARSE;
  const { $, $$, esc, icon, money, toast, sheet, sheetHead, ask, editor } = U;
  const S = () => Store.S;
  const caps = { dictation: null, sample: null, downloads: null, assets: null };

  /* ---------------- navigation ---------------- */
  const NAV = [
    ['home', 'الرئيسية', 'home'], ['tx', 'العمليات', 'list'], ['accounts', 'الحسابات', 'wallet'], ['debts', 'الديون', 'debt'], ['goals', 'الادخار', 'target'], ['assets', 'الأصول', 'gem'],
    ['-', 'التخطيط'], ['bills', 'الالتزامات', 'repeat'], ['budget', 'الميزانية', 'pie'], ['plans', 'مصاريف جاية', 'flag'], ['reminders', 'التذكيرات', 'bell'], ['calendar', 'التقويم', 'cal'],
    ['-', 'التحليل'], ['reports', 'التقارير', 'chart'], ['insights', 'تحليلات ذكية', 'spark'], ['settings', 'الإعدادات', 'gear']
  ];
  const ROUTES = new Set(NAV.filter((n) => n[0] !== '-').map((n) => n[0]).concat(['more']));
  let route = 'home';
  function drawNav() {
    $('#side').innerHTML = '<button class="btn pri add" data-act="quick">' + icon('plus') + 'سجّل بسرعة</button>' + NAV.map((n) => n[0] === '-' ? '<div class="grp">' + n[1] + '</div>' : '<a href="#' + n[0] + '" class="' + (route === n[0] ? 'on' : '') + '">' + icon(n[2]) + n[1] + '</a>').join('');
    const tab = [['home', 'الرئيسية', 'home'], ['tx', 'العمليات', 'list'], ['+'], ['debts', 'الديون', 'debt'], ['more', 'المزيد', 'more']];
    const moreOn = !['home', 'tx', 'debts'].includes(route);
    $('#tab').innerHTML = tab.map((t) => t[0] === '+' ? '<a href="#" class="fab" data-act="quick" aria-label="سجّل بسرعة"><span>' + icon('plus') + '</span><b>سجّل</b></a>' : '<a href="#' + t[0] + '" class="' + (route === t[0] || (t[0] === 'more' && moreOn) ? 'on' : '') + '">' + icon(t[2]) + t[1] + '</a>').join('');
  }
  function moreView() {
    return '<div class="head"><div><h1>كل الأقسام</h1></div></div><div class="grid g4">' + NAV.filter((n) => n[0] !== '-' && !['home', 'tx', 'debts'].includes(n[0])).map((n) => '<a class="card tile" href="#' + n[0] + '" style="text-decoration:none;color:inherit;display:flex;flex-direction:column;gap:10px"><span class="ico" style="color:var(--or2)">' + icon(n[2]) + '</span><b>' + n[1] + '</b></a>').join('') + '</div>';
  }

  let renderQueued = false;
  function render() {
    if (renderQueued) return; renderQueued = true;
    requestAnimationFrame(() => { renderQueued = false; renderNow(); });
  }
  function renderNow() {
    if (!Store.ready) return;
    const active = document.activeElement; const keepId = active && active.id && $('#view').contains(active) ? active.id : null; const caret = keepId && active.selectionStart;
    drawNav(); syncBadge();
    const v = $('#view');
    const html = route === 'more' ? moreView() : (V[route] || V.home)();
    v.innerHTML = html;
    if (route === 'home') { V.homeCharts(); mountQuick($('#qaForm'), $('#qaText'), $('#qaMic'), $('#qaHint')); }
    if (route === 'reports') V.reportCharts();
    if (route === 'tx') mountTxFilters();
    if (route === 'reports') mountRepDates();
    if (route === 'settings') mountSettings();
    if (keepId) { const el = document.getElementById(keepId); if (el) { el.focus(); try { if (caret != null) el.setSelectionRange(caret, caret); } catch (e) { } } }
  }
  function go(r) { route = ROUTES.has(r) ? r : 'home'; renderNow(); scrollTo({ top: 0 }); }
  addEventListener('hashchange', () => { const r = location.hash.slice(1); if (r && ROUTES.has(r)) go(r); });

  function syncBadge() {
    const s = S(); const C = F.compute(s); const n = F.reminders(s, C, 3).filter((r) => r.kind !== 'review').length;
    $('#bell').innerHTML = icon('bell') + (n ? '<span class="badge">' + n + '</span>' : '');
    const sy = $('#sync'); sy.className = Store.error ? 'err' : Store.mode === 'local' ? 'local' : '';
    sy.querySelector('span').textContent = Store.error ? Store.error : Store.mode === 'cloud' ? (Store.confirmed ? 'متزامن' : 'بيحمّل…') : 'على الجهاز ده بس';
  }

  /* ---------------- theme ---------------- */
  function applyTheme() {
    const t = S().settings.theme || 'dark'; const root = document.documentElement;
    if (t === 'system') root.removeAttribute('data-app-theme'); else root.setAttribute('data-app-theme', t);
    const dark = t === 'dark' || (t === 'system' && !matchMedia('(prefers-color-scheme: light)').matches);
    $('#themeBtn').innerHTML = '<svg class="i" viewBox="0 0 24 24">' + (dark ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' : '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>') + '</svg>';
    document.querySelector('meta[name=theme-color]').content = dark ? '#0b0908' : '#f6f1eb';
  }

  /* ---------------- options helpers ---------------- */
  const accOpts = () => S().accounts.map((a) => [a.id, a.name + ' — ' + U.plain(F.compute(S()).bal[a.id] || 0)]);
  const catOpts = (k) => () => F.cats(S(), k).map((c) => [c.id, c.name]);
  const defAcc = (type) => { const a = S().accounts.find((x) => x.isDefault) || S().accounts.find((x) => x.type === (type || 'cash')) || S().accounts[0]; return a ? a.id : ''; };
  const debtOpts = (kind) => () => S().debts.filter((d) => !kind || d.kind === kind).map((d) => [d.id, d.person + ' — باقي ' + U.plain(F.compute(S()).debts[d.id].remaining)]).concat([['__new', '+ شخص جديد']]);
  const goalOpts = () => S().goals.map((g) => [g.id, g.name]);

  function needAccounts() {
    if (S().accounts.length) return false;
    ask('ضيف حساباتك الأول', 'محتاج حساب واحد على الأقل (كاش مثلاً) عشان تسجل العمليات. أضيفلك الكاش والبنك وفودافون كاش؟', 'أيوه ضيفهم').then((ok) => ok && setupAccounts());
    return true;
  }
  async function setupAccounts() {
    const t = F.today();
    await Store.put('accounts', { name: 'كاش', type: 'cash', opening: 0, isDefault: true, created: t });
    await Store.put('accounts', { name: 'الحساب البنكي', type: 'bank', opening: 0, created: t });
    await Store.put('accounts', { name: 'فودافون كاش', type: 'wallet', opening: 0, created: t });
    toast('اتضافت الحسابات — عدّل أرصدتها الافتتاحية من «الحسابات»');
  }

  /* ---------------- transaction editor ---------------- */
  function txEditor(t0) {
    if (needAccounts()) return;
    const isNew = !t0 || !t0.id;
    const t = Object.assign({ type: 'expense', date: F.today(), time: new Date().toTimeString().slice(0, 5) }, t0 || {});
    if (isNew && !t.from && F.TYPES[t.type].from) t.from = defAcc(t.type === 'transfer' ? 'bank' : 'cash');
    if (isNew && !t.to && F.TYPES[t.type].to && t.type !== 'transfer') t.to = defAcc('cash');
    const typeSeg = (cur) => '<div class="seg" id="txTypeSeg" style="margin-bottom:14px;width:100%">' + [['expense', 'مصروف'], ['income', 'دخل'], ['transfer', 'تحويل'], ['lend', 'سلّفت'], ['collect', 'استلمت سداد'], ['borrow', 'استلفت'], ['repay', 'سددت'], ['goal_in', 'ادخار'], ['goal_out', 'سحب ادخار'], ['adjust', 'تسوية']].map(([k, n]) => '<button type="button" data-t="' + k + '" class="' + (cur === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
    const T = () => F.TYPES[t.type];
    const fields = [
      { k: 'amount', label: 'المبلغ', type: 'money', req: true, ph: '0', show: () => t.type !== 'adjust' },
      { k: 'adjustTo', label: 'الرصيد الفعلي دلوقتي', type: 'money', show: () => t.type === 'adjust', help: 'هحسب الفرق وأسجله كتسوية (مش دخل ولا مصروف)' },
      { k: 'cat', label: 'التصنيف', type: 'select', options: () => (t.type === 'income' ? catOpts('income')() : catOpts('expense')()), show: () => t.type === 'expense' || t.type === 'income' },
      { k: 'from', label: t.type === 'transfer' ? 'من حساب' : 'من حساب', type: 'select', options: accOpts, empty: 'اختار', show: () => !!T().from },
      { k: 'to', label: t.type === 'transfer' ? 'إلى حساب' : 'في حساب', type: 'select', options: accOpts, empty: 'اختار', show: () => !!T().to },
      { k: 'fee', label: 'رسوم التحويل (لو فيه)', type: 'money', show: () => t.type === 'transfer' },
      { k: 'debtId', label: t.type === 'lend' || t.type === 'collect' ? 'الشخص' : 'الدائن', type: 'select', options: () => debtOpts(T().debt)(), empty: 'اختار', show: () => !!T().debt },
      { k: 'person', label: 'اسم الشخص الجديد', show: (v) => !!T().debt && v.debtId === '__new' },
      { k: 'due', label: 'ميعاد السداد المتوقع', type: 'date', show: (v) => (t.type === 'lend' || t.type === 'borrow') && v.debtId === '__new' },
      { k: 'goalId', label: 'الهدف', type: 'select', options: goalOpts, empty: 'اختار', show: () => !!T().goal },
      { k: 'date', label: 'التاريخ', type: 'date', req: true },
      { k: 'time', label: 'الوقت', type: 'time' },
      { k: 'note', label: 'وصف / ملاحظة', full: true, ph: 'مثلاً: غدا مع الشغل' },
      { k: 'recurring', label: 'دخل متكرر (اعمله التزام شهري يتسجل كل شهر)', type: 'check', full: true, show: () => t.type === 'income' && isNew }
    ];
    const attHtml = () => (t.att || []).map((a, i) => '<span class="chip" style="padding:3px"><a href="/_blob/' + encodeURIComponent(a.id) + '" target="_blank" rel="noopener"><img src="/_blob/' + encodeURIComponent(a.id) + '" alt="" style="width:46px;height:46px;object-fit:cover;border-radius:10px;display:block"></a><button type="button" data-rm="' + i + '" class="btn sm ghost" aria-label="شيل">' + icon('x') + '</button></span>').join('');
    const extra = caps.assets ? '<div style="margin-top:12px"><div class="row wrap" id="attList" style="gap:8px">' + attHtml() + '</div><label class="btn sm" style="margin-top:8px;cursor:pointer">' + icon('clip') + 'إرفاق صورة فاتورة<input type="file" id="attFile" accept="image/*" capture="environment" hidden></label></div>' : '';
    editor({
      title: isNew ? 'عملية جديدة' : 'تعديل عملية', sub: isNew ? '' : 'رقم العملية <span class="n tiny">' + esc(t.id) + '</span>', data: t, fields, extra,
      top: typeSeg(t.type),
      mount(fm) {
        $$('#txTypeSeg button').forEach((b) => b.onclick = () => {
          const cur = U.readForm(fm, fields); Object.assign(t, cur); t.type = b.dataset.t;
          if (F.TYPES[t.type].from && !t.from) t.from = defAcc(t.type === 'transfer' ? 'bank' : 'cash');
          if (F.TYPES[t.type].to && !t.to) t.to = t.type === 'transfer' ? (S().accounts.find((a) => a.id !== t.from) || {}).id : defAcc('cash');
          if (t.type === 'expense' && !F.cats(S(), 'expense').some((c) => c.id === t.cat)) t.cat = 'food';
          if (t.type === 'income' && !F.cats(S(), 'income').some((c) => c.id === t.cat)) t.cat = 'salary';
          txEditor(t);
        });
        const f = $('#attFile'); if (f) f.onchange = async () => {
          const file = f.files[0]; if (!file) return; toast('بيرفع الصورة…');
          try { const blob = await shrink(file); const r = await caps.assets.upload(blob); t.att = (t.att || []).concat([{ id: r.id }]); $('#attList').innerHTML = attHtml(); toast('اترفعت'); } catch (e) { toast('الصورة مترفعتش: ' + ((e && e.message) || '')); }
        };
        const al = $('#attList'); if (al) al.onclick = (e) => { const b = e.target.closest('[data-rm]'); if (!b) return; t.att.splice(+b.dataset.rm, 1); al.innerHTML = attHtml(); };
        const amt = fm.querySelector('[name=amount]'); if (amt && isNew) setTimeout(() => amt.focus(), 80);
      },
      async onSave(v) {
        const tx = Object.assign({}, t, v); tx.att = t.att || [];
        if (tx.type === 'adjust') { const cur = F.compute(S()).bal[tx.to] || 0; const target = F.num(v.adjustTo); tx.amount = F.r2(target - cur + (isNew ? 0 : F.num(t0.amount))); if (!tx.amount) return 'الرصيد مطابق — مفيش فرق'; delete tx.adjustTo; }
        else tx.amount = Math.abs(F.num(tx.amount));
        if (!F.TYPES[tx.type].from) delete tx.from; if (!F.TYPES[tx.type].to) delete tx.to;
        if (!F.TYPES[tx.type].debt) delete tx.debtId; if (!F.TYPES[tx.type].goal) delete tx.goalId;
        if (tx.type !== 'expense' && tx.type !== 'income') delete tx.cat;
        if (tx.type !== 'transfer') delete tx.fee;
        if (F.TYPES[tx.type].debt && tx.debtId === '__new') {
          if (!v.person) return 'اكتب اسم الشخص';
          const kind = F.TYPES[tx.type].debt; const d = await Store.put('debts', { kind, person: v.person, due: v.due || '', created: tx.date, opening: 0, notes: '' });
          tx.debtId = d.id;
        }
        delete tx.person; delete tx.due;
        const rec = tx.recurring; delete tx.recurring;
        const err = F.validateTx(tx, S()); if (err.length) return err[0];
        if ((tx.type === 'repay' || tx.type === 'collect')) { const x = F.compute(S()).debts[tx.debtId]; const prev = isNew ? 0 : F.num(t0.amount); if (x && tx.amount > x.remaining + prev + 0.005) return 'المبلغ أكبر من الباقي (' + U.plain(x.remaining + prev) + ')'; }
        if (tx.type === 'goal_out') { const g = F.compute(S()).goals[tx.goalId] || 0; const prev = isNew ? 0 : F.num(t0.amount); if (tx.amount > g + prev + 0.005) return 'رصيد الهدف ' + U.plain(g + prev) + ' بس'; }
        tx.src = tx.src || 'form';
        const instIdx = tx.instIdx; delete tx.instIdx;
        const saved = await Store.putTx(tx);
        if (instIdx != null && tx.debtId) { const d = S().debts.find((x) => x.id === tx.debtId); if (d && d.installments && d.installments[instIdx]) { const inst = d.installments.slice(); inst[instIdx] = Object.assign({}, inst[instIdx], { paid: true }); await Store.put('debts', Object.assign({}, d, { installments: inst })); } }
        if (rec) await Store.put('bills', { kind: 'income', name: tx.note || F.catName(S(), tx.cat), amount: tx.amount, cat: tx.cat, account: tx.to, freq: 'monthly', nextDue: F.addMonths(tx.date, 1), auto: false, active: true });
        toast(isNew ? 'اتسجلت ✓' : 'اتعدلت ✓', isNew ? { label: 'تراجع', fn: () => Store.removeTx(saved.id) } : null);
      },
      onDelete: isNew ? null : async () => { const copy = Object.assign({}, t0); await Store.removeTx(t0.id); toast('اتحذفت — والأرصدة رجعت زي ما كانت', { label: 'تراجع', fn: () => Store.putTx(copy) }); }
    });
  }
  /** Downscale a photo before upload (receipts don't need 12 MP). */
  function shrink(file) {
    return new Promise((res) => {
      if (!/^image\/(jpeg|png|webp)/.test(file.type)) return res(file);
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => { const m = 1600, k = Math.min(1, m / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob((b) => res(b || file), 'image/jpeg', 0.82); };
      img.onerror = () => res(file); img.src = url;
    });
  }

  /* ---------------- quick add (text + voice) ---------------- */
  let draftText = '';
  function mountQuick(form, ta, mic, hint) {
    if (!form) return;
    ta.value = draftText; const grow = () => { ta.style.height = '52px'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; draftText = ta.value; }; grow();
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(min-width:760px)').matches) { e.preventDefault(); form.requestSubmit(); } });
    form.onsubmit = (e) => { e.preventDefault(); const txt = ta.value.trim(); if (!txt) { ta.focus(); return; } analyze(txt, mic.dataset.voice === '1' ? 'voice' : 'text').then((ok) => { if (ok) { ta.value = ''; draftText = ''; grow(); mic.dataset.voice = ''; } }); };
    const D = caps.dictation;
    if (!D) { mic.onclick = () => { ta.focus(); hint.textContent = 'التسجيل الصوتي هنا شغال على Chrome. على الموبايل دوس على المايك اللي في الكيبورد واتكلم — وأنا هفهم الكلام.'; }; return; }
    hint.dataset.def = hint.dataset.def || hint.textContent;
    if (dict.on && dict.ta !== ta) { D.stop().catch(() => { }); }
    Object.assign(dict, { ta, mic, hint, form, grow });
    if (!dict.wired) {
      dict.wired = true;
      D.onPartial(({ text }) => { if (dict.on && dict.ta && dict.ta.isConnected) { dict.ta.value = (dict.base ? dict.base + ' ' : '') + text; dict.grow(); } });
      D.onFinal(({ text }) => { if (!dict.ta || !dict.ta.isConnected) return; dict.base = (dict.base ? dict.base + ' ' : '') + text; dict.ta.value = dict.base; dict.grow(); dict.mic.dataset.voice = '1'; });
      D.onState(({ state, reason }) => {
        const was = dict.on; dict.on = state === 'listening';
        if (dict.mic && dict.mic.isConnected) { dict.mic.classList.toggle('rec', dict.on); dict.mic.innerHTML = icon(dict.on ? 'stop' : 'mic'); dict.hint.textContent = dict.on ? 'بسمعك… اتكلم براحتك، ودوس تاني لما تخلص' : dict.hint.dataset.def; }
        if (was && !dict.on && (reason === 'stopped' || reason === 'viewer_stopped') && dict.ta && dict.ta.isConnected && dict.ta.value.trim()) dict.form.requestSubmit();
      });
    }
    mic.innerHTML = icon(dict.on ? 'stop' : 'mic'); mic.classList.toggle('rec', !!dict.on);
    mic.onclick = () => {
      if (dict.on) { D.stop().catch(() => { }); return; }
      dict.base = ta.value.trim();
      D.start().catch((e) => { dict.on = false; mic.classList.remove('rec'); mic.innerHTML = icon('mic'); hint.textContent = e && e.code === 'not_granted' ? 'المايك مش متاح — اكتب، أو استخدم مايك الكيبورد' : 'التسجيل موقفش صح — جرب تاني'; });
    };
  }
  const dict = { on: false, wired: false, base: '' };

  async function analyze(text, src) {
    if (needAccounts()) return false;
    const hint = $('#qaHint'); const setH = (m) => { if (hint) hint.textContent = m; };
    let drafts = [], via = 'local';
    const smart = S().settings.smart !== false && caps.sample;
    if (smart) {
      setH('Claude بيفهم الكلام… ' + '');
      try {
        const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 25000);
        const out = await caps.sample.json(P.claudePrompt(text, S()), { modelTier: 'default', signal: ctl.signal });
        clearTimeout(timer); drafts = P.cleanClaude(out, S()); via = 'claude';
      } catch (e) { drafts = []; if (e && e.code === 'not_granted') { await Store.saveSettings({ smart: false }); } }
    }
    if (!drafts.length) { drafts = P.parseLocal(text, S()); via = 'local'; }
    setH(hint && hint.dataset.def || 'اكتب أو اتكلم براحتك — هسجّلها على طول');
    for (const d of drafts) d.src = src === 'voice' ? 'voice' : (d.src === 'claude' ? 'text' : 'text');
    if (!drafts.length) { toast('مالقيتش مبلغ في الكلام — قول الرقم، مثلاً «أكل 120»'); return false; }
    if (S().settings.review === true) { reviewDrafts(drafts, text, via); return true; }
    const bad = await autoSave(drafts);
    if (bad.length) reviewDrafts(bad, text, via);
    return true;
  }

  /* save straight away; return the drafts that need a human (missing person/account/amount) */
  function prep(d0) {
    const d = Object.assign({}, d0); const T = F.TYPES[d.type]; if (!T) return { err: 'نوع غير معروف' };
    d.amount = Math.abs(F.num(d.amount)); d.time = d.time || new Date().toTimeString().slice(0, 5);
    if (!T.from) delete d.from; if (!T.to) delete d.to; if (!T.debt) delete d.debtId; if (!T.goal) delete d.goalId; if (d.type !== 'expense' && d.type !== 'income') delete d.cat;
    if (T.debt && (!d.debtId || d.debtId === '__new')) { if (!d.person) return { err: 'اكتب اسم الشخص' }; d.debtId = '__new'; }
    const errs = F.validateTx(Object.assign({}, d, { debtId: d.debtId || (T.debt ? 'x' : undefined) }), S()).filter((x) => !/الشخص أو الدين/.test(x));
    return errs.length ? { err: errs[0] } : { d };
  }
  async function commit(ready) {
    for (const d of ready) if (d.debtId === '__new') {
      const kind = F.TYPES[d.type].debt; let ex = S().debts.find((x) => x.kind === kind && P.norm(x.person) === P.norm(d.person));
      if (!ex) ex = await Store.put('debts', { kind, person: d.person, due: '', created: d.date, opening: 0, notes: '' });
      d.debtId = ex.id;
    }
    const made = ready.map((d) => { delete d.person; delete d.adjustTo; return Object.assign(d, { id: F.uid('t') }); });
    await Store.putTxBatch(made); return made;
  }
  async function autoSave(drafts) {
    const ready = [], bad = [];
    for (const d0 of drafts) { const r = prep(d0); if (r.d) ready.push(r.d); else bad.push(d0); }
    if (!ready.length) return bad;
    const made = await commit(ready);
    const label = made.slice(0, 3).map((d) => (d.note || F.TYPES[d.type].ar) + ' ' + money(d.amount).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()).join(' · ') + (made.length > 3 ? ' +' + (made.length - 3) : '');
    toast('اتسجل ✓ ' + label, { label: 'تراجع', fn: () => Store.removeTxBatch(made.map((x) => x.id)) });
    return bad;
  }

  function reviewDrafts(drafts, text, via) {
    const s = S();
    const typeOpts = Object.entries(F.TYPES).filter(([k]) => k !== 'adjust').map(([k, v]) => [k, v.ar]);
    const sel = (name, opts, v, empty) => '<select name="' + name + '">' + (empty ? '<option value="">' + empty + '</option>' : '') + opts.map(([k, n]) => '<option value="' + esc(k) + '"' + (String(k) === String(v) ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>';
    const accs = s.accounts.map((a) => [a.id, a.name]);
    const card = (d, i) => {
      const T = F.TYPES[d.type] || {};
      const debtList = s.debts.filter((x) => x.kind === T.debt).map((x) => [x.id, x.person]);
      const debtSel = T.debt ? (d.debtId ? sel('debtId', debtList.concat([['__new', '+ شخص جديد']]), d.debtId) : sel('debtId', debtList.concat([['__new', '+ ' + (d.person || 'شخص جديد')]]), '__new')) : '';
      return `<div class="card dr" data-i="${i}" style="padding:12px;margin-bottom:10px">
        <div class="row between"><div class="row" style="gap:8px"><span class="ico" style="width:36px;height:36px;color:${d.type === 'income' || d.type === 'collect' || d.type === 'borrow' ? 'var(--ok)' : 'var(--or2)'}">${icon(d.cat ? (U.CAT_ICON[d.cat] || 'coin') : U.TX_ICON[d.type])}</span><b>${esc(d.note || T.ar)}</b></div><button type="button" class="btn sm ghost" data-del="${i}" aria-label="شيل">${icon('x')}</button></div>
        <div class="fields" style="margin-top:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr))">
          <label class="f"><span>النوع</span>${sel('type', typeOpts, d.type)}</label>
          <label class="f"><span>المبلغ</span><input name="amount" type="number" inputmode="decimal" dir="ltr" value="${esc(d.amount)}"></label>
          ${d.type === 'expense' || d.type === 'income' ? `<label class="f"><span>التصنيف</span>${sel('cat', F.cats(s, d.type === 'income' ? 'income' : 'expense').map((c) => [c.id, c.name]), d.cat)}</label>` : ''}
          ${T.from ? `<label class="f"><span>${d.type === 'transfer' ? 'من' : 'من حساب'}</span>${sel('from', accs, d.from, 'اختار')}</label>` : ''}
          ${T.to ? `<label class="f"><span>${d.type === 'transfer' ? 'إلى' : 'في حساب'}</span>${sel('to', accs, d.to, 'اختار')}</label>` : ''}
          ${T.debt ? `<label class="f"><span>الشخص</span>${debtSel}</label><label class="f pname" style="${(d.debtId && d.debtId !== '__new') ? 'display:none' : ''}"><span>اسم الشخص</span><input name="person" value="${esc(d.person || '')}"></label>` : ''}
          ${T.goal ? `<label class="f"><span>الهدف</span>${sel('goalId', s.goals.map((g) => [g.id, g.name]), d.goalId, 'اختار')}</label>` : ''}
          <label class="f"><span>التاريخ</span><input name="date" type="date" value="${esc(d.date)}"></label>
          <label class="f full" style="grid-column:1/-1"><span>الوصف</span><input name="note" value="${esc(d.note || '')}"></label>
        </div><p class="tiny neg derr"></p></div>`;
    };
    const total = () => drafts.reduce((x, d) => x + (d.type === 'expense' ? F.num(d.amount) : 0), 0);
    const draw = (el) => {
      $('#drList', el).innerHTML = drafts.map(card).join('') || '<p class="empty">مفيش عمليات</p>';
      $('#drSum', el).innerHTML = drafts.length + ' عملية' + (total() ? ' · مصاريف ' + money(total()) : '');
    };
    sheet(sheetHead('راجع قبل الحفظ', (via === 'claude' ? '✦ فهمها Claude' : 'تحليل سريع على الجهاز') + ' · <span id="drSum"></span>') + '<p class="small mut" style="margin:-6px 0 12px">«' + esc(text.slice(0, 220)) + '»</p><div id="drList"></div><div class="acts"><button class="btn pri" id="drSave">' + icon('check') + 'احفظ الكل</button><button class="btn" id="drAdd">' + icon('plus') + 'سطر</button><button class="btn ghost" data-close>إلغاء</button></div>', (el, close) => {
      draw(el);
      const sync = () => $$('.dr', el).forEach((c) => { const d = drafts[+c.dataset.i]; $$('input,select', c).forEach((x) => { d[x.name] = x.type === 'number' ? F.r2(Number(x.value)) : x.value; }); });
      $('#drList', el).addEventListener('change', (e) => { sync(); if (e.target.name === 'type') { const d = drafts[+e.target.closest('.dr').dataset.i]; const T = F.TYPES[d.type]; if (T.from && !d.from) d.from = defAcc('cash'); if (T.to && !d.to) d.to = d.type === 'transfer' ? (S().accounts.find((a) => a.id !== d.from) || {}).id : defAcc('cash'); if (d.type === 'expense' && !d.cat) d.cat = 'other_exp'; if (d.type === 'income' && !d.cat) d.cat = 'other_inc'; draw(el); } if (e.target.name === 'debtId') { const pn = e.target.closest('.dr').querySelector('.pname'); if (pn) pn.style.display = e.target.value === '__new' ? '' : 'none'; } });
      $('#drList', el).addEventListener('input', () => { sync(); $('#drSum', el).innerHTML = drafts.length + ' عملية' + (total() ? ' · مصاريف ' + money(total()) : ''); });
      $('#drList', el).addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (b) { sync(); drafts.splice(+b.dataset.del, 1); draw(el); } });
      $('#drAdd', el).onclick = () => { sync(); drafts.push({ type: 'expense', amount: '', cat: 'other_exp', from: defAcc('cash'), date: F.today(), note: '', src: 'text' }); draw(el); };
      $('#drSave', el).onclick = async () => {
        sync(); let bad = false; const ready = [];
        $$('.derr', el).forEach((p) => p.textContent = '');
        for (let i = 0; i < drafts.length; i++) {
          const d = Object.assign({}, drafts[i]); const T = F.TYPES[d.type];
          d.amount = Math.abs(F.num(d.amount)); d.time = d.time || new Date().toTimeString().slice(0, 5);
          if (!T.from) delete d.from; if (!T.to) delete d.to; if (!T.debt) { delete d.debtId; } if (!T.goal) delete d.goalId; if (d.type !== 'expense' && d.type !== 'income') delete d.cat;
          if (T.debt && (!d.debtId || d.debtId === '__new')) { if (!d.person) { $$('.derr', el)[i].textContent = 'اكتب اسم الشخص'; bad = true; continue; } d.debtId = '__new'; }
          const errs = F.validateTx(Object.assign({}, d, { debtId: d.debtId || (T.debt ? 'x' : undefined) }), S()).filter((x) => !/الشخص أو الدين/.test(x));
          if (errs.length) { $$('.derr', el)[i].textContent = errs[0]; bad = true; continue; }
          ready.push(d);
        }
        if (bad || !ready.length) return;
        const made = [];
        for (const d of ready) if (d.debtId === '__new') {
          const kind = F.TYPES[d.type].debt; let ex = S().debts.find((x) => x.kind === kind && P.norm(x.person) === P.norm(d.person));
          if (!ex) ex = await Store.put('debts', { kind, person: d.person, due: '', created: d.date, opening: 0, notes: '' });
          d.debtId = ex.id;
        }
        for (const d of ready) { delete d.person; delete d.adjustTo; made.push(Object.assign(d, { id: F.uid('t') })); }
        await Store.putTxBatch(made); close();
        toast('اتسجل ' + made.length + ' عملية ✓', { label: 'تراجع', fn: () => Store.removeTxBatch(made.map((x) => x.id)) });
      };
    });
  }

  function quickSheet() {
    if (needAccounts()) return;
    sheet(sheetHead('سجّل بسرعة', 'اكتب أو اتكلم — مثلاً: «فطار 85 ومواصلات 40 وحولت 1000 من البنك لفودافون»') + '<form class="qa" id="qsForm" style="margin:0;background:var(--card);border:1px solid var(--line2);border-radius:20px;padding:10px;display:flex;gap:8px;align-items:flex-end"><textarea id="qsText" rows="2" style="min-height:52px;border:0;background:transparent;resize:none" placeholder="إيه اللي حصل النهارده؟"></textarea><button type="button" class="mic" id="qsMic" style="width:52px;height:52px;border-radius:16px;border:1px solid var(--line2);background:var(--card2);display:grid;place-items:center">' + icon('mic') + '</button><button class="go" style="width:52px;height:52px;border-radius:16px;border:0;background:linear-gradient(135deg,var(--or),var(--or2));display:grid;place-items:center;color:#140a02">' + icon('send') + '</button></form><p class="qhint tiny mut" id="qsHint" style="margin:8px 4px 0">هسجّلها على طول — ولو ناقص حاجة هسألك</p><div class="row wrap" style="gap:8px;margin-top:16px"><button class="btn" data-q="expense">' + icon('out') + 'مصروف بالتفصيل</button><button class="btn" data-q="income">' + icon('in') + 'دخل</button><button class="btn" data-q="transfer">' + icon('swap') + 'تحويل</button><button class="btn" data-q="lend">' + icon('debt') + 'سلفة</button><button class="btn" data-q="repay">' + icon('check') + 'سداد</button></div>', (el, close) => {
      const qs = $('#qsMic', el); qs.classList.add('mic');
      $$('[data-q]', el).forEach((b) => b.onclick = () => { close(); txEditor({ type: b.dataset.q }); });
      const form = $('#qsForm', el); const ta = $('#qsText', el);
      mountQuick(form, ta, qs, $('#qsHint', el));
      const orig = form.onsubmit; form.onsubmit = (e) => { e.preventDefault(); const txt = ta.value.trim(); if (!txt) return; close(); analyze(txt, qs.dataset.voice === '1' ? 'voice' : 'text').then((ok) => { if (ok) draftText = ''; }); };
      setTimeout(() => ta.focus(), 120);
    });
  }

  /* ---------------- accounts ---------------- */
  function accEditor(a0) {
    const isNew = !a0; const a = Object.assign({ type: 'cash', opening: 0, created: F.today() }, a0 || {});
    editor({ title: isNew ? 'حساب جديد' : 'تعديل الحساب', data: a, fields: [
      { k: 'name', label: 'اسم الحساب', req: true, full: true, ph: 'مثلاً: البنك الأهلي، فودافون كاش' },
      { k: 'type', label: 'النوع', type: 'select', options: Object.entries(F.ACC_TYPES) },
      { k: 'opening', label: isNew ? 'الرصيد الحالي' : 'الرصيد الافتتاحي', type: 'money', help: isNew ? 'الفلوس اللي في الحساب دلوقتي' : 'تغييره بيعدل كل الأرصدة اللي بعده' },
      { k: 'created', label: 'من تاريخ', type: 'date' },
      { k: 'isDefault', label: 'الحساب الافتراضي للمصاريف', type: 'check', full: true }
    ],
    async onSave(v) {
      if (S().accounts.some((x) => x.id !== a.id && P.norm(x.name) === P.norm(v.name))) return 'فيه حساب بنفس الاسم';
      if (v.isDefault) for (const x of S().accounts) if (x.isDefault && x.id !== a.id) await Store.put('accounts', Object.assign({}, x, { isDefault: false }));
      await Store.put('accounts', Object.assign(a, v, { opening: F.num(v.opening) })); toast('اتحفظ ✓');
    },
    onDelete: isNew ? null : async () => { if (S().tx.some((t) => t.from === a.id || t.to === a.id)) { toast('الحساب عليه عمليات — احذفها أو انقلها الأول'); return; } await Store.remove('accounts', a.id); $('#sheet').classList.remove('open'); document.body.style.overflow = ''; toast('اتحذف'); }
    });
  }
  function accDetail(id) {
    const a = S().accounts.find((x) => x.id === id); if (!a) return; const C = F.compute(S());
    const list = S().tx.filter((t) => t.from === id || t.to === id).slice(0, 60);
    sheet(sheetHead(a.name, F.ACC_TYPES[a.type]) + `<div class="card" style="text-align:center;padding:20px"><div class="mut small">الرصيد</div><div style="font:800 34px Mont">${money(C.bal[id] || 0)}</div></div>
      <div class="row wrap" style="gap:8px;margin:12px 0"><button class="btn" data-a="income">${icon('in')}إيداع</button><button class="btn" data-a="expense">${icon('out')}سحب / مصروف</button><button class="btn" data-a="transfer">${icon('swap')}تحويل</button><button class="btn" data-a="adjust">${icon('edit')}ظبط الرصيد</button><button class="btn ghost" data-a="edit">${icon('gear')}تعديل</button></div>
      <h2 style="margin-top:8px">سجل الحساب</h2>${list.length ? '<div class="list">' + list.map((t) => V.txRow(t)).join('') + '</div>' : '<p class="empty">مفيش عمليات</p>'}`, (el, close) => {
      $$('[data-a]', el).forEach((b) => b.onclick = () => { close(); const k = b.dataset.a; if (k === 'edit') accEditor(a); else if (k === 'adjust') txEditor({ type: 'adjust', to: id, adjustTo: F.compute(S()).bal[id] || 0, note: 'ظبط رصيد ' + a.name }); else txEditor({ type: k, from: k === 'income' ? undefined : id, to: k === 'income' ? id : k === 'transfer' ? (S().accounts.find((x) => x.id !== id) || {}).id : undefined }); });
      el.addEventListener('click', (e) => { const r = e.target.closest('[data-act=editTx]'); if (r) { e.stopPropagation(); close(); txEditor(S().tx.find((t) => t.id === r.dataset.id)); } });
    });
  }

  /* ---------------- debts ---------------- */
  function newDebt(kind) {
    if (needAccounts()) return;
    const d = { kind: kind || 'receivable', date: F.today(), account: defAcc('cash'), fromAccount: true };
    editor({ title: kind === 'payable' ? 'دين عليا' : 'سلّفت حد', data: d, fields: [
      { k: 'kind', label: 'النوع', type: 'select', options: [['receivable', 'فلوس ليا (سلّفت حد)'], ['payable', 'فلوس عليا (استلفت / قسط)']] },
      { k: 'person', label: 'اسم الشخص أو الجهة', req: true, ph: 'مثلاً: محمد، valU، البنك' },
      { k: 'amount', label: 'المبلغ', type: 'money', req: true },
      { k: 'date', label: 'التاريخ', type: 'date' },
      { k: 'due', label: 'ميعاد السداد المتوقع', type: 'date' },
      { k: 'fromAccount', label: 'الفلوس اتحركت من/لـ حساباتي دلوقتي', type: 'check', full: true },
      { k: 'account', label: 'الحساب', type: 'select', options: accOpts, show: (v) => v.fromAccount },
      { k: 'inst', label: 'عدد الأقساط (اختياري)', type: 'number', ph: '0' },
      { k: 'instFirst', label: 'أول قسط', type: 'date', show: (v) => F.num(v.inst) > 0 },
      { k: 'notes', label: 'ملاحظات', type: 'textarea', full: true }
    ], async onSave(v) {
      const amt = Math.abs(F.num(v.amount)); if (!amt) return 'اكتب المبلغ';
      const installments = []; const n = Math.min(120, Math.max(0, Math.round(F.num(v.inst))));
      if (n) { const each = F.r2(amt / n); let dt = v.instFirst || F.addMonths(v.date, 1); for (let i = 0; i < n; i++) { installments.push({ date: dt, amount: i === n - 1 ? F.r2(amt - each * (n - 1)) : each, paid: false }); dt = F.addMonths(dt, 1); } }
      const debt = await Store.put('debts', { kind: v.kind, person: v.person, due: v.due || (installments[0] || {}).date || '', created: v.date, opening: v.fromAccount ? 0 : amt, notes: v.notes, installments });
      if (v.fromAccount) await Store.putTx({ type: v.kind === 'receivable' ? 'lend' : 'borrow', amount: amt, date: v.date, time: new Date().toTimeString().slice(0, 5), [v.kind === 'receivable' ? 'from' : 'to']: v.account, debtId: debt.id, note: (v.kind === 'receivable' ? 'سلفة لـ ' : 'سلفة من ') + v.person, src: 'form' });
      V.debtTab = v.kind; toast('اتسجل ✓');
    } });
  }
  function debtDetail(id) {
    const d = S().debts.find((x) => x.id === id); if (!d) return; const x = F.compute(S()).debts[id];
    const rec = d.kind === 'receivable'; const hist = S().tx.filter((t) => t.debtId === id);
    sheet(sheetHead(d.person, rec ? 'فلوس ليك' : 'فلوس عليك') + `<div class="grid g3"><div class="card kpi"><span>الإجمالي</span><b>${money(x.total)}</b></div><div class="card kpi"><span>اتسدد</span><b class="pos">${money(x.paid)}</b></div><div class="card kpi"><span>الباقي</span><b>${money(x.remaining)}</b></div></div>
      ${d.due ? '<p class="small" style="margin:10px 0 0">ميعاد السداد: <b>' + U.dateAr(d.due, { full: true }) + '</b></p>' : ''}${d.notes ? '<p class="small mut">' + esc(d.notes) + '</p>' : ''}
      <div class="row wrap" style="gap:8px;margin:14px 0"><button class="btn pri" data-a="pay">${icon('check')}${rec ? 'استلمت سداد' : 'سددت'}</button><button class="btn" data-a="more">${icon('plus')}${rec ? 'سلّفته تاني' : 'استلفت تاني'}</button><button class="btn ghost" data-a="edit">${icon('edit')}تعديل</button><button class="btn danger" data-a="del">${icon('trash')}حذف</button></div>
      ${(d.installments || []).length ? '<h2>الأقساط</h2><div class="list">' + d.installments.map((i, k) => `<div class="li" data-inst="${k}"><span class="ico" style="color:${i.paid ? 'var(--ok)' : i.date < F.today() ? 'var(--bad)' : 'var(--mut)'}">${icon(i.paid ? 'check' : 'clock')}</span><div class="t"><b>قسط ${k + 1}</b><small>${U.dateAr(i.date, { full: true })}${i.paid ? ' · اتدفع' : ''}</small></div><div class="a">${money(i.amount)}</div></div>`).join('') + '</div>' : ''}
      <h2 style="margin-top:12px">سجل الحركات</h2>${hist.length ? '<div class="list">' + hist.map((t) => V.txRow(t)).join('') + '</div>' : '<p class="small mut">' + (F.num(d.opening) ? 'دين مسجل من قبل كده بمبلغ ' + U.plain(d.opening) : 'مفيش حركات') + '</p>'}`, (el, close) => {
      $$('[data-a]', el).forEach((b) => b.onclick = async () => {
        const k = b.dataset.a; close();
        if (k === 'pay') { const next = (d.installments || []).find((i) => !i.paid); txEditor({ type: rec ? 'collect' : 'repay', debtId: id, amount: next ? next.amount : x.remaining, [rec ? 'to' : 'from']: defAcc('cash'), note: (rec ? 'سداد من ' : 'سداد لـ ') + d.person, instIdx: next ? d.installments.indexOf(next) : undefined }); }
        if (k === 'more') txEditor({ type: rec ? 'lend' : 'borrow', debtId: id, [rec ? 'from' : 'to']: defAcc('cash') });
        if (k === 'edit') editor({ title: 'تعديل الدين', data: d, fields: [{ k: 'person', label: 'الاسم', req: true }, { k: 'due', label: 'ميعاد السداد', type: 'date' }, { k: 'opening', label: 'مبلغ قديم مش من حساباتي', type: 'money' }, { k: 'notes', label: 'ملاحظات', type: 'textarea', full: true }], async onSave(v) { await Store.put('debts', Object.assign({}, d, v)); toast('اتعدل ✓'); } });
        if (k === 'del') { if (await ask('حذف الدين', 'هيتحذف الدين و' + hist.length + ' حركة مرتبطة بيه، والأرصدة هترجع زي ما كانت قبلها.', 'احذف', true)) { await Store.removeTxBatch(hist.map((t) => t.id)); await Store.remove('debts', id); toast('اتحذف'); } }
      });
      $$('[data-inst]', el).forEach((r) => r.onclick = async () => { const k = +r.dataset.inst; const inst = d.installments.slice(); inst[k] = Object.assign({}, inst[k], { paid: !inst[k].paid }); await Store.put('debts', Object.assign({}, d, { installments: inst })); close(); debtDetail(id); });
      el.addEventListener('click', (e) => { const r = e.target.closest('[data-act=editTx]'); if (r) { e.stopPropagation(); close(); txEditor(S().tx.find((t) => t.id === r.dataset.id)); } });
    });
  }
  /* mark installment paid when a repayment is saved from the installment flow */
  Store.on((why) => { if (why !== 'tx') return; });

  /* ---------------- goals ---------------- */
  function goalEditor(g0) {
    const isNew = !g0; const g = Object.assign({ created: F.today(), opening: 0 }, g0 || {});
    editor({ title: isNew ? 'هدف ادخار جديد' : 'تعديل الهدف', data: g, fields: [
      { k: 'name', label: 'اسم الهدف', req: true, full: true, ph: 'صندوق طوارئ، عربية، موبايل، سفر…' },
      { k: 'target', label: 'المبلغ المستهدف', type: 'money', req: true },
      { k: 'date', label: 'عاوز توصله إمتى', type: 'date' },
      { k: 'monthly', label: 'هتحط كام في الشهر', type: 'money' },
      { k: 'day', label: 'يوم الإيداع في الشهر (للتذكير)', type: 'number' },
      { k: 'opening', label: isNew ? 'متحوش فيه دلوقتي (من برا حساباتك)' : 'رصيد افتتاحي', type: 'money' }
    ], async onSave(v) { await Store.put('goals', Object.assign(g, v)); toast('اتحفظ ✓'); },
    onDelete: isNew ? null : async () => { const hist = S().tx.filter((t) => t.goalId === g.id); await Store.removeTxBatch(hist.map((t) => t.id)); await Store.remove('goals', g.id); toast('اتحذف الهدف ورجعت إيداعاته لحساباتك'); },
    delText: 'هيتحذف الهدف وكل إيداعاته، والفلوس هترجع لحساباتك زي ما كانت.' });
  }
  function goalDetail(id) {
    const g = S().goals.find((x) => x.id === id); if (!g) return; const saved = F.compute(S()).goals[id] || 0; const hist = S().tx.filter((t) => t.goalId === id);
    sheet(sheetHead(g.name, 'الهدف ' + U.plain(g.target)) + `<div class="card" style="text-align:center"><div class="mut small">متحوش</div><div style="font:800 32px Mont">${money(saved)}</div><div class="bar" style="margin-top:10px"><i style="width:${Math.min(100, saved / (F.num(g.target) || 1) * 100)}%"></i></div></div>
      <div class="row wrap" style="gap:8px;margin:12px 0"><button class="btn pri" data-a="in">${icon('in')}حط فلوس</button><button class="btn" data-a="out">${icon('out')}اسحب</button><button class="btn ghost" data-a="edit">${icon('edit')}تعديل</button></div>
      <h2>السجل</h2>${hist.length ? '<div class="list">' + hist.map((t) => V.txRow(t)).join('') + '</div>' : '<p class="small mut">لسه مفيش إيداعات</p>'}`, (el, close) => {
      $$('[data-a]', el).forEach((b) => b.onclick = () => { close(); const k = b.dataset.a; if (k === 'edit') goalEditor(g); else txEditor({ type: k === 'in' ? 'goal_in' : 'goal_out', goalId: id, amount: k === 'in' ? g.monthly || '' : '', from: defAcc('cash'), to: defAcc('cash') }); });
      el.addEventListener('click', (e) => { const r = e.target.closest('[data-act=editTx]'); if (r) { e.stopPropagation(); close(); txEditor(S().tx.find((t) => t.id === r.dataset.id)); } });
    });
  }

  /* ---------------- assets, bills, plans, reminders, budget, categories ---------------- */
  function assetEditor(a0) {
    const isNew = !a0; const a = Object.assign({ type: 'gold', date: F.today() }, a0 || {});
    editor({ title: isNew ? 'أصل جديد' : 'تعديل الأصل', data: a, fields: [
      { k: 'name', label: 'الاسم', req: true, full: true, ph: 'مثلاً: دهب 21 — 20 جرام' }, { k: 'type', label: 'النوع', type: 'select', options: Object.entries(F.ASSET_TYPES) },
      { k: 'price', label: 'سعر الشراء', type: 'money' }, { k: 'value', label: 'القيمة الحالية التقديرية', type: 'money', req: true },
      { k: 'date', label: 'تاريخ الشراء', type: 'date' }, { k: 'notes', label: 'ملاحظات', type: 'textarea', full: true }
    ], async onSave(v) { await Store.put('assets', Object.assign(a, v)); toast('اتحفظ ✓'); }, onDelete: isNew ? null : async () => { await Store.remove('assets', a.id); toast('اتحذف'); } });
  }
  function billEditor(b0) {
    const isNew = !b0; const b = Object.assign({ kind: 'expense', freq: 'monthly', nextDue: F.today(), active: true, cat: 'bills', account: defAcc('cash') }, b0 || {});
    editor({ title: isNew ? 'التزام جديد' : 'تعديل الالتزام', data: b, fields: [
      { k: 'name', label: 'الاسم', req: true, full: true, ph: 'إيجار، كهربا، نت، قسط، اشتراك…' },
      { k: 'kind', label: 'النوع', type: 'select', options: [['expense', 'مصروف متكرر'], ['income', 'دخل متكرر']] },
      { k: 'amount', label: 'المبلغ', type: 'money', req: true },
      { k: 'cat', label: 'التصنيف', type: 'select', options: () => F.cats(S(), 'expense').map((c) => [c.id, c.name]), show: (v) => v.kind !== 'income' },
      { k: 'icat', label: 'تصنيف الدخل', type: 'select', options: () => F.cats(S(), 'income').map((c) => [c.id, c.name]), show: (v) => v.kind === 'income' },
      { k: 'account', label: 'الحساب', type: 'select', options: accOpts },
      { k: 'freq', label: 'بيتكرر', type: 'select', options: Object.entries(F.FREQ) },
      { k: 'nextDue', label: 'الميعاد الجاي', type: 'date', req: true },
      { k: 'auto', label: 'سجّله تلقائياً لما ييجي ميعاده', type: 'check', full: true },
      { k: 'active', label: 'شغال', type: 'check', full: true }
    ], async onSave(v) { if (v.kind === 'income') v.cat = v.icat || 'other_inc'; delete v.icat; await Store.put('bills', Object.assign(b, v)); toast('اتحفظ ✓'); }, onDelete: isNew ? null : async () => { await Store.remove('bills', b.id); toast('اتحذف'); } });
  }
  async function payBill(id) {
    const b = S().bills.find((x) => x.id === id); if (!b) return;
    if (!b.account) { billEditor(b); toast('اختار الحساب الأول'); return; }
    const inc = b.kind === 'income';
    const tx = await Store.putTx({ id: 'bill-' + b.id + '-' + b.nextDue, type: inc ? 'income' : 'expense', amount: F.num(b.amount), date: F.today(), time: new Date().toTimeString().slice(0, 5), cat: b.cat || (inc ? 'other_inc' : 'bills'), [inc ? 'to' : 'from']: b.account, billId: b.id, note: b.name, src: 'bill' });
    const prev = b.nextDue; await Store.put('bills', Object.assign({}, b, { nextDue: F.nextByFreq(b.nextDue, b.freq) }));
    toast((inc ? 'اتسجل ' : 'اتدفع ') + b.name + ' ✓', { label: 'تراجع', fn: async () => { await Store.removeTx(tx.id); await Store.put('bills', Object.assign({}, b, { nextDue: prev })); } });
  }
  function payDue() {
    const due = F.dueBills(S(), 7).filter((b) => !b.auto);
    if (!due.length) { toast('مفيش التزامات مستحقة خلال أسبوع'); return; }
    sheet(sheetHead('ادفع التزام', 'المستحق خلال 7 أيام') + '<div class="list">' + due.map((b) => `<div class="li" data-b="${esc(b.id)}"><span class="ico">${icon(U.CAT_ICON[b.cat] || 'repeat')}</span><div class="t"><b>${esc(b.name)}</b><small>${U.left(F.daysBetween(F.today(), b.nextDue))}</small></div><div class="a">${money(b.amount)}</div></div>`).join('') + '</div>', (el, close) => {
      $$('[data-b]', el).forEach((r) => r.onclick = () => { close(); payBill(r.dataset.b); });
    });
  }
  function planEditor(p0) {
    const isNew = !p0; const p = Object.assign({ priority: 'mid', cat: 'other_exp', date: F.addMonths(F.today(), 1) }, p0 || {});
    editor({ title: isNew ? 'مصروف متوقع' : 'تعديل المصروف المتوقع', data: p, fields: [
      { k: 'title', label: 'المصروف', req: true, full: true, ph: 'صيانة العربية، مصاريف مدارس، هدية…' }, { k: 'amount', label: 'المبلغ التقديري', type: 'money', req: true },
      { k: 'date', label: 'التاريخ المتوقع', type: 'date' }, { k: 'cat', label: 'التصنيف', type: 'select', options: () => F.cats(S(), 'expense').map((c) => [c.id, c.name]) },
      { k: 'priority', label: 'الأولوية', type: 'select', options: Object.entries(F.PRIORITY) }, { k: 'notes', label: 'ملاحظات', type: 'textarea', full: true }, { k: 'done', label: 'اتنفذ', type: 'check', full: true }
    ], extra: isNew || p.done ? '' : '<button type="button" class="btn" id="plConv" style="margin-top:12px">' + icon('check') + 'اتصرف فعلاً — سجّله كمصروف</button>',
    mount(fm, close) { const b = $('#plConv'); if (b) b.onclick = async () => { close(); await Store.put('plans', Object.assign({}, p, { done: true })); txEditor({ type: 'expense', amount: p.amount, cat: p.cat, note: p.title }); }; },
    async onSave(v) { await Store.put('plans', Object.assign(p, v)); toast('اتحفظ ✓'); }, onDelete: isNew ? null : async () => { await Store.remove('plans', p.id); toast('اتحذف'); } });
  }
  function remEditor(r0) {
    const isNew = !r0; const r = Object.assign({ date: F.addDays(F.today(), 1) }, r0 || {});
    editor({ title: isNew ? 'تذكير جديد' : 'تعديل التذكير', data: r, fields: [
      { k: 'title', label: 'التذكير', req: true, full: true }, { k: 'date', label: 'الميعاد', type: 'date', req: true }, { k: 'amount', label: 'المبلغ (اختياري)', type: 'money' },
      { k: 'freq', label: 'يتكرر', type: 'select', empty: 'مرة واحدة', options: Object.entries(F.FREQ) }, { k: 'done', label: 'خلص', type: 'check', full: true }
    ], async onSave(v) { if (v.done && v.freq) { v.done = false; v.date = F.nextByFreq(v.date, v.freq); } await Store.put('reminders', Object.assign(r, v)); toast('اتحفظ ✓'); }, onDelete: isNew ? null : async () => { await Store.remove('reminders', r.id); toast('اتحذف'); } });
  }
  function budgetEditor() {
    const b = Object.assign({ total: '', cats: {}, warnAt: 0.8 }, S().settings.budget || {});
    const cats = F.cats(S(), 'expense'); const data = { total: b.total }; for (const c of cats) data['c_' + c.id] = (b.cats || {})[c.id] || '';
    editor({ title: 'ميزانية الشهر', sub: 'سيب الخانة فاضية لو مش عاوز حد للتصنيف ده', data, fields: [{ k: 'total', label: 'الحد الأقصى للصرف في الشهر', type: 'money', full: true }].concat(cats.map((c) => ({ k: 'c_' + c.id, label: c.name, type: 'money' }))),
      async onSave(v) { const out = { total: F.num(v.total), cats: {}, warnAt: b.warnAt || 0.8 }; for (const c of cats) if (F.num(v['c_' + c.id]) > 0) out.cats[c.id] = F.num(v['c_' + c.id]); const sum = Object.values(out.cats).reduce((x, y) => x + y, 0); await Store.saveSettings({ budget: out }); toast(out.total && sum > out.total ? 'اتحفظت — مجموع التصنيفات أكبر من الحد الكلي' : 'اتحفظت الميزانية ✓'); } });
  }
  function catEditor(id) {
    const st = S().settings; const custom = (st.cats || []).slice(); const isNew = !id;
    const base = F.EXPENSE_CATS.concat(F.INCOME_CATS).find(([k]) => k === id); const c = custom.find((x) => x.id === id);
    const hidden = (st.hiddenCats || []).slice();
    const data = isNew ? { kind: 'expense', name: '' } : { name: F.catName(S(), id), kind: base ? (F.INCOME_CATS.some(([k]) => k === id) ? 'income' : 'expense') : c.kind, hide: base ? hidden.includes(id) : !!c.hidden };
    editor({ title: isNew ? 'تصنيف جديد' : 'تعديل التصنيف', data, fields: [{ k: 'name', label: 'الاسم', req: true, full: true }, { k: 'kind', label: 'النوع', type: 'select', options: [['expense', 'مصروف'], ['income', 'دخل']], show: () => isNew }, { k: 'hide', label: 'اخفيه من القوايم', type: 'check', full: true, show: () => !isNew }],
      async onSave(v) {
        if (isNew) { custom.push({ id: 'c' + F.uid(), name: v.name, kind: v.kind }); await Store.saveSettings({ cats: custom }); }
        else if (base) { const names = Object.assign({}, st.catNames || {}); if (v.name !== base[1]) names[id] = v.name; else delete names[id]; const h = hidden.filter((x) => x !== id); if (v.hide) h.push(id); await Store.saveSettings({ catNames: names, hiddenCats: h }); }
        else { Object.assign(c, { name: v.name, hidden: !!v.hide }); await Store.saveSettings({ cats: custom }); }
        toast('اتحفظ ✓');
      },
      onDelete: (!isNew && !base) ? async () => { if (S().tx.some((t) => t.cat === id)) { toast('التصنيف عليه عمليات — اخفيه بدل ما تحذفه'); return; } await Store.saveSettings({ cats: custom.filter((x) => x.id !== id) }); toast('اتحذف'); } : null });
  }

  /* ---------------- settings, lock, backup ---------------- */
  function mountSettings() {
    const fp = $('#setProfile'); if (fp) fp.onsubmit = async (e) => { e.preventDefault(); const v = U.readForm(fp, [{ k: 'name' }, { k: 'currency' }, { k: 'theme' }]); await Store.saveSettings(v); applyTheme(); toast('اتحفظ ✓'); };
    const pr = $('#setPrefs'); if (pr) pr.onsubmit = async (e) => { e.preventDefault(); const v = U.readForm(pr, [{ k: 'remindDays', type: 'number' }, { k: 'reviewDay', type: 'number' }, { k: 'warnPct', type: 'number' }, { k: 'smart', type: 'check' }, { k: 'review', type: 'check' }]); const b = Object.assign({}, S().settings.budget || {}, { warnAt: Math.min(1, Math.max(0.3, F.num(v.warnPct) / 100 || 0.8)) }); await Store.saveSettings({ remindDays: Math.min(365, Math.max(1, F.num(v.remindDays) || 14)), reviewDay: Math.min(28, Math.max(0, F.num(v.reviewDay))), smart: v.smart, review: v.review, budget: b }); toast('اتحفظ ✓'); };
    const rf = $('#restoreFile'); if (rf) rf.onchange = () => restore(rf.files[0]);
  }
  async function sha(text) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join(''); }
  function setPin() {
    editor({ title: 'الرقم السري', sub: '4 أرقام أو أكتر — هيتطلب كل ما تفتح التطبيق', data: {}, fields: [{ k: 'p1', label: 'الرقم السري', type: 'password', req: true }, { k: 'p2', label: 'كرره', type: 'password', req: true }],
      async onSave(v) { if (!/^\d{4,12}$/.test(v.p1)) return 'أرقام بس، من 4 لـ 12'; if (v.p1 !== v.p2) return 'الرقمين مش زي بعض'; const salt = F.uid('s'); await Store.saveSettings({ pinSalt: salt, pinHash: await sha(salt + v.p1) }); try { sessionStorage.setItem('akf-unlocked', '1'); } catch (e) { } toast('القفل اتفعل ✓'); } });
  }
  async function checkLock() {
    const st = S().settings; let un = false; try { un = sessionStorage.getItem('akf-unlocked') === '1'; } catch (e) { }
    const L = $('#lock'); if (!st.pinHash || un || L.classList.contains('on')) return;
    L.classList.add('on'); const inp = $('#lockPin'); setTimeout(() => inp.focus(), 50);
    $('#lockForm').onsubmit = async (e) => { e.preventDefault(); if (await sha(st.pinSalt + inp.value) === st.pinHash) { L.classList.remove('on'); try { sessionStorage.setItem('akf-unlocked', '1'); } catch (er) { } } else { $('#lockErr').textContent = 'الرقم غلط'; inp.value = ''; } };
  }
  async function saveFile(name, data) {
    if (caps.downloads) { try { await caps.downloads.save({ filename: name, data }); toast('اتنزل ✓'); return; } catch (e) { if (e && e.code === 'declined') return; if (e && e.code === 'host_unavailable') { toast('التنزيل مش متاح في التطبيق ده — افتحه من المتصفح'); return; } } }
    if (typeof data === 'string') { sheet(sheetHead('انسخ البيانات', 'التنزيل مش متاح هنا — انسخ النص واحفظه في ملف') + '<textarea readonly style="min-height:240px;font:12px monospace;direction:ltr">' + esc(data) + '</textarea><div class="acts"><button class="btn pri" id="cpy">نسخ</button></div>', (el) => { $('#cpy', el).onclick = () => navigator.clipboard.writeText(data).then(() => toast('اتنسخ ✓'), () => toast('انسخ يدوي')); }); }
    else toast('التنزيل مش متاح هنا');
  }
  async function restore(file) {
    if (!file) return; let data;
    try { data = JSON.parse(await file.text()); } catch (e) { toast('الملف مش نسخة صحيحة'); return; }
    if (!data || data.app !== 'ahmed-khalaf-finance' || !Array.isArray(data.tx)) { toast('الملف ده مش نسخة من التطبيق'); return; }
    if (!(await ask('استرجاع النسخة', 'هيتمسح كل اللي موجود دلوقتي ويتحط مكانه محتوى النسخة (' + data.tx.length + ' عملية، ' + (data.accounts || []).length + ' حساب). نزّل نسخة من بياناتك الحالية الأول لو محتاجها.', 'استرجع', true))) return;
    toast('بيسترجع…'); await Store.replaceAll(data, () => { }); toast('اتسترجعت النسخة ✓'); applyTheme();
  }

  /* ---------------- exports ---------------- */
  async function exportXlsx(all) {
    toast('بيجهز ملف Excel…');
    try { await U.loadScript(U.LIBS.xlsx); } catch (e) { toast('مكتبة Excel مش متاحة دلوقتي'); return; }
    const X = window.XLSX, s = S(), D = all ? null : V.reportData();
    const tx = (all ? s.tx : D.tx).map((t) => ({ 'رقم العملية': t.id, 'النوع': F.TYPES[t.type].ar, 'المبلغ': F.num(t.amount), 'التاريخ': t.date, 'الوقت': t.time || '', 'التصنيف': t.cat ? F.catName(s, t.cat) : '', 'من حساب': V.accName(t.from), 'إلى حساب': V.accName(t.to), 'الشخص': (s.debts.find((d) => d.id === t.debtId) || {}).person || '', 'الهدف': (s.goals.find((g) => g.id === t.goalId) || {}).name || '', 'الوصف': t.note || '' }));
    const C = all ? F.compute(s) : D.C;
    const wb = X.utils.book_new(); const add = (rows, name) => { const ws = X.utils.json_to_sheet(rows.length ? rows : [{ '': 'لا يوجد' }]); ws['!views'] = [{ RTL: true }]; X.utils.book_append_sheet(wb, ws, name); };
    if (!all) add([{ 'البند': 'من', 'القيمة': D.a }, { 'البند': 'إلى', 'القيمة': D.b }, { 'البند': 'الدخل', 'القيمة': D.fl.income }, { 'البند': 'المصاريف', 'القيمة': D.fl.expense }, { 'البند': 'الصافي', 'القيمة': D.fl.net }, { 'البند': 'صافي الثروة', 'القيمة': D.C.netWorth }].concat(Object.entries(D.fl.cats).map(([c, v]) => ({ 'البند': 'مصاريف: ' + F.catName(s, c), 'القيمة': v }))), 'الملخص');
    add(tx, 'العمليات');
    add(s.accounts.map((a) => ({ 'الحساب': a.name, 'النوع': F.ACC_TYPES[a.type], 'الرصيد': F.r2(C.bal[a.id] || 0) })), 'الحسابات');
    add(s.debts.map((d) => ({ 'الشخص': d.person, 'النوع': d.kind === 'receivable' ? 'ليا' : 'عليا', 'الإجمالي': C.debts[d.id].total, 'اتسدد': C.debts[d.id].paid, 'الباقي': C.debts[d.id].remaining, 'الميعاد': d.due || '' })), 'الديون');
    add(s.goals.map((g) => ({ 'الهدف': g.name, 'المستهدف': F.num(g.target), 'المتحوش': F.r2(C.goals[g.id] || 0), 'الميعاد': g.date || '' })), 'الادخار');
    add(s.assets.map((a) => ({ 'الأصل': a.name, 'النوع': F.ASSET_TYPES[a.type], 'سعر الشراء': F.num(a.price), 'القيمة الحالية': F.num(a.value), 'تاريخ الشراء': a.date || '' })), 'الأصول');
    const buf = X.write(wb, { type: 'array', bookType: 'xlsx' });
    await saveFile('فلوسي-' + (all ? 'كل-العمليات' : D.a + '_' + D.b) + '.xlsx', new Blob([buf]));
  }
  async function exportPdf() {
    toast('بيجهز ملف PDF…');
    try { await Promise.all([U.loadScript(U.LIBS.h2c), U.loadScript(U.LIBS.pdf)]); } catch (e) { toast('مكتبة PDF مش متاحة دلوقتي'); return; }
    const el = $('#report'); if (!el) return;
    const bg = getComputedStyle(document.body).backgroundColor;
    const canvas = await window.html2canvas(el, { backgroundColor: bg, scale: 2, useCORS: true });
    const { jsPDF } = window.jspdf; const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight(), m = 24;
    const iw = W - m * 2, ih = canvas.height * iw / canvas.width; const pageH = H - m * 2; let y = 0;
    while (y < ih) {
      const sliceH = Math.min(pageH, ih - y); const c = document.createElement('canvas'); c.width = canvas.width; c.height = Math.round(sliceH * canvas.width / iw);
      const ctx = c.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(canvas, 0, Math.round(y * canvas.width / iw), c.width, c.height, 0, 0, c.width, c.height);
      if (y > 0) pdf.addPage(); pdf.setFillColor(bg); pdf.rect(0, 0, W, H, 'F'); pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', m, m, iw, sliceH); y += pageH;
    }
    const D = V.reportData(); await saveFile('تقرير-فلوسي-' + D.a + '_' + D.b + '.pdf', pdf.output('blob'));
  }

  /* ---------------- Claude monthly review ---------------- */
  async function aiReview() {
    const out = $('#aiOut'); if (!out) return;
    if (!caps.sample) { out.textContent = 'التحليل بـ Claude مش متاح في العرض ده.'; return; }
    const s = S(), C = F.compute(s), t0 = F.today(), m0 = F.monthStart(t0), pm = F.addMonths(m0, -1);
    const cur = F.flow(s, m0, t0), prev = F.flow(s, pm, F.monthEnd(pm)), B = F.budget(s, t0), rem = F.reminders(s, C, 30).filter((r) => r.kind !== 'review');
    const data = { today: t0, currency: s.settings.currency || 'EGP', thisMonthSoFar: { income: cur.income, expense: cur.expense, byCategory: Object.fromEntries(Object.entries(cur.cats).map(([k, v]) => [F.catName(s, k), v])) }, lastMonth: { income: prev.income, expense: prev.expense, byCategory: Object.fromEntries(Object.entries(prev.cats).map(([k, v]) => [F.catName(s, k), v])) }, budget: B.total ? { limit: B.total, spent: B.spent } : null, balances: { available: C.available, savings: C.saved, receivable: C.receivable, payable: C.payable, assets: C.assets, netWorth: C.netWorth }, upcoming30days: rem.map((r) => ({ what: r.title, date: r.date, amount: r.amount })), transactionsRecorded: s.tx.length };
    out.textContent = 'بيفكر…';
    try {
      await caps.sample('أنت مستشار مالي شخصي بتتكلم مصري بسيط. حلّل البيانات دي بس — متخمنش ومتفترضش عمليات مش موجودة، ولو البيانات قليلة قول كده. اكتب: 1) ملخص الشهر في سطرين، 2) 3 ملاحظات بأرقام من البيانات، 3) 3 خطوات عملية للشهر الجاي. نص عادي من غير Markdown، أقل من 180 كلمة. لا تقدم نصائح استثمار محددة.\nالبيانات:\n' + JSON.stringify(data), { modelTier: 'default', onText: ({ text }) => { out.textContent = text; } });
    } catch (e) { out.textContent = e && e.code === 'rate_limited' ? 'استنى شوية وجرب تاني' : 'التحليل موقفش — جرب تاني'; }
  }

  /* ---------------- sample data ---------------- */
  async function loadSample() {
    if (!(await ask('بيانات تجريبية', 'هضيف حسابات وعمليات تجريبية لآخر 3 شهور عشان تشوف التطبيق شغال. كلها متعلّمة وتقدر تمسحها بزرار واحد.', 'ضيفها'))) return;
    toast('بيضيف البيانات التجريبية…');
    const t0 = F.today(), start = F.addMonths(F.monthStart(t0), -2), X = { sample: true };
    const acc = async (o) => Store.put('accounts', Object.assign({ created: start }, o, X));
    const cash = await acc({ name: 'كاش (تجريبي)', type: 'cash', opening: 2500, isDefault: !S().accounts.some((a) => a.isDefault) });
    const bank = await acc({ name: 'البنك الأهلي (تجريبي)', type: 'bank', opening: 18000 });
    const voda = await acc({ name: 'فودافون كاش (تجريبي)', type: 'wallet', opening: 900 });
    const mo = await Store.put('debts', Object.assign({ kind: 'receivable', person: 'محمد (تجريبي)', due: F.addDays(t0, 5), created: start, opening: 0, notes: '' }, X));
    const valu = await Store.put('debts', Object.assign({ kind: 'payable', person: 'قسط الموبايل (تجريبي)', due: F.addDays(t0, 9), created: start, opening: 9000, notes: 'تقسيط 6 شهور', installments: [0, 1, 2, 3, 4, 5].map((i) => ({ date: F.addMonths(F.addDays(start, 9), i), amount: 1500, paid: F.addMonths(F.addDays(start, 9), i) < t0 })) }, X));
    const em = await Store.put('goals', Object.assign({ name: 'صندوق طوارئ (تجريبي)', target: 30000, date: F.addMonths(t0, 10), monthly: 1500, day: 2, created: start, opening: 5000 }, X));
    await Store.put('goals', Object.assign({ name: 'لابتوب جديد (تجريبي)', target: 45000, date: F.addMonths(t0, 6), monthly: 3000, created: start, opening: 0 }, X));
    await Store.put('assets', Object.assign({ name: 'دهب 21 — 15 جرام (تجريبي)', type: 'gold', price: 52000, value: 61000, date: F.addMonths(t0, -10) }, X));
    await Store.put('assets', Object.assign({ name: 'لابتوب وشاشة (تجريبي)', type: 'electronics', price: 38000, value: 26000, date: F.addMonths(t0, -14) }, X));
    await Store.put('bills', Object.assign({ kind: 'expense', name: 'إيجار الشقة (تجريبي)', amount: 4500, cat: 'housing', account: bank.id, freq: 'monthly', nextDue: F.addDays(t0, 6), active: true }, X));
    await Store.put('bills', Object.assign({ kind: 'expense', name: 'نت البيت (تجريبي)', amount: 550, cat: 'telecom', account: voda.id, freq: 'monthly', nextDue: F.addDays(t0, 2), active: true }, X));
    await Store.put('bills', Object.assign({ kind: 'expense', name: 'Adobe (تجريبي)', amount: 1100, cat: 'subs', account: bank.id, freq: 'monthly', nextDue: F.addDays(t0, 12), active: true }, X));
    await Store.put('plans', Object.assign({ title: 'صيانة التكييف (تجريبي)', amount: 1200, date: F.addDays(t0, 20), cat: 'maintenance', priority: 'mid' }, X));
    await Store.put('plans', Object.assign({ title: 'هدايا رمضان (تجريبي)', amount: 3000, date: F.addMonths(t0, 2), cat: 'family', priority: 'high' }, X));
    if (!(S().settings.budget || {}).total) await Store.saveSettings({ budget: { total: 14000, warnAt: 0.8, cats: { food: 4000, transport: 1600, shopping: 2000, fun: 1200 } } });
    const tx = []; let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const add = (o) => tx.push(Object.assign({ id: F.uid('t'), time: F.pad(9 + Math.floor(rnd() * 12)) + ':' + F.pad(Math.floor(rnd() * 60)), src: 'form' }, o, X));
    const daily = [['food', 'فطار', 60, 140], ['food', 'غدا', 120, 260], ['transport', 'أوبر', 45, 130], ['food', 'قهوة', 35, 80]];
    for (let d = start; d <= t0; d = F.addDays(d, 1)) {
      const dom = Number(d.slice(8));
      if (dom === 1) add({ type: 'income', amount: 16000, date: d, cat: 'salary', to: bank.id, note: 'المرتب' });
      if (dom === 3 || dom === 17) add({ type: 'transfer', amount: 4000, fee: 0, date: d, from: bank.id, to: cash.id, note: 'سحب من المكنة' });
      if (dom === 4) add({ type: 'goal_in', amount: 1500, date: d, from: bank.id, goalId: em.id, note: '' });
      if (dom === 6) add({ type: 'expense', amount: 4500, date: d, cat: 'housing', from: bank.id, note: 'إيجار الشقة' });
      if (dom === 9) add({ type: 'repay', amount: 1500, date: d, from: bank.id, debtId: valu.id, note: 'قسط الموبايل' });
      if (dom === 15 || dom === 26) add({ type: 'income', amount: [3500, 5200, 2800][Math.floor(rnd() * 3)], date: d, cat: 'freelance', to: voda.id, note: ['تصميم لوجو', 'بوسترات سوشيال', 'هوية بصرية'][Math.floor(rnd() * 3)] });
      for (const [c, n, a, b] of daily) if (rnd() < 0.55) add({ type: 'expense', amount: Math.round(a + rnd() * (b - a)), date: d, cat: c, from: rnd() < 0.7 ? cash.id : voda.id, note: n });
      if (rnd() < 0.12) add({ type: 'expense', amount: Math.round(300 + rnd() * 1400), date: d, cat: ['shopping', 'fun', 'health', 'family'][Math.floor(rnd() * 4)], from: bank.id, note: ['هدوم', 'خروجة', 'صيدلية', 'طلبات البيت'][Math.floor(rnd() * 4)] });
      if (dom === 20) add({ type: 'expense', amount: Math.round(480 + rnd() * 300), date: d, cat: 'bills', from: voda.id, note: 'كهربا' });
    }
    add({ type: 'lend', amount: 2000, date: F.addDays(start, 12), from: cash.id, debtId: mo.id, note: 'سلفة لمحمد' });
    add({ type: 'collect', amount: 800, date: F.addDays(start, 40), to: cash.id, debtId: mo.id, note: 'رجّع جزء' });
    await Store.putTxBatch(tx.filter((t) => t.date <= t0));
    toast('اتضافت البيانات التجريبية ✓'); go('home');
  }
  async function clearSample() {
    const s = S(); const n = ['accounts', 'debts', 'goals', 'assets', 'bills', 'plans', 'reminders'].reduce((x, k) => x + s[k].filter((i) => i.sample).length, 0) + s.tx.filter((t) => t.sample).length;
    if (!n) { toast('مفيش بيانات تجريبية'); return; }
    if (!(await ask('مسح التجريبي', 'هيتمسح ' + n + ' عنصر تجريبي بس، وبياناتك الحقيقية زي ما هي.', 'امسح', true))) return;
    await Store.removeTxBatch(s.tx.filter((t) => t.sample).map((t) => t.id));
    for (const k of ['accounts', 'debts', 'goals', 'assets', 'bills', 'plans', 'reminders']) for (const i of s[k].filter((x) => x.sample)) await Store.remove(k, i.id);
    toast('اتمسح التجريبي ✓');
  }
  async function wipe() {
    if (!(await ask('امسح كل حاجة', 'كل الحسابات والعمليات والديون والأهداف هتتمسح نهائياً ومش هتقدر ترجعها إلا من نسخة احتياطية.', 'امسح كل حاجة', true))) return;
    if (!(await ask('متأكد؟', 'آخر تأكيد — مفيش رجوع.', 'أيوه امسح', true))) return;
    await Store.replaceAll({ settings: { theme: S().settings.theme, name: S().settings.name, currency: S().settings.currency }, tx: [] }); toast('اتمسح كل حاجة');
  }

  /* ---------------- filters wiring ---------------- */
  let qTimer;
  function mountTxFilters() {
    const f = V.txState; const on = (id, k, ev) => { const el = $('#' + id); if (el) el.addEventListener(ev || 'change', () => { f[k] = el.value; if (ev === 'input') { clearTimeout(qTimer); qTimer = setTimeout(renderNow, 220); } else renderNow(); }); };
    on('txQ', 'q', 'input'); on('txType', 'type'); on('txCat', 'cat'); on('txAcc', 'acc'); on('txSort', 'sort'); on('txFrom', 'from'); on('txTo', 'to');
  }
  function mountRepDates() { const a = $('#repFrom'), b = $('#repTo'); if (a) a.onchange = () => { V.rep.from = a.value; renderNow(); }; if (b) b.onchange = () => { V.rep.to = b.value; renderNow(); }; }
  const shiftRef = (ref, p, d) => d === 0 ? F.today() : p === 'day' ? F.addDays(ref, d) : p === 'week' ? F.addDays(ref, 7 * d) : p === 'year' ? F.addMonths(ref, 12 * d) : F.addMonths(ref, d);

  /* ---------------- action dispatcher ---------------- */
  const ACT = {
    go: (e) => { location.hash = e.dataset.to; },
    quick: () => quickSheet(),
    newTx: (e) => txEditor({ type: e.dataset.type || 'expense' }),
    editTx: (e) => { const t = S().tx.find((x) => x.id === e.dataset.id); if (t) txEditor(t); },
    toggleHide: async () => { await Store.saveSettings({ hide: !S().settings.hide }); },
    setupAccounts: () => setupAccounts(), editAcc: (e) => accEditor(S().accounts.find((a) => a.id === e.dataset.id)), accDetail: (e) => accDetail(e.dataset.id),
    newDebt: (e) => newDebt(e.dataset.kind), debtDetail: (e) => debtDetail(e.dataset.id), debtTab: (e) => { V.debtTab = e.dataset.k; renderNow(); },
    editGoal: (e) => goalEditor(S().goals.find((g) => g.id === e.dataset.id)), goalDetail: (e) => goalDetail(e.dataset.id),
    editAsset: (e) => assetEditor(S().assets.find((a) => a.id === e.dataset.id)),
    editBill: (e) => billEditor(S().bills.find((b) => b.id === e.dataset.id)), payBill: (e) => payBill(e.dataset.id), payDue: () => payDue(),
    editPlan: (e) => planEditor(S().plans.find((p) => p.id === e.dataset.id)),
    editRem: (e) => remEditor(S().reminders.find((r) => r.id === e.dataset.id)),
    openRem: (e) => { const k = e.dataset.kind, id = e.dataset.id; if (k === 'collect' || k === 'repay' || k === 'installment') debtDetail(id); else if (k === 'bill') { const b = S().bills.find((x) => x.id === id); if (b) payBillSheet(b); } else if (k === 'plan') planEditor(S().plans.find((p) => p.id === id)); else if (k === 'goal') goalDetail(id); else if (k === 'custom') remEditor(S().reminders.find((r) => r.id === id)); else if (k === 'budget') location.hash = 'budget'; else if (k === 'review') location.hash = 'insights'; },
    editBudget: () => budgetEditor(), budShift: (e) => { V.budgetRef = F.addMonths(V.budgetRef, +e.dataset.d); renderNow(); },
    txPeriod: (e) => { V.txState.period = e.dataset.p; V.txState.ref = F.today(); renderNow(); }, txShift: (e) => { V.txState.ref = shiftRef(V.txState.ref, V.txState.period, +e.dataset.d); renderNow(); },
    repPeriod: (e) => { V.rep.period = e.dataset.p; V.rep.ref = F.today(); renderNow(); }, repShift: (e) => { V.rep.ref = shiftRef(V.rep.ref, V.rep.period, +e.dataset.d); renderNow(); },
    calMode: (e) => { V.cal.mode = e.dataset.m; renderNow(); }, calShift: (e) => { const d = +e.dataset.d; V.cal.ref = d === 0 ? F.today() : V.cal.mode === 'month' ? F.addMonths(V.cal.ref, d) : F.addDays(V.cal.ref, 7 * d); if (d === 0) V.cal.sel = F.today(); renderNow(); }, calSel: (e) => { V.cal.sel = e.dataset.d; renderNow(); },
    exportXlsx: () => exportXlsx(false), exportXlsxAll: () => exportXlsx(true), exportPdf: () => exportPdf(),
    backup: () => saveFile('فلوسي-نسخة-' + F.today() + '.json', JSON.stringify(Store.exportAll(), null, 1)),
    setPin: () => setPin(), removePin: async () => { if (await ask('شيل القفل', 'التطبيق هيفتح من غير رقم سري.', 'شيله')) { await Store.saveSettings({ pinHash: '', pinSalt: '' }); toast('اتشال القفل'); } },
    loadSample: () => loadSample(), clearSample: () => clearSample(), wipe: () => wipe(),
    newCat: () => catEditor(), editCat: (e) => catEditor(e.dataset.id), aiReview: () => aiReview()
  };
  function payBillSheet(b) {
    sheet(sheetHead(b.name, U.left(F.daysBetween(F.today(), b.nextDue)) + ' · ' + U.plain(b.amount)) + '<div class="acts"><button class="btn pri" id="pb1">' + icon('check') + (b.kind === 'income' ? 'استلمته' : 'ادفعه دلوقتي') + '</button><button class="btn" id="pb2">تعديل</button><button class="btn ghost" id="pb3">تخطى المرة دي</button></div>', (el, close) => {
      $('#pb1', el).onclick = () => { close(); payBill(b.id); }; $('#pb2', el).onclick = () => { close(); billEditor(b); };
      $('#pb3', el).onclick = async () => { close(); await Store.put('bills', Object.assign({}, b, { nextDue: F.nextByFreq(b.nextDue, b.freq) })); toast('اتنقل للدورة الجاية'); };
    });
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    if ($('#sheet').contains(el) && !el.closest('#sheetBody [data-act]')) return;
    const fn = ACT[el.dataset.act]; if (!fn) return; e.preventDefault(); fn(el);
  });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.li[data-act]')) { e.preventDefault(); e.target.click(); } });
  $('#bell').onclick = () => { location.hash = 'reminders'; };
  $('#themeBtn').onclick = async () => { const cur = S().settings.theme || 'dark'; const dark = cur === 'dark' || (cur === 'system' && !matchMedia('(prefers-color-scheme: light)').matches); await Store.saveSettings({ theme: dark ? 'light' : 'dark' }); applyTheme(); };

  /* recurring auto-entries once data is confirmed */
  let autoRan = false;
  async function runAuto() {
    if (autoRan || !Store.confirmed) return; autoRan = true;
    const { tx, bills } = F.autoBillTx(S()); if (!tx.length && !bills.length) return;
    if (tx.length) await Store.putTxBatch(tx);
    for (const b of bills) await Store.put('bills', b);
    if (tx.length) toast('اتسجل ' + tx.length + ' التزام تلقائي');
  }

  /* Outside Claude (installed web app): the browser's own speech recognition and plain downloads. */
  function webSpeech() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
    let rec = null; const P = [], Fi = [], St = [];
    const emit = (arr, v) => arr.forEach((f) => { try { f(v); } catch (e) { } });
    return {
      onPartial: (f) => P.push(f), onFinal: (f) => Fi.push(f), onState: (f) => St.push(f),
      start() {
        return new Promise((res, rej) => {
          rec = new R(); rec.lang = 'ar-EG'; rec.interimResults = true; rec.continuous = true; let user = false;
          rec.onstart = () => { emit(St, { state: 'listening' }); res(); };
          rec.onresult = (e) => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) emit(Fi, { text: r[0].transcript }); else interim += r[0].transcript; } if (interim) emit(P, { text: interim }); };
          rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') rej({ code: 'not_granted' }); };
          rec.onend = () => emit(St, { state: 'idle', reason: user ? 'viewer_stopped' : 'stopped' });
          rec._stop = () => { user = true; rec.stop(); };
          try { rec.start(); } catch (err) { rej(err); }
        });
      },
      stop() { return new Promise((r) => { if (!rec) return r(); const old = rec.onend; rec.onend = () => { old && old(); r(); }; rec._stop(); }); }
    };
  }
  const standalone = !(window.claude && window.claude.use);
  if (standalone) {
    caps.dictation = webSpeech();
    caps.downloads = { save: ({ filename, data }) => new Promise((res) => { const blob = data instanceof Blob ? data : new Blob([data], { type: /\.json$/.test(filename) ? 'application/json' : 'application/octet-stream' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); res({ status: 'saved' }); }) };
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  }

  /* "Install app" button where the browser offers it (Android Chrome, desktop Chrome/Edge) */
  let installEvt = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; const b = $('#installBtn'); if (b) b.hidden = false; });
  addEventListener('appinstalled', () => { installEvt = null; const b = $('#installBtn'); if (b) b.hidden = true; toast('اتثبت التطبيق ✓'); });
  { const b = $('#installBtn'); if (b) b.onclick = async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { } installEvt = null; b.hidden = true; }; }

  /* ---------------- boot ---------------- */
  Store.on((why) => {
    if (why === 'settings') applyTheme();
    if (Store.ready) { $('#boot').classList.add('gone'); render(); }
    if (Store.ready) checkLock();
    if (Store.confirmed) runAuto();
  });
  const hot = window.claude && window.claude.hot;
  function start(prev) {
    const h = location.hash.slice(1); route = ROUTES.has(h) ? h : (prev && prev.route) || 'home'; draftText = (prev && prev.draft) || '';
    if (hot && hot.snapshot) hot.snapshot(() => ({ route, draft: draftText }));
    applyTheme(); Store.init();
    setTimeout(() => { if (!Store.ready) { $('#boot p').textContent = 'التحميل واخد وقت… اتأكد من النت'; } }, 10000);
    if (window.claude && window.claude.use) {
      for (const k of Object.keys(caps)) window.claude.use(k).then((v) => { caps[k] = v; if (k === 'dictation' && route === 'home' && Store.ready) renderNow(); }).catch(() => { });
    }
  }
  if (hot && hot.ready) hot.ready(start); else start(window.claude && window.claude.hot && window.claude.hot.data);
}
