/* Ahmed Khalaf — Finance · engine: pure financial logic (no DOM).
   Balances are DERIVED from transactions every time, so editing or deleting
   a transaction automatically reverses its old effect (rule 8). */
(function (G) {
  'use strict';

  const TYPES = {
    income:   { ar: 'دخل',              sign: +1, to: true },
    expense:  { ar: 'مصروف',            sign: -1, from: true },
    transfer: { ar: 'تحويل',            from: true, to: true },
    lend:     { ar: 'سلّفت حد',          from: true, debt: 'receivable' },
    collect:  { ar: 'استلمت سداد',      to: true,   debt: 'receivable' },
    borrow:   { ar: 'استلفت',           to: true,   debt: 'payable' },
    repay:    { ar: 'سددت دين',         from: true, debt: 'payable' },
    goal_in:  { ar: 'إيداع ادخار',      from: true, goal: true },
    goal_out: { ar: 'سحب من الادخار',   to: true,   goal: true },
    adjust:   { ar: 'تسوية رصيد',       to: true }
  };

  const ACC_TYPES = { cash: 'كاش', bank: 'حساب بنكي', wallet: 'محفظة إلكترونية', card: 'بطاقة', other: 'أخرى' };

  const EXPENSE_CATS = [
    ['food', 'أكل وبقالة'], ['transport', 'مواصلات'], ['shopping', 'تسوق'], ['housing', 'سكن وإيجار'],
    ['bills', 'فواتير ومرافق'], ['telecom', 'نت وموبايل'], ['health', 'صحة'], ['fun', 'ترفيه'],
    ['education', 'تعليم'], ['travel', 'سفر'], ['family', 'مصاريف البيت والعيلة'], ['personal', 'مصاريف شخصية'],
    ['subs', 'اشتراكات'], ['maintenance', 'صيانة'], ['emergency', 'طوارئ'], ['fees', 'رسوم وعمولات'], ['other_exp', 'أخرى']
  ];
  const INCOME_CATS = [
    ['salary', 'مرتب'], ['freelance', 'فريلانس'], ['business', 'بيزنس'], ['project', 'أرباح مشاريع'],
    ['bonus', 'مكافأة'], ['gift', 'هدية'], ['other_inc', 'دخل آخر']
  ];
  const ASSET_TYPES = { gold: 'دهب', realestate: 'عقار', land: 'أرض', car: 'عربية', electronics: 'أجهزة إلكترونية', valuables: 'مقتنيات قيمة', investment: 'استثمار', other: 'أخرى' };
  const FREQ = { weekly: 'أسبوعي', monthly: 'شهري', quarterly: 'كل 3 شهور', yearly: 'سنوي' };
  const PRIORITY = { high: 'عالية', mid: 'متوسطة', low: 'منخفضة' };

  /* ---------- dates (local, never UTC) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const parseD = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
  const addMonths = (s, n) => {
    const d = parseD(s); const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last)); return ymd(d);
  };
  const monthKey = (s) => String(s).slice(0, 7);
  const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
  const monthStart = (s) => monthKey(s) + '-01';
  const monthEnd = (s) => { const d = parseD(monthStart(s)); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
  const weekStart = (s, startDay = 6) => { const d = parseD(s); const diff = (d.getDay() - startDay + 7) % 7; d.setDate(d.getDate() - diff); return ymd(d); };
  const nextByFreq = (s, f) => f === 'weekly' ? addDays(s, 7) : f === 'quarterly' ? addMonths(s, 3) : f === 'yearly' ? addMonths(s, 12) : addMonths(s, 1);

  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const r2 = (n) => Math.round(num(n) * 100) / 100;
  const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------- effects of one transaction on account balances ---------- */
  function effects(t) {
    const a = Math.abs(num(t.amount)); const out = [];
    switch (t.type) {
      case 'income': case 'collect': case 'borrow': case 'goal_out':
        if (t.to) out.push([t.to, a]); break;
      case 'expense': case 'lend': case 'repay': case 'goal_in':
        if (t.from) out.push([t.from, -a]); break;
      case 'transfer':
        if (t.from) out.push([t.from, -(a + Math.abs(num(t.fee)))]); // a transfer fee leaves the source too
        if (t.to) out.push([t.to, a]);
        break;
      case 'adjust':
        if (t.to) out.push([t.to, num(t.amount)]); break; // signed
    }
    return out;
  }

  /* ---------- the derived model ---------- */
  function compute(S, asOf) {
    const end = asOf || '9999-12-31';
    const tx = S.tx.filter((t) => t.date <= end);
    const bal = {};
    for (const a of S.accounts) bal[a.id] = (a.created || '0000') <= end ? num(a.opening) : 0;
    for (const t of tx) for (const [id, d] of effects(t)) if (id in bal) bal[id] += d;

    const debts = {};
    for (const d of S.debts) {
      const on = (d.created || '0000') <= end;
      debts[d.id] = { total: on ? num(d.opening) : 0, paid: on ? num(d.openingPaid) : 0 };
    }
    for (const t of tx) {
      if (!t.debtId || !debts[t.debtId]) continue;
      if (t.type === 'lend' || t.type === 'borrow') debts[t.debtId].total += Math.abs(num(t.amount));
      if (t.type === 'collect' || t.type === 'repay') debts[t.debtId].paid += Math.abs(num(t.amount));
    }
    let receivable = 0, payable = 0;
    for (const d of S.debts) {
      const x = debts[d.id]; x.remaining = Math.max(0, r2(x.total - x.paid));
      x.status = x.paid <= 0 ? 'unpaid' : x.remaining <= 0.005 ? 'paid' : 'partial';
      if (d.kind === 'receivable') receivable += x.remaining; else payable += x.remaining;
    }

    const goals = {};
    for (const g of S.goals) goals[g.id] = (g.created || '0000') <= end ? num(g.opening) : 0;
    for (const t of tx) if (t.goalId && t.goalId in goals) goals[t.goalId] += t.type === 'goal_in' ? Math.abs(num(t.amount)) : t.type === 'goal_out' ? -Math.abs(num(t.amount)) : 0;
    const saved = Object.values(goals).reduce((s, v) => s + v, 0);

    const assets = S.assets.filter((a) => !a.date || a.date <= end).reduce((s, a) => s + num(a.value), 0);

    const byType = { cash: 0, bank: 0, wallet: 0, card: 0, other: 0 };
    let available = 0;
    for (const a of S.accounts) { const b = bal[a.id] || 0; available += b; byType[a.type || 'other'] = (byType[a.type || 'other'] || 0) + b; }

    // Net worth = money in accounts + savings goals + receivables + assets − liabilities.
    // Nothing is counted twice: a goal deposit leaves the account (goal_in) before it lands in the goal.
    const netWorth = available + saved + receivable + assets - payable;
    return { bal, debts, goals, saved, receivable, payable, assets, available, byType, netWorth: r2(netWorth) };
  }

  /* ---------- income / expense over a period ---------- */
  function flow(S, from, to) {
    let income = 0, expense = 0; const cats = {}, incCats = {};
    for (const t of S.tx) {
      if (t.date < from || t.date > to) continue;
      const a = Math.abs(num(t.amount));
      if (t.type === 'income') { income += a; incCats[t.cat || 'other_inc'] = (incCats[t.cat || 'other_inc'] || 0) + a; }
      if (t.type === 'expense') { expense += a; cats[t.cat || 'other_exp'] = (cats[t.cat || 'other_exp'] || 0) + a; }
      if (t.type === 'transfer' && num(t.fee) > 0) { expense += num(t.fee); cats.fees = (cats.fees || 0) + num(t.fee); }
    }
    return { income: r2(income), expense: r2(expense), net: r2(income - expense), cats, incCats };
  }

  function monthsBack(n, ref) {
    const out = []; let m = monthStart(ref || today());
    for (let i = 0; i < n; i++) { out.unshift(m); m = addMonths(m, -1); }
    return out;
  }

  function series(S, n) {
    return monthsBack(n).map((m) => {
      const f = flow(S, m, monthEnd(m)); const c = compute(S, monthEnd(m));
      return { month: m, income: f.income, expense: f.expense, net: f.net, saved: c.saved, netWorth: c.netWorth };
    });
  }

  /* ---------- budgets ---------- */
  function budget(S, month) {
    const b = (S.settings && S.settings.budget) || {};
    const f = flow(S, monthStart(month), monthEnd(month));
    const rows = Object.entries(b.cats || {}).filter(([, v]) => num(v) > 0).map(([cat, limit]) => {
      const spent = f.cats[cat] || 0;
      return { cat, limit: num(limit), spent: r2(spent), left: r2(num(limit) - spent), pct: num(limit) ? spent / num(limit) : 0 };
    });
    const total = num(b.total);
    return { total, spent: f.expense, left: r2(total - f.expense), pct: total ? f.expense / total : 0, rows, warnAt: num(b.warnAt) || 0.8 };
  }

  /* ---------- recurring bills: what is due, and auto-generation ---------- */
  function dueBills(S, horizon) {
    const lim = addDays(today(), horizon == null ? 30 : horizon);
    return S.bills.filter((b) => b.active !== false && b.nextDue && b.nextDue <= lim).sort((a, b) => a.nextDue < b.nextDue ? -1 : 1);
  }
  /** Transactions that auto-bills should have produced up to today; ids are deterministic so repeats are harmless. */
  function autoBillTx(S) {
    const t0 = today(); const out = []; const updates = [];
    for (const b of S.bills) {
      if (b.active === false || !b.auto || !b.nextDue || !b.account) continue;
      let due = b.nextDue, n = 0;
      while (due <= t0 && n < 24) {
        const id = 'bill-' + b.id + '-' + due;
        if (!S.tx.some((t) => t.id === id)) out.push({ id, type: 'expense', amount: num(b.amount), date: due, time: '09:00', cat: b.cat || 'bills', from: b.account, billId: b.id, note: b.name + ' (تلقائي)', src: 'auto' });
        due = nextByFreq(due, b.freq); n++;
      }
      if (due !== b.nextDue) updates.push({ ...b, nextDue: due });
    }
    return { tx: out, bills: updates };
  }

  /* ---------- reminders center (derived + custom) ---------- */
  function reminders(S, C, days) {
    const t0 = today(), lim = addDays(t0, days == null ? 14 : days); const out = [];
    const push = (date, kind, title, amount, ref) => out.push({ date, kind, title, amount, ref, late: date < t0, left: daysBetween(t0, date) });
    for (const d of S.debts) {
      const x = C.debts[d.id]; if (!x || x.remaining <= 0 || !d.due) continue;
      if (d.due <= lim) push(d.due, d.kind === 'receivable' ? 'collect' : 'repay', (d.kind === 'receivable' ? 'تحصيل من ' : 'سداد لـ ') + d.person, x.remaining, d.id);
      for (const ins of d.installments || []) if (!ins.paid && ins.date <= lim) push(ins.date, 'installment', 'قسط ' + d.person, num(ins.amount), d.id);
    }
    for (const b of S.bills) if (b.active !== false && b.nextDue && b.nextDue <= lim && !b.auto) push(b.nextDue, 'bill', b.name, num(b.amount), b.id);
    for (const p of S.plans) if (!p.done && p.date && p.date <= lim) push(p.date, 'plan', p.title, num(p.amount), p.id);
    for (const g of S.goals) if (num(g.monthly) > 0 && g.day) {
      const d = t0.slice(0, 8) + pad(Math.min(28, num(g.day)));
      const date = d < t0 ? addMonths(d, 1) : d; if (date <= lim) push(date, 'goal', 'إيداع لهدف ' + g.name, num(g.monthly), g.id);
    }
    for (const r of S.reminders) if (!r.done && r.date && r.date <= lim) push(r.date, 'custom', r.title, num(r.amount), r.id);
    const b = budget(S, t0);
    if (b.total && b.pct >= b.warnAt) push(t0, 'budget', b.pct >= 1 ? 'تخطيت ميزانية الشهر' : 'قربت تخلص ميزانية الشهر', b.spent, 'budget');
    for (const r of b.rows) if (r.pct >= b.warnAt) push(t0, 'budget', (r.pct >= 1 ? 'تخطيت ميزانية ' : 'قربت تخلص ميزانية ') + catName(S, r.cat), r.spent, r.cat);
    if (S.settings && S.settings.reviewDay) {
      let d = t0.slice(0, 8) + pad(Math.min(28, num(S.settings.reviewDay))); if (d < t0) d = addMonths(d, 1);
      if (d <= lim) push(d, 'review', 'المراجعة المالية الشهرية', 0, 'review');
    }
    return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  }

  /* ---------- categories ---------- */
  function cats(S, kind) {
    const custom = ((S.settings && S.settings.cats) || []).filter((c) => c.kind === kind && !c.hidden);
    const base = (kind === 'income' ? INCOME_CATS : EXPENSE_CATS).filter(([id]) => !(((S.settings && S.settings.hiddenCats) || []).includes(id)));
    const renamed = (S.settings && S.settings.catNames) || {};
    return base.map(([id, n]) => ({ id, name: renamed[id] || n, base: true })).concat(custom.map((c) => ({ id: c.id, name: c.name })));
  }
  function catName(S, id) {
    if (!id) return 'بدون تصنيف';
    const renamed = (S.settings && S.settings.catNames) || {};
    if (renamed[id]) return renamed[id];
    const all = EXPENSE_CATS.concat(INCOME_CATS); const f = all.find(([k]) => k === id); if (f) return f[1];
    const c = ((S.settings && S.settings.cats) || []).find((x) => x.id === id); return c ? c.name : id;
  }

  /* ---------- insights (only from real data) ---------- */
  function insights(S, C) {
    const t0 = today(), m = monthStart(t0), pm = addMonths(m, -1);
    const cur = flow(S, m, t0), prevFull = flow(S, pm, monthEnd(pm));
    const dayN = Number(t0.slice(8));
    const prevSame = flow(S, pm, addDays(pm, dayN - 1));
    const out = [];
    if (!S.tx.length) return out;
    const avgDaily = cur.expense / dayN;
    out.push({ k: 'avg', t: 'متوسط صرفك اليومي الشهر ده', v: avgDaily });
    const top = Object.entries(cur.cats).sort((a, b) => b[1] - a[1])[0];
    if (top) out.push({ k: 'top', t: 'أعلى بند صرف: ' + catName(S, top[0]), v: top[1] });
    if (cur.income > 0) out.push({ k: 'rate', t: 'نسبة ادخارك الشهر ده', pct: (cur.income - cur.expense) / cur.income });
    for (const [c, v] of Object.entries(cur.cats)) {
      const p = prevSame.cats[c] || 0;
      if (p > 0 && v > p * 1.25 && v - p > 100) out.push({ k: 'up', t: 'صرفت على ' + catName(S, c) + ' أكتر من نفس الفترة الشهر اللي فات', v: v - p, pct: (v - p) / p });
      if (p > 0 && v < p * 0.75 && p - v > 100) out.push({ k: 'down', t: 'صرفك على ' + catName(S, c) + ' قل عن نفس الفترة الشهر اللي فات', v: p - v, pct: (p - v) / p });
    }
    if (prevFull.expense > 0 && prevSame.expense > 0) {
      const ratio = cur.expense / prevSame.expense;
      if (ratio > 1.15) out.push({ k: 'pace', t: 'معدل صرفك أعلى من الشهر اللي فات بنسبة', pct: ratio - 1 });
    }
    const b = budget(S, t0);
    if (b.total) out.push({ k: b.pct >= 1 ? 'over' : 'budget', t: b.pct >= 1 ? 'مصاريفك عدت الميزانية المخططة' : 'استهلكت من ميزانية الشهر', pct: b.pct });
    const rem = reminders(S, C, 7).filter((r) => r.kind !== 'budget' && r.kind !== 'review');
    if (rem.length) out.push({ k: 'soon', t: 'مدفوعات ومواعيد خلال 7 أيام', n: rem.length, v: rem.reduce((s, r) => s + (['collect'].includes(r.kind) ? 0 : num(r.amount)), 0) });
    const nw = series(S, 2);
    if (nw.length === 2 && nw[0].netWorth) out.push({ k: 'nw', t: 'تغير صافي ثروتك عن آخر الشهر اللي فات', v: C.netWorth - nw[0].netWorth });
    return out;
  }

  /* ---------- validation ---------- */
  function validateTx(t, S) {
    const e = [];
    if (!TYPES[t.type]) e.push('نوع العملية غير معروف');
    if (!(num(t.amount) > 0) && t.type !== 'adjust') e.push('المبلغ لازم يكون أكبر من صفر');
    if (t.type === 'adjust' && !num(t.amount)) e.push('اكتب قيمة التسوية');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date || '')) e.push('التاريخ مش صحيح');
    const T = TYPES[t.type] || {};
    if (T.from && !t.from && !(T.debt && t.noAccount)) e.push('اختار الحساب اللي هيتخصم منه');
    if (T.to && !t.to && !(T.debt && t.noAccount)) e.push('اختار الحساب اللي هيدخل فيه');
    if (t.type === 'transfer' && t.from && t.from === t.to) e.push('مينفعش تحول لنفس الحساب');
    if (T.debt && !t.debtId) e.push('اختار الشخص أو الدين');
    if (T.goal && !t.goalId) e.push('اختار هدف الادخار');
    if (S && t.from && !S.accounts.some((a) => a.id === t.from)) e.push('الحساب مش موجود');
    if (S && t.to && !S.accounts.some((a) => a.id === t.to)) e.push('الحساب مش موجود');
    return e;
  }

  G.FIN = { TYPES, ACC_TYPES, EXPENSE_CATS, INCOME_CATS, ASSET_TYPES, FREQ, PRIORITY,
    pad, ymd, today, parseD, addDays, addMonths, monthKey, monthStart, monthEnd, weekStart, daysBetween, nextByFreq,
    num, r2, uid, effects, compute, flow, series, monthsBack, budget, dueBills, autoBillTx, reminders, cats, catName, insights, validateTx };
})(typeof window !== 'undefined' ? window : globalThis);
