/* Ahmed Khalaf — Finance · views (one function per section). Actions use data-act="name" data-id="…" and are handled in app.js. */
(function (G) {
  'use strict';
  const F = G.FIN, U = G.UI, St = G.Store;
  const { esc, money, icon, dateAr } = U;
  const V = {};
  const S = () => St.S;
  const accName = (id) => { const a = S().accounts.find((x) => x.id === id); return a ? a.name : (id ? 'حساب محذوف' : ''); };
  V.accName = accName;
  const debt = (id) => S().debts.find((d) => d.id === id);
  const goal = (id) => S().goals.find((g) => g.id === id);

  /* ---------- transaction row ---------- */
  const SIGN = { income: 1, collect: 1, borrow: 1, goal_out: 1, expense: -1, lend: -1, repay: -1, goal_in: -1, transfer: 0, adjust: 0 };
  function txTitle(t) {
    const T = F.TYPES[t.type] || {};
    if (t.type === 'expense' || t.type === 'income') return t.note || F.catName(S(), t.cat);
    if (T.debt) { const d = debt(t.debtId); return T.ar + (d ? (t.type === 'lend' ? ' لـ ' : t.type === 'repay' ? ' لـ ' : ' من ') + d.person : ''); }
    if (T.goal) { const g = goal(t.goalId); return T.ar + (g ? ' — ' + g.name : ''); }
    if (t.type === 'transfer') return 'تحويل ' + accName(t.from) + ' ← ' + accName(t.to);
    return t.note || T.ar;
  }
  function txRow(t, o) {
    const sg = t.type === 'adjust' ? Math.sign(F.num(t.amount)) : SIGN[t.type];
    const ic = (t.type === 'expense' || t.type === 'income') ? (U.CAT_ICON[t.cat] || 'coin') : U.TX_ICON[t.type];
    const col = (t.type === 'expense' || t.type === 'income') ? U.catColor(t.cat) : sg > 0 ? 'var(--ok)' : sg < 0 ? 'var(--bad)' : 'var(--or2)';
    const accTxt = t.type === 'transfer' ? '' : accName(t.from || t.to);
    const sub = [F.TYPES[t.type] && (t.type === 'expense' || t.type === 'income') ? F.catName(S(), t.cat) : '', accTxt, o && o.noDate ? '' : dateAr(t.date)].filter(Boolean).map(esc).join(' · ');
    return '<div class="li" data-act="editTx" data-id="' + esc(t.id) + '" role="button" tabindex="0"><span class="ico" style="color:' + col + '">' + icon(ic) + '</span><div class="t"><b>' + esc(txTitle(t)) + '</b><small>' + sub + (t.att && t.att.length ? ' · ' + icon('clip') : '') + (t.src === 'voice' ? ' · 🎙' : '') + '</small></div><div class="a ' + (sg > 0 ? 'pos' : sg < 0 ? '' : 'acc') + '">' + money(Math.abs(F.num(t.amount)), { sign: false }).replace('<span class="n">', '<span class="n">' + (sg > 0 ? '+' : sg < 0 ? '−' : '')) + '</div></div>';
  }
  V.txRow = txRow; V.txTitle = txTitle;

  const emptyBox = (ic, text, btn) => '<div class="empty">' + icon(ic) + '<p>' + text + '</p>' + (btn || '') + '</div>';

  /* ---------- HOME ---------- */
  V.home = function () {
    const s = S(), C = F.compute(s), t0 = F.today(), m0 = F.monthStart(t0);
    const fl = F.flow(s, m0, F.monthEnd(t0));
    const rem = F.reminders(s, C, 14).filter((r) => r.kind !== 'review').slice(0, 6);
    const recent = s.tx.slice(0, 8);
    const name = (s.settings.name || 'أحمد').split(' ')[0];
    const hr = new Date().getHours(); const hi = hr < 12 ? 'صباح الخير' : 'مساء الخير';
    const tiles = [
      ['cash', 'الكاش', C.byType.cash], ['bank', 'البنوك', C.byType.bank + (C.byType.card || 0)], ['phone', 'المحافظ الإلكترونية', C.byType.wallet + (C.byType.other || 0)],
      ['in', 'فلوس ليك', C.receivable, 'debts'], ['out', 'فلوس عليك', C.payable, 'debts'], ['target', 'المدخرات', C.saved, 'goals'],
      ['coin', 'دخل الشهر', fl.income, 'tx'], ['chart', 'مصاريف الشهر', fl.expense, 'tx']
    ];
    const upcoming = rem.length ? '<div class="list">' + rem.map((r) => '<div class="li" data-act="openRem" data-kind="' + r.kind + '" data-id="' + esc(r.ref) + '"><span class="ico" style="color:' + (r.late ? 'var(--bad)' : r.kind === 'collect' ? 'var(--ok)' : 'var(--or2)') + '">' + icon(r.kind === 'collect' ? 'in' : r.kind === 'budget' ? 'alert' : r.kind === 'goal' ? 'target' : 'clock') + '</span><div class="t"><b>' + esc(r.title) + '</b><small class="' + (r.late ? 'neg' : '') + '">' + U.left(r.left) + ' · ' + dateAr(r.date) + '</small></div><div class="a">' + (r.amount ? money(r.amount) : '') + '</div></div>').join('') + '</div>' : emptyBox('check', 'مفيش مدفوعات قريبة خلال أسبوعين');
    return `
<style>
.hero{position:relative;overflow:hidden;border-radius:26px;padding:22px;background:radial-gradient(120% 140% at 100% 0%,rgba(255,107,10,.30),transparent 55%),radial-gradient(80% 120% at 0% 100%,rgba(255,154,61,.10),transparent 60%),var(--card);border:1px solid rgba(255,107,10,.22)}
.hero .wm{position:absolute;inset-inline-start:-30px;bottom:-60px;width:250px;opacity:.07;pointer-events:none}
.hero .nw{font:800 clamp(34px,7vw,56px)/1.05 Mont,Expo;letter-spacing:-1px;margin:6px 0 4px}
.hero .nw small{font-size:.38em;color:var(--mut);font-weight:600;letter-spacing:0}
.hero .lbl{color:var(--mut);font-size:14px;display:flex;align-items:center;gap:8px}
.hero .meta{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:6px;font-size:14px;color:var(--mut)}
.hero .meta b{color:var(--ink);font-weight:700}
.qa{margin-top:18px;background:color-mix(in srgb,var(--bg) 70%,transparent);border:1px solid var(--line2);border-radius:20px;padding:10px;display:flex;gap:8px;align-items:flex-end}
.qa textarea{min-height:52px;height:52px;max-height:160px;border:0;background:transparent;padding:12px 8px;resize:none;font-size:16px}
.qa textarea:focus{outline:none}
.qa .mic{width:52px;height:52px;flex:none;border-radius:16px;border:1px solid var(--line2);background:var(--card2);display:grid;place-items:center;cursor:pointer;color:var(--ink)}
.qa .mic.rec{background:var(--bad);color:#fff;border-color:transparent;animation:pulse 1.2s infinite}
.qa .go{width:52px;height:52px;flex:none;border-radius:16px;border:0;background:linear-gradient(135deg,var(--or),var(--or2));color:#140a02;display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 20px var(--glow)}
.qa svg{width:22px;height:22px}
.qhint{font-size:12.5px;color:var(--mut2);margin:8px 6px 0}
.tile{cursor:pointer;transition:transform .15s,border-color .15s}.tile:hover{transform:translateY(-2px);border-color:var(--line2)}
.tile .row span:first-child{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:var(--card2);color:var(--or2)}
.tile svg{width:18px;height:18px}
.quick{display:flex;gap:8px;overflow-x:auto;padding:2px 0 4px;margin:14px 0 4px;scrollbar-width:none}
.quick .btn{flex:none}
.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}@media(min-width:760px){.tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}
.two{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));margin-top:12px}
</style>
<section class="hero">
  <img class="wm" src="img/logo.png" alt="">
  <div class="row between"><div class="lbl">${hi} يا ${esc(name)} <span class="dots"><i></i><i></i><i></i></span></div><button class="btn sm ghost" data-act="toggleHide" aria-label="إخفاء الأرقام">${icon('eye')}</button></div>
  <div class="lbl" style="margin-top:12px">صافي ثروتك</div>
  <div class="nw">${money(C.netWorth)}</div>
  <div class="meta"><span>المتاح في إيدك: <b>${money(C.available)}</b></span><span>الأصول: <b>${money(C.assets)}</b></span><span>الالتزامات: <b>${money(C.payable)}</b></span></div>
  <form class="qa" id="qaForm" autocomplete="off">
    <textarea id="qaText" rows="1" placeholder="اكتب أو قول اللي صرفته… «فطار 85 ومواصلات 40»"></textarea>
    <button type="button" class="mic" id="qaMic" aria-label="سجّل بصوتك">${icon('mic')}</button>
    <button type="submit" class="go" aria-label="حلّل وسجّل">${icon('send')}</button>
  </form>
  <p class="qhint" id="qaHint">اكتب أو اتكلم براحتك — هسجّلها على طول</p>
</section>
<div class="quick">
  <button class="btn" data-act="newTx" data-type="expense">${icon('out')}مصروف</button>
  <button class="btn" data-act="newTx" data-type="income">${icon('in')}دخل</button>
  <button class="btn" data-act="newTx" data-type="transfer">${icon('swap')}تحويل</button>
  <button class="btn" data-act="newDebt" data-kind="receivable">${icon('debt')}سلّفت حد</button>
  <button class="btn" data-act="newDebt" data-kind="payable">${icon('debt')}استلفت</button>
  <button class="btn" data-act="payDue">${icon('check')}دفع التزام</button>
</div>
<div class="grid tiles">${tiles.map(([ic, l, v, go]) => `<div class="card tile kpi" data-act="go" data-to="${go || 'accounts'}"><div class="row"><span>${icon(ic)}</span><span>${l}</span></div><b>${money(v)}</b></div>`).join('')}</div>
<div class="two">
  <div class="card"><div class="row between"><h2>المدفوعات والمواعيد الجاية</h2><a class="btn sm ghost" href="#reminders">الكل</a></div>${upcoming}</div>
  <div class="card"><div class="row between"><h2>آخر العمليات</h2><a class="btn sm ghost" href="#tx">الكل</a></div>${recent.length ? '<div class="list">' + recent.map((t) => txRow(t)).join('') + '</div>' : emptyBox('list', 'لسه مفيش عمليات — سجّل أول مصروف من فوق')}</div>
</div>
<div class="two">
  <div class="card"><h2>الدخل مقابل المصاريف</h2><p class="sub">آخر 6 شهور</p><div class="chart"><canvas id="chIE"></canvas></div></div>
  <div class="card"><h2>توزيع مصاريف ${U.MONTHS[new Date().getMonth()]}</h2><p class="sub">${Object.keys(fl.cats).length ? 'حسب التصنيف' : 'لسه مفيش مصاريف الشهر ده'}</p><div class="chart"><canvas id="chCat"></canvas></div></div>
  <div class="card"><h2>صافي الثروة عبر الوقت</h2><p class="sub">في آخر كل شهر</p><div class="chart"><canvas id="chNW"></canvas></div></div>
  <div class="card"><h2>نمو المدخرات</h2><p class="sub">رصيد أهداف الادخار</p><div class="chart"><canvas id="chSav"></canvas></div></div>
</div>`;
  };
  V.homeCharts = function () {
    const s = S(); const ser = F.series(s, 6); const labels = ser.map((x) => U.MONTHS[F.parseD(x.month).getMonth()]);
    U.chart('chIE', { type: 'bar', data: { labels, datasets: [{ label: 'دخل', data: ser.map((x) => x.income), backgroundColor: '#3ddc97', borderRadius: 6 }, { label: 'مصاريف', data: ser.map((x) => x.expense), backgroundColor: '#ff6b0a', borderRadius: 6 }] } });
    const fl = F.flow(s, F.monthStart(F.today()), F.monthEnd(F.today())); const cats = Object.entries(fl.cats).sort((a, b) => b[1] - a[1]);
    U.chart('chCat', { type: 'doughnut', data: { labels: cats.map(([c]) => F.catName(s, c)), datasets: [{ data: cats.map(([, v]) => v), backgroundColor: cats.map(([c]) => U.catColor(c)), borderWidth: 0 }] }, options: { cutout: '66%', plugins: { legend: { position: 'bottom' } } } });
    U.chart('chNW', { type: 'line', data: { labels, datasets: [{ label: 'صافي الثروة', data: ser.map((x) => x.netWorth), borderColor: '#ff6b0a', backgroundColor: 'rgba(255,107,10,.14)', fill: true, tension: .35, pointRadius: 3 }] }, options: { plugins: { legend: { display: false } } } });
    U.chart('chSav', { type: 'line', data: { labels, datasets: [{ label: 'المدخرات', data: ser.map((x) => x.saved), borderColor: '#00aeef', backgroundColor: 'rgba(0,174,239,.12)', fill: true, tension: .35, pointRadius: 3 }] }, options: { plugins: { legend: { display: false } } } });
  };

  /* ---------- TRANSACTIONS ---------- */
  V.txState = { q: '', type: '', cat: '', acc: '', from: '', to: '', period: 'month', sort: 'date', ref: F.today() };
  function periodRange(p, ref) {
    const t = ref || F.today();
    if (p === 'day') return [t, t];
    if (p === 'week') { const a = F.weekStart(t); return [a, F.addDays(a, 6)]; }
    if (p === 'month') return [F.monthStart(t), F.monthEnd(t)];
    if (p === 'year') return [t.slice(0, 4) + '-01-01', t.slice(0, 4) + '-12-31'];
    return ['0000-01-01', '9999-12-31'];
  }
  V.periodRange = periodRange;
  function periodLabel(p, ref) {
    const [a, b] = periodRange(p, ref);
    if (p === 'day') return dateAr(a, { day: true });
    if (p === 'week') return dateAr(a) + ' – ' + dateAr(b);
    if (p === 'month') return U.monthAr(a);
    if (p === 'year') return a.slice(0, 4);
    return 'كل الفترات';
  }
  V.filteredTx = function () {
    const s = S(), f = V.txState; let [a, b] = periodRange(f.period, f.ref);
    if (f.period === 'custom') { a = f.from || '0000-01-01'; b = f.to || '9999-12-31'; }
    const q = G.PARSE.norm(f.q).toLowerCase();
    let list = s.tx.filter((t) => t.date >= a && t.date <= b && (!f.type || t.type === f.type) && (!f.cat || t.cat === f.cat) && (!f.acc || t.from === f.acc || t.to === f.acc));
    if (q) list = list.filter((t) => G.PARSE.norm([t.note, txTitle(t), F.catName(s, t.cat), accName(t.from), accName(t.to), (debt(t.debtId) || {}).person, String(t.amount), t.id].join(' ')).toLowerCase().includes(q));
    if (f.sort === 'amount') list = list.slice().sort((x, y) => Math.abs(y.amount) - Math.abs(x.amount));
    if (f.sort === 'old') list = list.slice().reverse();
    return { list, a, b };
  };
  V.tx = function () {
    const s = S(), f = V.txState; const { list, a, b } = V.filteredTx();
    const fl = { income: 0, expense: 0 }; for (const t of list) { if (t.type === 'income') fl.income += Math.abs(t.amount); if (t.type === 'expense') fl.expense += Math.abs(t.amount); }
    const days = Math.max(1, Math.min(F.daysBetween(a < '1000' ? (s.tx[s.tx.length - 1] || {}).date || F.today() : a, b > F.today() ? F.today() : b) + 1, 3660));
    let body = '';
    if (!list.length) body = emptyBox('search', s.tx.length ? 'مفيش عمليات مطابقة للفلتر' : 'لسه مفيش عمليات', '<button class="btn pri" data-act="newTx" data-type="expense">' + icon('plus') + 'سجّل عملية</button>');
    else if (f.sort === 'date' || f.sort === 'old') {
      const groups = {}; for (const t of list) (groups[t.date] = groups[t.date] || []).push(t);
      body = Object.entries(groups).map(([d, ts]) => { const out = ts.filter((t) => t.type === 'expense').reduce((x, t) => x + Math.abs(t.amount), 0); return '<div class="sec" style="margin-top:12px"><div class="row between small mut" style="padding:0 4px"><b style="color:var(--ink)">' + dateAr(d, { day: true }) + '</b>' + (out ? '<span>صرفت ' + money(out) + '</span>' : '') + '</div><div class="list">' + ts.map((t) => txRow(t, { noDate: true })).join('') + '</div></div>'; }).join('');
    } else body = '<div class="list">' + list.map((t) => txRow(t)).join('') + '</div>';
    const opt = (arr, v) => arr.map(([k, n]) => '<option value="' + esc(k) + '"' + (k === v ? ' selected' : '') + '>' + esc(n) + '</option>').join('');
    const allCats = F.cats(s, 'expense').concat(F.cats(s, 'income')).map((c) => [c.id, c.name]);
    return `
<div class="head"><div><h1>العمليات</h1><p class="sub">${periodLabel(f.period, f.ref)} · ${list.length} عملية</p></div><div class="row wrap"><button class="btn pri" data-act="newTx" data-type="expense">${icon('plus')}عملية جديدة</button></div></div>
<div class="card" style="padding:12px">
  <div class="row wrap" style="gap:8px">
    <div class="seg" id="perSeg">${[['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر'], ['year', 'سنة'], ['all', 'الكل'], ['custom', 'مخصص']].map(([k, n]) => '<button data-act="txPeriod" data-p="' + k + '" class="' + (f.period === k ? 'on' : '') + '">' + n + '</button>').join('')}</div>
    ${['day', 'week', 'month', 'year'].includes(f.period) ? '<div class="row" style="gap:6px"><button class="btn sm" data-act="txShift" data-d="-1" aria-label="السابق">›</button><button class="btn sm" data-act="txShift" data-d="0">الحالي</button><button class="btn sm" data-act="txShift" data-d="1" aria-label="التالي">‹</button></div>' : ''}
  </div>
  <div class="fields" style="margin-top:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))">
    <label class="f full" style="grid-column:1/-1"><span>بحث</span><input id="txQ" type="search" placeholder="ابحث بالاسم، المبلغ، الشخص، الملاحظة…" value="${esc(f.q)}"></label>
    <label class="f"><span>النوع</span><select id="txType"><option value="">كل الأنواع</option>${opt(Object.entries(F.TYPES).map(([k, v]) => [k, v.ar]), f.type)}</select></label>
    <label class="f"><span>التصنيف</span><select id="txCat"><option value="">كل التصنيفات</option>${opt(allCats, f.cat)}</select></label>
    <label class="f"><span>الحساب</span><select id="txAcc"><option value="">كل الحسابات</option>${opt(s.accounts.map((x) => [x.id, x.name]), f.acc)}</select></label>
    <label class="f"><span>الترتيب</span><select id="txSort">${opt([['date', 'الأحدث'], ['old', 'الأقدم'], ['amount', 'الأكبر مبلغاً']], f.sort)}</select></label>
    ${f.period === 'custom' ? `<label class="f"><span>من</span><input id="txFrom" type="date" value="${esc(f.from)}"></label><label class="f"><span>إلى</span><input id="txTo" type="date" value="${esc(f.to)}"></label>` : ''}
  </div>
</div>
<div class="grid g4" style="margin-top:12px">
  <div class="card kpi"><span>دخل</span><b class="pos">${money(fl.income)}</b></div>
  <div class="card kpi"><span>مصاريف</span><b>${money(fl.expense)}</b></div>
  <div class="card kpi"><span>الصافي</span><b class="${fl.income - fl.expense >= 0 ? 'pos' : 'neg'}">${money(fl.income - fl.expense, { sign: true })}</b></div>
  <div class="card kpi"><span>متوسط الصرف اليومي</span><b>${money(fl.expense / days)}</b></div>
</div>
<div class="card" style="margin-top:12px">${body}</div>`;
  };

  /* ---------- ACCOUNTS ---------- */
  V.accounts = function () {
    const s = S(), C = F.compute(s);
    const card = (a) => `<div class="card tile" data-act="accDetail" data-id="${esc(a.id)}" style="cursor:pointer"><div class="row between"><div class="row"><span class="ico" style="color:var(--or2)">${icon(U.ACC_ICON[a.type] || 'wallet')}</span><div><b>${esc(a.name)}</b><div class="tiny mut">${esc(F.ACC_TYPES[a.type] || '')}${a.isDefault ? ' · الافتراضي' : ''}</div></div></div></div><div style="font:700 24px Mont;margin-top:12px">${money(C.bal[a.id] || 0)}</div></div>`;
    return `
<div class="head"><div><h1>الكاش والبنوك والمحافظ</h1><p class="sub">إجمالي المتاح ${money(C.available)}</p></div><div class="row wrap"><button class="btn" data-act="newTx" data-type="transfer">${icon('swap')}تحويل بين حساباتك</button><button class="btn pri" data-act="editAcc">${icon('plus')}حساب جديد</button></div></div>
<div class="grid g4" style="margin-bottom:14px">
  <div class="card kpi"><span>كاش</span><b>${money(C.byType.cash)}</b></div><div class="card kpi"><span>بنوك وبطاقات</span><b>${money(C.byType.bank + (C.byType.card || 0))}</b></div>
  <div class="card kpi"><span>محافظ إلكترونية</span><b>${money(C.byType.wallet)}</b></div><div class="card kpi"><span>أخرى</span><b>${money(C.byType.other || 0)}</b></div>
</div>
${s.accounts.length ? '<div class="grid g3">' + s.accounts.map(card).join('') + '</div>' : emptyBox('wallet', 'ضيف حساباتك: الكاش، البنك، فودافون كاش…', '<button class="btn pri" data-act="setupAccounts">' + icon('plus') + 'ضيف الحسابات الأساسية</button>')}
<p class="note" style="margin-top:14px">التحويل بين حساباتك بيخصم من حساب ويضيف للتاني، ومش بيتحسب دخل ولا مصروف.</p>`;
  };

  /* ---------- DEBTS ---------- */
  V.debtTab = 'receivable';
  V.debts = function () {
    const s = S(), C = F.compute(s), kind = V.debtTab;
    const list = s.debts.filter((d) => d.kind === kind).sort((a, b) => (C.debts[b.id].remaining > 0) - (C.debts[a.id].remaining > 0) || String(a.due || '9').localeCompare(String(b.due || '9')));
    const st = { paid: ['ok', 'متسدد'], partial: ['warn', 'متسدد جزئياً'], unpaid: ['bad', 'لسه'] };
    const card = (d) => {
      const x = C.debts[d.id], p = x.total ? x.paid / x.total : 0, late = d.due && d.due < F.today() && x.remaining > 0;
      return `<div class="card tile" data-act="debtDetail" data-id="${esc(d.id)}"><div class="row between"><div class="row"><span class="ico" style="color:${kind === 'receivable' ? 'var(--ok)' : 'var(--bad)'}">${icon('user')}</span><div><b>${esc(d.person)}</b><div class="tiny mut">${d.due ? (late ? '<span class="neg">متأخر — كان ' + dateAr(d.due) + '</span>' : 'الميعاد ' + dateAr(d.due)) : 'من غير ميعاد'}</div></div></div><span class="chip ${st[x.status][0]}">${st[x.status][1]}</span></div>
      <div class="row between" style="margin-top:12px"><div><div class="tiny mut">الباقي</div><b style="font:700 22px Mont">${money(x.remaining)}</b></div><div style="text-align:end"><div class="tiny mut">من أصل</div><b>${money(x.total)}</b></div></div>
      <div class="bar ok" style="margin-top:10px"><i style="width:${Math.min(100, p * 100)}%"></i></div><div class="tiny mut" style="margin-top:6px">اتسدد ${money(x.paid)} · ${Math.round(p * 100)}%</div></div>`;
    };
    return `
<div class="head"><div><h1>الديون</h1><p class="sub">ليك ${money(C.receivable)} · عليك ${money(C.payable)}</p></div><button class="btn pri" data-act="newDebt" data-kind="${kind}">${icon('plus')}${kind === 'receivable' ? 'سلّفت حد' : 'دين عليا'}</button></div>
<div class="seg" style="margin-bottom:14px"><button data-act="debtTab" data-k="receivable" class="${kind === 'receivable' ? 'on' : ''}">فلوس ليا</button><button data-act="debtTab" data-k="payable" class="${kind === 'payable' ? 'on' : ''}">فلوس عليا</button></div>
${list.length ? '<div class="grid g3">' + list.map(card).join('') + '</div>' : emptyBox('debt', kind === 'receivable' ? 'محدش عليه فلوس ليك' : 'مفيش ديون عليك', '')}
<p class="note" style="margin-top:14px">${kind === 'receivable' ? 'لما تسلّف حد المبلغ بيتخصم من حسابك ويتسجل كفلوس ليك — مش مصروف. ولما يرجعهولك بيرجع لحسابك.' : 'لما تستلف المبلغ بيدخل حسابك ويتسجل كالتزام عليك — مش دخل. ولما تسدد بيتخصم وبيقل الدين.'}</p>`;
  };

  /* ---------- GOALS ---------- */
  V.goals = function () {
    const s = S(), C = F.compute(s), t0 = F.today();
    const card = (g) => {
      const saved = C.goals[g.id] || 0, target = F.num(g.target), p = target ? saved / target : 0, rem = Math.max(0, target - saved);
      const months = g.date ? Math.max(1, Math.ceil(F.daysBetween(t0, g.date) / 30.4)) : 0;
      const need = months && rem ? rem / months : 0;
      return `<div class="card tile" data-act="goalDetail" data-id="${esc(g.id)}"><div class="row between"><div class="row"><span class="ico" style="color:var(--c)">${icon('target')}</span><div><b>${esc(g.name)}</b><div class="tiny mut">${g.date ? 'الهدف ' + dateAr(g.date, { year: true }) : 'من غير ميعاد'}</div></div></div><b class="n" style="font-size:20px;color:${p >= 1 ? 'var(--ok)' : 'var(--or2)'}">${Math.min(999, Math.round(p * 100))}%</b></div>
      <div class="bar ${p >= 1 ? 'ok' : ''}" style="margin:14px 0 8px"><i style="width:${Math.min(100, p * 100)}%"></i></div>
      <div class="row between small"><span>متحوش ${money(saved)}</span><span class="mut">من ${money(target)}</span></div>
      <div class="row between tiny mut" style="margin-top:6px"><span>الباقي ${money(rem)}</span><span>${need ? 'محتاج ' + money(need) + ' في الشهر' : g.monthly ? 'بتحط ' + money(g.monthly) + ' شهرياً' : ''}</span></div></div>`;
    };
    return `
<div class="head"><div><h1>الادخار والأهداف</h1><p class="sub">إجمالي المتحوش ${money(C.saved)}</p></div><button class="btn pri" data-act="editGoal">${icon('plus')}هدف جديد</button></div>
${s.goals.length ? '<div class="grid g3">' + s.goals.map(card).join('') + '</div>' : emptyBox('target', 'حط هدف: صندوق طوارئ، عربية، موبايل، سفرية…', '<button class="btn pri" data-act="editGoal">' + icon('plus') + 'أول هدف</button>')}
<p class="note" style="margin-top:14px">الإيداع في الهدف بيخرج من حسابك وبيفضل جزء من ثروتك — مش مصروف.</p>`;
  };

  /* ---------- ASSETS ---------- */
  V.assets = function () {
    const s = S(), C = F.compute(s);
    const buy = s.assets.reduce((x, a) => x + F.num(a.price), 0);
    const rows = s.assets.map((a) => { const g = F.num(a.value) - F.num(a.price); return `<div class="li" data-act="editAsset" data-id="${esc(a.id)}"><span class="ico" style="color:var(--y)">${icon('gem')}</span><div class="t"><b>${esc(a.name)}</b><small>${esc(F.ASSET_TYPES[a.type] || '')}${a.date ? ' · اتشترى ' + dateAr(a.date, { year: true }) : ''}</small></div><div class="a">${money(a.value)}<div class="tiny ${g >= 0 ? 'pos' : 'neg'}">${a.price ? money(g, { sign: true }) : ''}</div></div></div>`; }).join('');
    return `
<div class="head"><div><h1>الأصول والثروة</h1><p class="sub">القيمة الحالية ${money(C.assets)}</p></div><button class="btn pri" data-act="editAsset">${icon('plus')}أصل جديد</button></div>
<div class="grid g4" style="margin-bottom:14px"><div class="card kpi"><span>القيمة الحالية</span><b>${money(C.assets)}</b></div><div class="card kpi"><span>سعر الشراء</span><b>${money(buy)}</b></div><div class="card kpi"><span>الفرق</span><b class="${C.assets - buy >= 0 ? 'pos' : 'neg'}">${money(C.assets - buy, { sign: true })}</b></div><div class="card kpi"><span>صافي الثروة</span><b>${money(C.netWorth)}</b></div></div>
<div class="card">${rows ? '<div class="list">' + rows + '</div>' : emptyBox('gem', 'سجّل دهبك، عربيتك، أجهزتك، استثماراتك…')}</div>
<div class="card" style="margin-top:12px"><h2>صافي الثروة بيتحسب كده</h2><table style="margin-top:8px"><tbody>
<tr><td>فلوس الحسابات (كاش + بنوك + محافظ)</td><td class="n">${U.plain(C.available)}</td></tr><tr><td>+ المدخرات في الأهداف</td><td class="n">${U.plain(C.saved)}</td></tr><tr><td>+ فلوس ليك عند الناس</td><td class="n">${U.plain(C.receivable)}</td></tr><tr><td>+ الأصول</td><td class="n">${U.plain(C.assets)}</td></tr><tr><td>− الديون اللي عليك</td><td class="n">${U.plain(C.payable)}</td></tr><tr><th>= صافي الثروة</th><th class="n">${U.plain(C.netWorth)}</th></tr></tbody></table></div>`;
  };

  /* ---------- BILLS / OBLIGATIONS ---------- */
  V.bills = function () {
    const s = S(), t0 = F.today();
    const monthlyEq = s.bills.filter((b) => b.active !== false).reduce((x, b) => x + F.num(b.amount) * ({ weekly: 4.33, monthly: 1, quarterly: 1 / 3, yearly: 1 / 12 }[b.freq] || 1), 0);
    const list = s.bills.slice().sort((a, b) => String(a.nextDue).localeCompare(String(b.nextDue)));
    const row = (b) => { const n = F.daysBetween(t0, b.nextDue || t0); const st = b.active === false ? ['', 'موقوف'] : n < 0 ? ['bad', 'متأخر'] : n <= 3 ? ['warn', U.left(n)] : ['', U.left(n)];
      return `<div class="li" data-act="editBill" data-id="${esc(b.id)}"><span class="ico" style="color:${U.catColor(b.cat)}">${icon(U.CAT_ICON[b.cat] || 'repeat')}</span><div class="t"><b>${esc(b.name)}</b><small>${esc(F.FREQ[b.freq] || '')} · ${dateAr(b.nextDue)}${b.auto ? ' · تلقائي' : ''}</small></div><div class="a">${money(b.amount)}<div><span class="chip ${st[0]}">${st[1]}</span></div></div>${b.active !== false && !b.auto ? `<button class="btn sm" data-act="payBill" data-id="${esc(b.id)}" style="margin-inline-start:6px">ادفع</button>` : ''}</div>`; };
    return `
<div class="head"><div><h1>الالتزامات الشهرية</h1><p class="sub">حوالي ${money(monthlyEq)} في الشهر</p></div><button class="btn pri" data-act="editBill">${icon('plus')}التزام جديد</button></div>
<div class="card">${list.length ? '<div class="list">' + list.map(row).join('') + '</div>' : emptyBox('repeat', 'ضيف الإيجار، الكهربا، النت، الأقساط، الاشتراكات…')}</div>
<p class="note" style="margin-top:14px">«ادفع» بتسجل المصروف من الحساب وبتنقل الميعاد للدورة الجاية. والالتزام «التلقائي» بيتسجل لوحده أول ما ميعاده ييجي وتفتح التطبيق.</p>`;
  };

  /* ---------- BUDGET ---------- */
  V.budgetRef = F.today();
  V.budget = function () {
    const s = S(), B = F.budget(s, V.budgetRef), fl = F.flow(s, F.monthStart(V.budgetRef), F.monthEnd(V.budgetRef));
    const cls = (p) => p >= 1 ? 'bad' : p >= B.warnAt ? 'warn' : 'ok';
    const unbudgeted = Object.entries(fl.cats).filter(([c]) => !B.rows.some((r) => r.cat === c));
    return `
<div class="head"><div><h1>الميزانية</h1><p class="sub">${U.monthAr(F.monthStart(V.budgetRef))}</p></div><div class="row wrap"><button class="btn sm" data-act="budShift" data-d="-1">›</button><button class="btn sm" data-act="budShift" data-d="1">‹</button><button class="btn pri" data-act="editBudget">${icon('edit')}حدد الميزانية</button></div></div>
<div class="card" style="padding:20px">
  ${B.total ? `<div class="row between wrap"><div><div class="mut small">صرفت</div><b style="font:800 32px Mont">${money(B.spent)}</b></div><div style="text-align:end"><div class="mut small">${B.left >= 0 ? 'فاضل' : 'زيادة'}</div><b style="font:700 22px Mont" class="${B.left >= 0 ? 'pos' : 'neg'}">${money(Math.abs(B.left))}</b></div></div>
  <div class="bar ${cls(B.pct)}" style="height:14px;margin:14px 0 6px"><i style="width:${Math.min(100, B.pct * 100)}%"></i></div><div class="row between tiny mut"><span>المخطط ${money(B.total)}</span><span>${Math.round(B.pct * 100)}% مستهلك</span></div>` : emptyBox('pie', 'لسه محددتش ميزانية للشهر', '<button class="btn pri" data-act="editBudget">حدد الميزانية</button>')}
</div>
${B.rows.length ? `<div class="card" style="margin-top:12px"><h2>حسب التصنيف</h2>${B.rows.map((r) => `<div style="margin-top:14px"><div class="row between"><span class="row" style="gap:8px"><span class="ico" style="width:34px;height:34px;color:${U.catColor(r.cat)}">${icon(U.CAT_ICON[r.cat] || 'coin')}</span><b>${esc(F.catName(s, r.cat))}</b></span><b class="n ${r.pct >= 1 ? 'neg' : ''}">${Math.round(r.pct * 100)}%</b></div><div class="bar ${cls(r.pct)}" style="margin:8px 0 6px"><i style="width:${Math.min(100, r.pct * 100)}%"></i></div><div class="row between tiny mut wrap"><span>المخطط ${money(r.limit)}</span><span>الفعلي ${money(r.spent)}</span><span class="${r.left < 0 ? 'neg' : ''}">${r.left < 0 ? 'زيادة ' + money(-r.left) : 'فاضل ' + money(r.left)}</span></div></div>`).join('')}</div>` : ''}
${unbudgeted.length ? `<div class="card" style="margin-top:12px"><h2>مصاريف من غير ميزانية</h2><div class="list">${unbudgeted.map(([c, v]) => `<div class="li" style="cursor:default"><span class="ico" style="color:${U.catColor(c)}">${icon(U.CAT_ICON[c] || 'coin')}</span><div class="t"><b>${esc(F.catName(s, c))}</b></div><div class="a">${money(v)}</div></div>`).join('')}</div></div>` : ''}`;
  };

  /* ---------- PLANNED EXPENSES ---------- */
  V.plans = function () {
    const s = S(); const list = s.plans.slice().sort((a, b) => (a.done - b.done) || String(a.date).localeCompare(String(b.date)));
    const pr = { high: 'bad', mid: 'warn', low: '' };
    const groups = {}; for (const p of list.filter((x) => !x.done)) (groups[(p.date || '').slice(0, 7) || 'بدون'] = groups[(p.date || '').slice(0, 7) || 'بدون'] || []).push(p);
    const total = list.filter((x) => !x.done).reduce((x, p) => x + F.num(p.amount), 0);
    return `
<div class="head"><div><h1>المصاريف المستقبلية</h1><p class="sub">مخطط ${money(total)}</p></div><button class="btn pri" data-act="editPlan">${icon('plus')}مصروف متوقع</button></div>
${Object.keys(groups).length ? '<div class="grid" style="gap:14px">' + Object.entries(groups).map(([m, ps]) => `<div class="card"><div class="row between"><h2>${m === 'بدون' ? 'من غير ميعاد' : U.monthAr(m + '-01')}</h2><span class="mut small">${money(ps.reduce((x, p) => x + F.num(p.amount), 0))}</span></div><div class="list" style="border-inline-start:2px solid rgba(255,107,10,.35);margin-top:8px;padding-inline-start:10px">${ps.map((p) => `<div class="li" data-act="editPlan" data-id="${esc(p.id)}"><span class="ico" style="color:${U.catColor(p.cat)}">${icon(U.CAT_ICON[p.cat] || 'flag')}</span><div class="t"><b>${esc(p.title)}</b><small>${dateAr(p.date)} · ${esc(F.catName(s, p.cat))}</small></div><div class="a">${money(p.amount)}<div><span class="chip ${pr[p.priority] || ''}">${esc(F.PRIORITY[p.priority] || '')}</span></div></div></div>`).join('')}</div></div>`).join('') + '</div>' : emptyBox('flag', 'خطط لمصاريفك الجاية: صيانة، هدايا، مدارس، سفر…')}
${list.some((x) => x.done) ? `<div class="card" style="margin-top:12px"><h2>اتنفذت</h2><div class="list">${list.filter((x) => x.done).map((p) => `<div class="li" data-act="editPlan" data-id="${esc(p.id)}" style="opacity:.6"><span class="ico">${icon('check')}</span><div class="t"><b>${esc(p.title)}</b><small>${dateAr(p.date)}</small></div><div class="a">${money(p.amount)}</div></div>`).join('')}</div></div>` : ''}`;
  };

  /* ---------- REMINDERS ---------- */
  V.reminders = function () {
    const s = S(), C = F.compute(s); const days = F.num(s.settings.remindDays) || 30; const list = F.reminders(s, C, days);
    const KIND = { collect: ['in', 'تحصيل'], repay: ['out', 'سداد دين'], installment: ['repeat', 'قسط'], bill: ['bolt', 'فاتورة / التزام'], plan: ['flag', 'مصروف مخطط'], goal: ['target', 'ادخار'], custom: ['bell', 'تذكير'], budget: ['alert', 'الميزانية'], review: ['chart', 'مراجعة'] };
    return `
<div class="head"><div><h1>التذكيرات</h1><p class="sub">خلال ${days} يوم · ${list.length} تذكير</p></div><button class="btn pri" data-act="editRem">${icon('plus')}تذكير جديد</button></div>
<div class="card">${list.length ? '<div class="list">' + list.map((r) => `<div class="li" data-act="openRem" data-kind="${r.kind}" data-id="${esc(r.ref)}"><span class="ico" style="color:${r.late ? 'var(--bad)' : 'var(--or2)'}">${icon(KIND[r.kind][0])}</span><div class="t"><b>${esc(r.title)}</b><small><span class="${r.late ? 'neg' : ''}">${U.left(r.left)}</span> · ${dateAr(r.date)} · ${KIND[r.kind][1]}</small></div><div class="a">${r.amount ? money(r.amount) : ''}</div></div>`).join('') + '</div>' : emptyBox('bell', 'مفيش حاجة قريبة — كله تمام')}</div>
${s.reminders.length ? `<div class="card" style="margin-top:12px"><h2>تذكيراتك الخاصة</h2><div class="list">${s.reminders.map((r) => `<div class="li" data-act="editRem" data-id="${esc(r.id)}" style="${r.done ? 'opacity:.55' : ''}"><span class="ico">${icon('bell')}</span><div class="t"><b>${esc(r.title)}</b><small>${dateAr(r.date)}${r.freq ? ' · ' + esc(F.FREQ[r.freq] || '') : ''}</small></div><div class="a">${r.amount ? money(r.amount) : ''}</div></div>`).join('')}</div></div>` : ''}
<p class="note" style="margin-top:14px">التذكيرات بتظهر هنا وفي الجرس فوق كل ما تفتح التطبيق. تقدر تغير مدة التذكير ويوم المراجعة الشهرية من الإعدادات.</p>`;
  };

  /* ---------- CALENDAR ---------- */
  V.cal = { ref: F.today(), mode: 'month', sel: F.today() };
  function dayEvents(s, C, d) {
    const ev = [];
    for (const t of s.tx) if (t.date === d) ev.push({ k: t.type === 'income' || t.type === 'collect' ? 'in' : t.type === 'expense' ? 'out' : 'mv', t });
    return ev;
  }
  V.calendar = function () {
    const s = S(), C = F.compute(s), c = V.cal; const t0 = F.today();
    const dues = F.reminders(s, C, 400).filter((r) => r.kind !== 'budget');
    for (const b of s.bills) if (b.active !== false && b.nextDue) for (let d = b.nextDue, i = 0; i < 14; i++, d = F.nextByFreq(d, b.freq)) if (!dues.some((x) => x.ref === b.id && x.date === d)) dues.push({ date: d, kind: 'bill', title: b.name, amount: b.amount, ref: b.id });
    const start = c.mode === 'month' ? F.weekStart(F.monthStart(c.ref)) : F.weekStart(c.ref);
    const n = c.mode === 'month' ? 42 : 7; const cells = [];
    for (let i = 0; i < n; i++) {
      const d = F.addDays(start, i); const ev = dayEvents(s, C, d); const du = dues.filter((x) => x.date === d);
      const inn = ev.filter((e) => e.k === 'in').reduce((x, e) => x + Math.abs(e.t.amount), 0), out = ev.filter((e) => e.k === 'out').reduce((x, e) => x + Math.abs(e.t.amount), 0);
      cells.push(`<button class="cd${d === t0 ? ' today' : ''}${d === c.sel ? ' sel' : ''}${c.mode === 'month' && d.slice(0, 7) !== c.ref.slice(0, 7) ? ' dim' : ''}" data-act="calSel" data-d="${d}"><span class="dn n">${Number(d.slice(8))}</span>${c.mode === 'week' ? '<span class="tiny mut">' + U.DAYS[F.parseD(d).getDay()] + '</span>' : ''}<span class="dt">${inn ? '<i style="background:var(--ok)"></i>' : ''}${out ? '<i style="background:var(--or)"></i>' : ''}${du.length ? '<i style="background:var(--c)"></i>' : ''}</span>${c.mode === 'week' ? `<span class="tiny">${out ? '<span class="n">−' + Math.round(out) + '</span>' : ''}${inn ? '<br><span class="n pos">+' + Math.round(inn) + '</span>' : ''}</span>` : ''}</button>`);
    }
    const sel = c.sel; const selTx = s.tx.filter((t) => t.date === sel); const selDue = dues.filter((x) => x.date === sel);
    const title = c.mode === 'month' ? U.monthAr(F.monthStart(c.ref)) : dateAr(start) + ' – ' + dateAr(F.addDays(start, 6));
    return `
<style>.calg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.calh{font-size:12px;color:var(--mut);text-align:center;padding:4px 0}
.cd{min-height:58px;border-radius:13px;border:1px solid var(--line);background:var(--card);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;padding:6px 2px;cursor:pointer}
.cd.dim{opacity:.38}.cd.today{border-color:var(--or)}.cd.sel{background:linear-gradient(135deg,rgba(255,107,10,.2),rgba(255,154,61,.06));border-color:var(--or2)}
.cd .dn{font-weight:700;font-size:15px}.cd .dt{display:flex;gap:3px}.cd .dt i{width:6px;height:6px;border-radius:50%}
.wk .cd{min-height:120px}</style>
<div class="head"><div><h1>التقويم المالي</h1><p class="sub">${title}</p></div><div class="row wrap"><div class="seg"><button data-act="calMode" data-m="month" class="${c.mode === 'month' ? 'on' : ''}">شهر</button><button data-act="calMode" data-m="week" class="${c.mode === 'week' ? 'on' : ''}">أسبوع</button></div><button class="btn sm" data-act="calShift" data-d="-1">›</button><button class="btn sm" data-act="calShift" data-d="0">النهارده</button><button class="btn sm" data-act="calShift" data-d="1">‹</button></div></div>
<div class="card ${c.mode === 'week' ? 'wk' : ''}"><div class="calg">${(c.mode === 'month' ? ['سبت', 'أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة'].map((d) => '<div class="calh">' + d + '</div>').join('') : '')}${cells.join('')}</div>
<div class="row wrap small mut" style="margin-top:10px;gap:14px"><span class="row" style="gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:var(--ok)"></i>دخل</span><span class="row" style="gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:var(--or)"></i>مصاريف</span><span class="row" style="gap:6px"><i style="width:8px;height:8px;border-radius:50%;background:var(--c)"></i>مواعيد دفع وتحصيل وأقساط</span></div></div>
<div class="card" style="margin-top:12px"><h2>${dateAr(sel, { day: true, full: true })}</h2>
${selDue.length ? '<div class="list" style="margin-top:6px">' + selDue.map((r) => `<div class="li" data-act="openRem" data-kind="${r.kind}" data-id="${esc(r.ref)}"><span class="ico" style="color:var(--c)">${icon('clock')}</span><div class="t"><b>${esc(r.title)}</b><small>ميعاد</small></div><div class="a">${r.amount ? money(r.amount) : ''}</div></div>`).join('') + '</div>' : ''}
${selTx.length ? '<div class="list">' + selTx.map((t) => txRow(t, { noDate: true })).join('') + '</div>' : (selDue.length ? '' : emptyBox('cal', 'مفيش حاجة اليوم ده'))}</div>`;
  };

  /* ---------- REPORTS ---------- */
  V.rep = { period: 'month', ref: F.today(), from: '', to: '' };
  V.reportData = function () {
    const s = S(), r = V.rep; let a, b;
    if (r.period === 'custom') { a = r.from || F.monthStart(F.today()); b = r.to || F.today(); } else [a, b] = periodRange(r.period, r.ref);
    const fl = F.flow(s, a, b), C = F.compute(s, b), C0 = F.compute(s, F.addDays(a, -1));
    const tx = s.tx.filter((t) => t.date >= a && t.date <= b);
    return { a, b, fl, C, C0, tx };
  };
  V.reports = function () {
    const s = S(), r = V.rep, D = V.reportData();
    const title = r.period === 'custom' ? dateAr(D.a, { full: true }) + ' – ' + dateAr(D.b, { full: true }) : periodLabel(r.period, r.ref);
    const cats = Object.entries(D.fl.cats).sort((x, y) => y[1] - x[1]);
    const inc = Object.entries(D.fl.incCats).sort((x, y) => y[1] - x[1]);
    const maxC = cats.length ? cats[0][1] : 1;
    const days = Math.max(1, F.daysBetween(D.a, D.b > F.today() ? F.today() : D.b) + 1);
    return `
<div class="head"><div><h1>التقارير</h1><p class="sub">${title}</p></div><div class="row wrap"><button class="btn" data-act="exportXlsx">${icon('download')}Excel</button><button class="btn" data-act="exportPdf">${icon('download')}PDF</button></div></div>
<div class="card" style="padding:12px"><div class="row wrap" style="gap:8px"><div class="seg">${[['day', 'يومي'], ['week', 'أسبوعي'], ['month', 'شهري'], ['year', 'سنوي'], ['custom', 'مخصص']].map(([k, n]) => `<button data-act="repPeriod" data-p="${k}" class="${r.period === k ? 'on' : ''}">${n}</button>`).join('')}</div>
${r.period !== 'custom' ? '<div class="row" style="gap:6px"><button class="btn sm" data-act="repShift" data-d="-1">›</button><button class="btn sm" data-act="repShift" data-d="0">الحالي</button><button class="btn sm" data-act="repShift" data-d="1">‹</button></div>' : `<div class="row" style="gap:6px"><input type="date" id="repFrom" value="${esc(r.from || D.a)}" style="width:auto"><input type="date" id="repTo" value="${esc(r.to || D.b)}" style="width:auto"></div>`}</div></div>
<div id="report">
<div class="grid g4" style="margin-top:12px">
  <div class="card kpi"><span>الدخل</span><b class="pos">${money(D.fl.income)}</b></div><div class="card kpi"><span>المصاريف</span><b>${money(D.fl.expense)}</b></div>
  <div class="card kpi"><span>${D.fl.net >= 0 ? 'فائض' : 'عجز'}</span><b class="${D.fl.net >= 0 ? 'pos' : 'neg'}">${money(D.fl.net, { sign: true })}</b></div><div class="card kpi"><span>نسبة الادخار</span><b>${D.fl.income ? U.pct(D.fl.net / D.fl.income) : '—'}</b></div>
  <div class="card kpi"><span>متوسط الصرف اليومي</span><b>${money(D.fl.expense / days)}</b></div><div class="card kpi"><span>عدد العمليات</span><b class="n">${D.tx.length}</b></div>
  <div class="card kpi"><span>صافي الثروة في الآخر</span><b>${money(D.C.netWorth)}</b></div><div class="card kpi"><span>تغير صافي الثروة</span><b class="${D.C.netWorth - D.C0.netWorth >= 0 ? 'pos' : 'neg'}">${money(D.C.netWorth - D.C0.netWorth, { sign: true })}</b></div>
</div>
<div class="two" style="display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));margin-top:12px">
<div class="card"><h2>المصاريف حسب التصنيف</h2>${cats.length ? cats.map(([c, v]) => `<div style="margin-top:12px"><div class="row between small"><span class="row" style="gap:8px"><i style="width:10px;height:10px;border-radius:3px;background:${U.catColor(c)}"></i>${esc(F.catName(s, c))}</span><span>${money(v)} <span class="mut tiny">${Math.round(v / D.fl.expense * 100)}%</span></span></div><div class="bar" style="height:7px;margin-top:6px"><i style="width:${v / maxC * 100}%;background:${U.catColor(c)}"></i></div></div>`).join('') : emptyBox('pie', 'مفيش مصاريف في الفترة دي')}</div>
<div class="card"><h2>مصادر الدخل</h2>${inc.length ? '<table style="margin-top:6px"><tbody>' + inc.map(([c, v]) => `<tr><td>${esc(F.catName(s, c))}</td><td class="n">${U.plain(v)}</td><td class="mut tiny">${Math.round(v / D.fl.income * 100)}%</td></tr>`).join('') + '</tbody></table>' : emptyBox('coin', 'مفيش دخل في الفترة دي')}
<h2 style="margin-top:18px">مقارنة الدخل والمصاريف</h2><div class="chart" style="height:200px"><canvas id="chRep"></canvas></div></div>
<div class="card"><h2>أرصدة الحسابات في آخر الفترة</h2><table style="margin-top:6px"><tbody>${s.accounts.map((x) => `<tr><td>${esc(x.name)}</td><td class="n">${U.plain(D.C.bal[x.id] || 0)}</td></tr>`).join('')}<tr><th>الإجمالي</th><th class="n">${U.plain(D.C.available)}</th></tr></tbody></table></div>
<div class="card"><h2>تقرير الديون</h2><table style="margin-top:6px"><thead><tr><th>الشخص</th><th>النوع</th><th>الإجمالي</th><th>الباقي</th></tr></thead><tbody>${s.debts.map((d) => { const x = D.C.debts[d.id]; return `<tr><td>${esc(d.person)}</td><td>${d.kind === 'receivable' ? 'ليا' : 'عليا'}</td><td class="n">${U.plain(x.total)}</td><td class="n">${U.plain(x.remaining)}</td></tr>`; }).join('') || '<tr><td colspan="4" class="mut">مفيش ديون</td></tr>'}</tbody></table><div class="row between small" style="margin-top:10px"><span>ليك: <b>${money(D.C.receivable)}</b></span><span>عليك: <b>${money(D.C.payable)}</b></span></div></div>
<div class="card"><h2>تقرير الادخار</h2><table style="margin-top:6px"><tbody>${s.goals.map((g) => `<tr><td>${esc(g.name)}</td><td class="n">${U.plain(D.C.goals[g.id] || 0)}</td><td class="mut tiny">من ${U.plain(g.target)}</td></tr>`).join('') || '<tr><td class="mut">مفيش أهداف</td></tr>'}</tbody></table><p class="small" style="margin-top:8px">اتحوش في الفترة: <b>${money(D.tx.filter((t) => t.type === 'goal_in').reduce((x, t) => x + Math.abs(t.amount), 0) - D.tx.filter((t) => t.type === 'goal_out').reduce((x, t) => x + Math.abs(t.amount), 0))}</b></p></div>
<div class="card"><h2>صافي الثروة</h2><table style="margin-top:6px"><tbody><tr><td>الحسابات</td><td class="n">${U.plain(D.C.available)}</td></tr><tr><td>المدخرات</td><td class="n">${U.plain(D.C.saved)}</td></tr><tr><td>فلوس ليك</td><td class="n">${U.plain(D.C.receivable)}</td></tr><tr><td>الأصول</td><td class="n">${U.plain(D.C.assets)}</td></tr><tr><td>الديون عليك</td><td class="n">−${U.plain(D.C.payable)}</td></tr><tr><th>صافي الثروة</th><th class="n">${U.plain(D.C.netWorth)}</th></tr></tbody></table></div>
</div></div>`;
  };
  V.reportCharts = function () {
    const D = V.reportData();
    U.chart('chRep', { type: 'bar', data: { labels: ['الدخل', 'المصاريف', 'الصافي'], datasets: [{ data: [D.fl.income, D.fl.expense, D.fl.net], backgroundColor: ['#3ddc97', '#ff6b0a', D.fl.net >= 0 ? '#00aeef' : '#ff5a5a'], borderRadius: 8 }] }, options: { plugins: { legend: { display: false } } } });
  };

  /* ---------- INSIGHTS ---------- */
  V.insights = function () {
    const s = S(), C = F.compute(s), t0 = F.today(), m0 = F.monthStart(t0);
    const fl = F.flow(s, m0, t0), ins = F.insights(s, C);
    const ser = F.series(s, 6); const prevNW = ser.length > 1 ? ser[ser.length - 2].netWorth : 0;
    const top = Object.entries(fl.cats).sort((a, b) => b[1] - a[1])[0];
    const upcoming = F.reminders(s, C, 30).filter((r) => ['repay', 'installment', 'bill', 'plan'].includes(r.kind));
    const ICON = { avg: 'clock', top: 'pie', rate: 'target', up: 'out', down: 'in', pace: 'alert', budget: 'pie', over: 'alert', soon: 'bell', nw: 'chart' };
    const txt = (i) => i.k === 'soon' ? i.t + ': <b class="n">' + i.n + '</b> بإجمالي ' + money(i.v) : i.pct != null && i.v == null ? i.t + ' <b>' + U.pct(i.pct) + '</b>' : i.pct != null ? i.t + ' بـ <b>' + money(i.v) + '</b> (' + U.pct(i.pct) + ')' : i.t + ': <b>' + money(i.v, { sign: i.k === 'nw' }) + '</b>';
    return `
<div class="head"><div><h1>تحليلات ذكية</h1><p class="sub">${U.monthAr(m0)} حتى النهارده — من بياناتك الفعلية بس</p></div></div>
<div class="grid g4">
  <div class="card kpi"><span>كسبت</span><b class="pos">${money(fl.income)}</b></div><div class="card kpi"><span>صرفت</span><b>${money(fl.expense)}</b></div>
  <div class="card kpi"><span>متوسط صرفك اليومي</span><b>${money(fl.expense / Number(t0.slice(8)))}</b></div><div class="card kpi"><span>أعلى بند</span><b style="font-size:18px">${top ? esc(F.catName(s, top[0])) : '—'}</b></div>
  <div class="card kpi"><span>نسبة الادخار</span><b>${fl.income ? U.pct(fl.net / fl.income) : '—'}</b></div><div class="card kpi"><span>${fl.net >= 0 ? 'الفائض' : 'العجز'} الشهري</span><b class="${fl.net >= 0 ? 'pos' : 'neg'}">${money(fl.net, { sign: true })}</b></div>
  <div class="card kpi"><span>التزامات خلال 30 يوم</span><b>${money(upcoming.reduce((x, r) => x + F.num(r.amount), 0))}</b></div><div class="card kpi"><span>نمو صافي الثروة</span><b class="${C.netWorth - prevNW >= 0 ? 'pos' : 'neg'}">${money(C.netWorth - prevNW, { sign: true })}</b></div>
</div>
<div class="card" style="margin-top:12px"><h2>ملاحظات</h2>${ins.length ? '<div class="list">' + ins.map((i) => `<div class="li" style="cursor:default"><span class="ico" style="color:${['up', 'pace', 'over'].includes(i.k) ? 'var(--bad)' : i.k === 'down' ? 'var(--ok)' : 'var(--or2)'}">${icon(ICON[i.k] || 'spark')}</span><div class="t" style="white-space:normal"><span>${txt(i)}</span></div></div>`).join('') + '</div>' : emptyBox('spark', 'سجّل عمليات أكتر وهتظهر هنا ملاحظات عن صرفك')}</div>
<div class="card" style="margin-top:12px" id="aiBox"><div class="row between wrap"><div><h2>اسأل Claude عن فلوسك</h2><p class="sub">تحليل لملخص أرقامك الحقيقية — من غير ما يخمّن عمليات مش موجودة</p></div><button class="btn pri" data-act="aiReview">${icon('spark')}حلّل شهري</button></div><div id="aiOut" class="small" style="margin-top:10px;white-space:pre-wrap"></div></div>`;
  };

  /* ---------- SETTINGS ---------- */
  V.settings = function () {
    const s = S(), st = s.settings; const custom = (st.cats || []);
    const all = F.EXPENSE_CATS.map(([id, n]) => ({ id, n, kind: 'expense', base: true })).concat(F.INCOME_CATS.map(([id, n]) => ({ id, n, kind: 'income', base: true }))).concat(custom.map((c) => ({ id: c.id, n: c.name, kind: c.kind, custom: true, hidden: c.hidden })));
    const hidden = st.hiddenCats || [];
    return `
<div class="head"><div><h1>الإعدادات</h1><p class="sub">${G.Store.mode === 'cloud' ? 'بياناتك متزامنة بين الموبايل والكمبيوتر وخاصة بيك بس' : 'بياناتك محفوظة على المتصفح ده بس'}</p></div></div>
<div class="grid g3">
<div class="card"><h2>الملف الشخصي</h2><form id="setProfile" style="margin-top:12px">${U.form([
      { k: 'name', label: 'الاسم', def: 'أحمد خلف', full: true },
      { k: 'currency', label: 'العملة', type: 'select', options: Object.entries({ EGP: 'جنيه مصري (EGP)', SAR: 'ريال سعودي (SAR)', AED: 'درهم إماراتي (AED)', KWD: 'دينار كويتي (KWD)', QAR: 'ريال قطري (QAR)', USD: 'دولار (USD)', EUR: 'يورو (EUR)', GBP: 'جنيه إسترليني (GBP)' }) },
      { k: 'theme', label: 'الشكل', type: 'select', options: [['dark', 'داكن'], ['light', 'فاتح'], ['system', 'حسب الجهاز']] },
      { k: 'lang', label: 'اللغة', type: 'select', options: [['ar', 'العربية']] }
    ], { name: st.name || 'أحمد خلف', currency: st.currency || 'EGP', theme: st.theme || 'dark', lang: 'ar' })}<div class="acts" style="margin-top:12px"><button class="btn pri" style="width:100%">حفظ</button></div></form></div>
<div class="card"><h2>التذكيرات والذكاء</h2><form id="setPrefs" style="margin-top:12px">${U.form([
      { k: 'remindDays', label: 'اعرض التذكيرات قبلها بكام يوم', type: 'number', def: 14 },
      { k: 'reviewDay', label: 'يوم المراجعة الشهرية (1-28)', type: 'number', def: 1 },
      { k: 'warnPct', label: 'نبهني لما الميزانية توصل %', type: 'number', def: 80 },
      { k: 'smart', label: 'استخدم Claude لفهم الكلام الطبيعي', type: 'check', full: true, def: true },
      { k: 'review', label: 'اعرضلي العمليات أراجعها قبل الحفظ', type: 'check', full: true, def: false }
    ], { remindDays: st.remindDays || 14, reviewDay: st.reviewDay || 1, warnPct: Math.round(((st.budget || {}).warnAt || 0.8) * 100), smart: st.smart !== false, review: st.review === true })}<div class="acts" style="margin-top:12px"><button class="btn pri" style="width:100%">حفظ</button></div></form></div>
<div class="card"><h2>الأمان</h2><p class="sub">قفل برقم سري كل ما تفتح التطبيق على أي جهاز</p><div class="acts">${st.pinHash ? '<button class="btn" data-act="setPin">' + icon('lock') + 'غيّر الرقم السري</button><button class="btn danger" data-act="removePin">شيل القفل</button>' : '<button class="btn pri" data-act="setPin">' + icon('lock') + 'فعّل القفل</button>'}</div><p class="tiny mut" style="margin-top:10px">${G.Store.mode === 'cloud' ? 'بياناتك في مساحتك الخاصة على Claude: محدش غيرك يقدر يشوفها، حتى لو شاركت لينك التطبيق.' : 'بياناتك متخزنة على الجهاز ده بس ومش بتتبعت لأي حد. نزّل نسخة احتياطية كل فترة.'}</p></div>
<div class="card"><h2>النسخ الاحتياطي</h2><p class="sub">خد نسخة من كل بياناتك أو رجّعها</p><div class="acts"><button class="btn pri" data-act="backup">${icon('download')}تنزيل نسخة</button><label class="btn" style="cursor:pointer">${icon('upload')}استرجاع نسخة<input type="file" id="restoreFile" accept=".json,application/json" hidden></label><button class="btn" data-act="exportXlsxAll">${icon('download')}كل العمليات Excel</button></div></div>
<div class="card"><h2>بيانات تجريبية</h2><p class="sub">جرّب التطبيق ببيانات شكلية وامسحها في أي وقت</p><div class="acts"><button class="btn" data-act="loadSample">حمّل بيانات تجريبية</button><button class="btn danger" data-act="clearSample">امسح التجريبي بس</button></div></div>
<div class="card"><h2>منطقة خطر</h2><p class="sub">مسح كل البيانات نهائياً</p><div class="acts"><button class="btn danger" data-act="wipe">${icon('trash')}امسح كل حاجة</button></div></div>
</div>
<div class="card" style="margin-top:12px"><div class="row between wrap"><div><h2>التصنيفات</h2><p class="sub">غيّر الأسماء، اخفي اللي مش بتستخدمه، أو ضيف تصنيف جديد</p></div><button class="btn pri" data-act="newCat">${icon('plus')}تصنيف جديد</button></div>
<div class="grid g3" style="margin-top:10px">${['expense', 'income'].map((k) => `<div><h3 style="font-size:15px;margin:8px 0" class="mut">${k === 'expense' ? 'مصاريف' : 'دخل'}</h3><div class="list">${all.filter((c) => c.kind === k).map((c) => { const isH = c.base ? hidden.includes(c.id) : c.hidden; return `<div class="li" data-act="editCat" data-id="${esc(c.id)}" style="${isH ? 'opacity:.45' : ''}"><span class="ico" style="color:${U.catColor(c.id)}">${icon(U.CAT_ICON[c.id] || 'coin')}</span><div class="t"><b>${esc(F.catName(s, c.id))}</b><small>${c.custom ? 'مخصص' : 'أساسي'}${isH ? ' · مخفي' : ''}</small></div></div>`; }).join('')}</div></div>`).join('')}</div></div>`;
  };

  G.VIEWS = V;
})(window);
