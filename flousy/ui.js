/* Ahmed Khalaf — Finance · UI helpers: formatting, icons, sheet, toast, forms, charts */
(function (G) {
  'use strict';
  const F = G.FIN;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CUR = { EGP: 'ج.م', SAR: 'ر.س', AED: 'د.إ', KWD: 'د.ك', QAR: 'ر.ق', USD: '$', EUR: '€', GBP: '£' };
  function money(v, opt) {
    const o = opt || {}; const cur = (G.Store.S.settings && G.Store.S.settings.currency) || 'EGP';
    const n = F.num(v); const abs = Math.abs(n);
    const s = abs.toLocaleString('en-US', { minimumFractionDigits: o.dec ? 2 : 0, maximumFractionDigits: abs < 100 && abs % 1 ? 2 : (o.dec ? 2 : 0) });
    const sign = o.sign ? (n > 0 ? '+' : n < 0 ? '−' : '') : (n < 0 ? '−' : '');
    if (G.Store.S.settings && G.Store.S.settings.hide && !o.show) return '<span class="n">•••••</span>';
    return '<span class="n">' + sign + s + '</span>' + (o.noCur ? '' : ' <small class="mut">' + esc(CUR[cur] || cur) + '</small>');
  }
  const plain = (v) => { const cur = (G.Store.S.settings && G.Store.S.settings.currency) || 'EGP'; return F.num(v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + (CUR[cur] || cur); };
  const pct = (v) => '<span class="n">' + Math.round(F.num(v) * 100) + '%</span>';

  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  function dateAr(s, o) {
    if (!s) return '';
    const t = F.today(); if (!o || !o.full) { if (s === t) return 'النهارده'; if (s === F.addDays(t, -1)) return 'امبارح'; if (s === F.addDays(t, 1)) return 'بكرة'; }
    const d = F.parseD(s); return (o && o.day ? DAYS[d.getDay()] + ' ' : '') + d.getDate() + ' ' + MONTHS[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() || (o && o.year) ? ' ' + d.getFullYear() : '');
  }
  const monthAr = (m) => { const d = F.parseD(m); return MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
  const left = (n) => n < 0 ? 'متأخر ' + -n + ' يوم' : n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : 'بعد ' + n + ' يوم';

  /* icons (stroke, 24 grid) */
  const P = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    debt: '<path d="M7 7h10M7 7l3-3M7 7l3 3"/><path d="M17 17H7m10 0-3-3m3 3-3 3"/>',
    more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 13.5h2"/>',
    bank: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    gem: '<path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18 3-18"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    pie: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.4A9 9 0 0 1 20.6 9H15z"/>',
    flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    in: '<path d="M12 19V5M5 12l7 7 7-7"/>',
    out: '<path d="M12 5v14M5 12l7-7 7 7"/>',
    swap: '<path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    send: '<path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    clip: '<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    check: '<path d="M4 12.5 9 17.5 20 6.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    food: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M16 3c-2 2-2 6 0 8v10"/>',
    car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="13.5" r=".8"/><circle cx="16.5" cy="13.5" r=".8"/>',
    bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1"/>',
    heart: '<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
    book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-4a2 2 0 0 0-2 2"/>',
    plane: '<path d="M2 15l20-8-6 13-4-5z"/><path d="m12 15-2 5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3.5 17.3a1.8 1.8 0 0 0 2.5 2.5l5.8-5.8a4 4 0 0 0 5.2-5.4l-2.5 2.5-2.3-.4-.4-2.3z"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.3 0-2.4-.5-3-1.5M12 6v2M12 16v2"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
    gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9C9 9 7 4 10 4c2 0 2 5 2 5s0-5 2-5c3 0 1 5-2 5"/>'
  };
  const icon = (n, c) => '<svg class="i' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.coin) + '</svg>';
  const CAT_ICON = { food: 'food', transport: 'car', shopping: 'bag', housing: 'home', bills: 'bolt', telecom: 'wifi', health: 'heart', fun: 'play', education: 'book', travel: 'plane', family: 'users', personal: 'user', subs: 'repeat', maintenance: 'tool', emergency: 'alert', fees: 'card', other_exp: 'coin',
    salary: 'briefcase', freelance: 'spark', business: 'briefcase', project: 'chart', bonus: 'gift', gift: 'gift', other_inc: 'coin' };
  const CAT_COLOR = ['#ff6b0a', '#00aeef', '#ec008c', '#ffd400', '#3ddc97', '#9b6bff', '#ff9a3d', '#33c3c3', '#ff5a8a', '#b5e04a', '#6aa7ff', '#ffb36b', '#c48bff', '#4ad3a0', '#ff7a59', '#8899aa', '#e8c547'];
  const catColor = (id) => { const all = F.EXPENSE_CATS.concat(F.INCOME_CATS).map((x) => x[0]); const i = all.indexOf(id); return CAT_COLOR[(i < 0 ? (String(id).length * 7) : i) % CAT_COLOR.length]; };
  const ACC_ICON = { cash: 'cash', bank: 'bank', wallet: 'phone', card: 'card', other: 'wallet' };
  const TX_ICON = { income: 'in', expense: 'out', transfer: 'swap', lend: 'debt', collect: 'in', borrow: 'in', repay: 'out', goal_in: 'target', goal_out: 'target', adjust: 'edit' };

  /* toast */
  function toast(msg, action) {
    const box = $('#toast'); const d = document.createElement('div');
    const span = document.createElement('span'); span.textContent = msg; d.appendChild(span);
    if (action) { const b = document.createElement('button'); b.textContent = action.label; b.onclick = () => { action.fn(); d.remove(); }; d.appendChild(b); }
    box.appendChild(d); setTimeout(() => d.remove(), action ? 6500 : 3200);
  }

  /* sheet */
  let sheetClose = null;
  function sheet(html, onMount) {
    const s = $('#sheet'); $('#sheetBody').innerHTML = html; s.classList.add('open');
    document.body.style.overflow = 'hidden';
    const close = () => { s.classList.remove('open'); document.body.style.overflow = ''; $('#sheetBody').innerHTML = ''; sheetClose = null; };
    sheetClose = close;
    s.querySelector('.bk').onclick = close;
    $$('[data-close]', s).forEach((b) => b.onclick = close);
    if (onMount) onMount($('#sheetBody'), close);
    const f = s.querySelector('input:not([type=hidden]):not([readonly]),select,textarea'); if (f && matchMedia('(min-width:760px)').matches) setTimeout(() => f.focus(), 60);
    return close;
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetClose) sheetClose(); });
  const sheetHead = (title, sub) => '<div class="sh"><div><h2>' + esc(title) + '</h2>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div><button class="ib" data-close aria-label="إغلاق">' + icon('x') + '</button></div>';

  /** In-page confirm (alert/confirm are blocked in the frame). */
  function ask(title, text, okLabel, danger) {
    return new Promise((res) => {
      sheet(sheetHead(title) + '<p class="mut">' + text + '</p><div class="acts"><button class="btn ' + (danger ? 'danger' : 'pri') + '" id="askOk" style="flex:1">' + esc(okLabel || 'تأكيد') + '</button><button class="btn ghost" id="askNo">إلغاء</button></div>', (el, close) => {
        $('#askOk', el).onclick = () => { close(); res(true); };
        $('#askNo', el).onclick = () => { close(); res(false); };
        $('.bk', $('#sheet')).onclick = () => { close(); res(false); };
      });
    });
  }

  /* forms: fields = [{k,label,type,options,req,full,show,step,ph,help}] */
  function field(f, v) {
    const id = 'f_' + f.k; const val = v == null ? (f.def == null ? '' : f.def) : v;
    const wrap = (inner) => '<label class="f' + (f.full ? ' full' : '') + '" data-k="' + f.k + '"><span>' + esc(f.label) + (f.req ? ' *' : '') + '</span>' + inner + (f.help ? '<small class="tiny mut">' + f.help + '</small>' : '') + '</label>';
    if (f.type === 'select') {
      const opts = (typeof f.options === 'function' ? f.options() : f.options) || [];
      return wrap('<select id="' + id + '" name="' + f.k + '">' + (f.empty ? '<option value="">' + esc(f.empty) + '</option>' : '') + opts.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>');
    }
    if (f.type === 'textarea') return wrap('<textarea id="' + id + '" name="' + f.k + '" placeholder="' + esc(f.ph || '') + '">' + esc(val) + '</textarea>');
    if (f.type === 'check') return '<label class="f row' + (f.full ? ' full' : '') + '" data-k="' + f.k + '" style="gap:10px;cursor:pointer"><input type="checkbox" id="' + id + '" name="' + f.k + '" style="width:22px;min-height:22px;height:22px;accent-color:var(--or)"' + (val ? ' checked' : '') + '><span style="margin:0;font-size:15px;color:var(--ink)">' + esc(f.label) + '</span></label>';
    const type = f.type === 'money' ? 'number' : (f.type || 'text');
    return wrap('<input id="' + id + '" name="' + f.k + '" type="' + type + '"' + (type === 'number' ? ' inputmode="decimal" step="' + (f.step || 'any') + '" min="' + (f.min == null ? '' : f.min) + '"' : '') + ' value="' + esc(val) + '" placeholder="' + esc(f.ph || '') + '"' + (f.req ? ' required' : '') + (type === 'number' ? ' dir="ltr"' : '') + '>');
  }
  function form(fields, data) { return '<div class="fields">' + fields.map((f) => field(f, data ? data[f.k] : undefined)).join('') + '</div>'; }
  function readForm(el, fields) {
    const o = {};
    for (const f of fields) {
      const x = el.querySelector('[name="' + f.k + '"]'); if (!x) continue;
      if (f.type === 'check') o[f.k] = x.checked;
      else if (f.type === 'number' || f.type === 'money') o[f.k] = x.value === '' ? '' : F.r2(Number(x.value));
      else o[f.k] = x.value.trim();
    }
    return o;
  }
  function applyShow(el, fields, data) {
    const v = Object.assign({}, data || {}, readForm(el, fields));
    for (const f of fields) if (f.show) { const w = el.querySelector('[data-k="' + f.k + '"]'); if (w) w.style.display = f.show(v) ? '' : 'none'; }
  }
  function missing(el, fields) {
    const v = readForm(el, fields);
    for (const f of fields) { if (!f.req) continue; const w = el.querySelector('[data-k="' + f.k + '"]'); if (w && w.style.display === 'none') continue; if (v[f.k] === '' || v[f.k] == null) return f.label; }
    return '';
  }

  /** Generic editor sheet. */
  function editor(o) {
    const data = Object.assign({}, o.data || {});
    sheet(sheetHead(o.title, o.sub) + (o.top || '') + '<form id="edF" novalidate>' + form(o.fields, data) + (o.extra || '') + '<p class="tiny neg" id="edErr" role="alert"></p><div class="acts"><button class="btn pri" type="submit">' + icon('check') + (o.saveLabel || 'حفظ') + '</button>' + (o.onDelete ? '<button class="btn danger" type="button" id="edDel">' + icon('trash') + 'حذف</button>' : '') + '<button class="btn ghost" type="button" data-close>إلغاء</button></div></form>', (el, close) => {
      const fm = $('#edF', el);
      const upd = () => applyShow(fm, o.fields, data); upd(); fm.addEventListener('input', upd); fm.addEventListener('change', upd);
      if (o.mount) o.mount(fm, close);
      fm.onsubmit = async (e) => {
        e.preventDefault(); const m = missing(fm, o.fields); if (m) { $('#edErr', el).textContent = 'كمّل: ' + m; return; }
        const v = Object.assign({}, data, readForm(fm, o.fields));
        try { const err = await o.onSave(v, fm); if (err) { $('#edErr', el).textContent = err; return; } close(); } catch (er) { $('#edErr', el).textContent = er.message || 'حصلت مشكلة'; }
      };
      const del = $('#edDel', el); if (del) del.onclick = async () => { if (await ask('تأكيد الحذف', o.delText || 'متأكد إنك عاوز تحذف ده؟', 'احذف', true)) { await o.onDelete(data); } };
    });
  }

  /* charts (Chart.js, loaded after first paint) */
  let chartLib = null; const charts = {};
  const loading = {};
  function loadScript(src) { return loading[src] || (loading[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete loading[src]; s.remove(); rej(new Error('load ' + src)); }; document.head.appendChild(s); })); }
  const LIBS = { chart: 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js', xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', h2c: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', pdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js' };
  async function chart(id, cfg) {
    const el = document.getElementById(id); if (!el) return;
    if (!chartLib) { try { await loadScript(LIBS.chart); chartLib = G.Chart; } catch (e) { el.parentElement.innerHTML = '<p class="empty small">الرسوم البيانية مش متاحة دلوقتي</p>'; return; } }
    if (!document.getElementById(id)) return;
    if (charts[id]) { charts[id].destroy(); delete charts[id]; }
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue('--mut').trim(), line = cs.getPropertyValue('--line').trim();
    chartLib.defaults.font.family = 'Mont, Expo, sans-serif'; chartLib.defaults.color = ink;
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, animation: false,
      plugins: { legend: { labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { family: 'Expo, Mont', size: 12 } } }, tooltip: { rtl: true, bodyFont: { family: 'Mont, Expo' }, titleFont: { family: 'Expo, Mont' }, callbacks: { label: (c) => ' ' + (c.dataset.label ? c.dataset.label + ': ' : '') + plain(c.parsed.y != null ? c.parsed.y : c.parsed) } } },
      scales: cfg.type === 'doughnut' ? undefined : { x: { reverse: true, grid: { display: false }, ticks: { font: { family: 'Expo, Mont', size: 11 } } }, y: { position: 'right', grid: { color: line }, ticks: { callback: (v) => Math.abs(v) >= 1000 ? (v / 1000) + 'k' : v } } } }, cfg.options || {});
    charts[id] = new chartLib(el, cfg);
  }

  G.UI = { $, $$, esc, money, plain, pct, dateAr, monthAr, left, MONTHS, DAYS, icon, CAT_ICON, ACC_ICON, TX_ICON, catColor, toast, sheet, sheetHead, ask, form, readForm, applyShow, missing, editor, chart, loadScript, LIBS, CUR };
})(window);
