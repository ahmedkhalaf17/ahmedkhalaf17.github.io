/* Ahmed Khalaf — Finance · turns spoken or typed Egyptian Arabic into draft transactions.
   Works offline (rules below). When Claude is available the app asks Claude first and
   falls back to these rules. Drafts are ALWAYS shown for review before anything is saved. */
(function (G) {
  'use strict';
  const F = G.FIN;

  const DIG = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9', '٫': '.', '،': ',' };
  const norm = (s) => String(s || '')
    .replace(/[٠-٩۰-۹٫]/g, (c) => DIG[c])
    .replace(/[\u064B-\u0652\u0640]/g, '')       // tashkeel + tatweel
    .replace(/[أإآ]/g, 'ا').replace(/ى(?=\s|$)/g, 'ي').replace(/ة(?=\s|$)/g, 'ه')
    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/\s+/g, ' ').trim();

  /* number words (Egyptian + MSA) */
  const UNITS = { 'واحد': 1, 'واحده': 1, 'اتنين': 2, 'اثنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'تلات': 3, 'اربعه': 4, 'اربع': 4, 'خمسه': 5, 'خمس': 5, 'سته': 6, 'ست': 6, 'سبعه': 7, 'سبع': 7, 'تمانيه': 8, 'ثمانيه': 8, 'تمن': 8, 'تسعه': 9, 'تسع': 9, 'عشره': 10, 'عشر': 10,
    'حداشر': 11, 'اتناشر': 12, 'تلتاشر': 13, 'اربعتاشر': 14, 'خمستاشر': 15, 'ستاشر': 16, 'سبعتاشر': 17, 'تمنتاشر': 18, 'تسعتاشر': 19,
    'عشرين': 20, 'تلاتين': 30, 'ثلاثين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60, 'سبعين': 70, 'تمانين': 80, 'ثمانين': 80, 'تسعين': 90 };
  const HUND = { 'ميه': 100, 'مية': 100, 'مائه': 100, 'مايه': 100, 'ميت': 100, 'ميتين': 200, 'مئتين': 200, 'تلتميه': 300, 'ثلاثمائه': 300, 'ربعميه': 400, 'اربعمائه': 400, 'خمسميه': 500, 'خمسمائه': 500, 'ستميه': 600, 'سبعميه': 700, 'تمنميه': 800, 'تسعميه': 900 };
  const THOU = { 'الف': 1000, 'الاف': 1000, 'آلاف': 1000, 'الفين': 2000, 'مليون': 1e6 };
  const FRAC = { 'ونص': 0.5, 'نص': 0.5, 'وربع': 0.25, 'الا ربع': -0.25 };

  /** Replace spelled-out numbers ("خمسميه وخمسين", "تلت آلاف") with digits. */
  function wordsToDigits(s) {
    const toks = s.split(' '); const out = []; let acc = null, cur = 0;
    const flush = () => { if (acc !== null) { out.push(String(acc + cur)); acc = null; cur = 0; } };
    for (let i = 0; i < toks.length; i++) {
      let w = toks[i];
      if (w.length > 3 && w[0] === 'ب' && (UNITS[w.slice(1)] != null || HUND[w.slice(1)] != null || THOU[w.slice(1)] != null)) { flush(); out.push('ب'); w = w.slice(1); }
      const hasWa = w.startsWith('و') && w.length > 2 && (UNITS[w.slice(1)] || HUND[w.slice(1)] || THOU[w.slice(1)]);
      if (hasWa) w = w.slice(1);
      if (/^\d+(\.\d+)?$/.test(w) && toks[i + 1] && THOU[toks[i + 1]]) { flush(); acc = 0; cur = Number(w) * THOU[toks[i + 1]]; acc += cur; cur = 0; i++; continue; }
      if (UNITS[w] != null) { if (acc === null) acc = 0; cur += UNITS[w]; continue; }
      if (HUND[w] != null) { if (acc === null) acc = 0; cur = (cur > 0 && cur < 10 && HUND[w] === 100) ? cur * 100 : cur + HUND[w]; continue; }
      if (THOU[w] != null) { if (acc === null) acc = 0; acc += (cur || 1) * THOU[w]; cur = 0; continue; }
      if (acc !== null && (w === 'ونص' || w === 'وربع')) { const base = acc + cur; const unit = base >= 1000 ? 1000 : base >= 100 ? 100 : 1; cur += FRAC[w] * unit; continue; }
      if (acc !== null && w === 'و' && toks[i + 1] && (UNITS[toks[i + 1]] != null || HUND[toks[i + 1]] != null || THOU[toks[i + 1]] != null)) { continue; }
      flush(); out.push(toks[i]);
    }
    flush(); return out.join(' ');
  }

  const KW = {
    income: /(قبضت|قبضنا|استلمت مرتب|المرتب نزل|نزل المرتب|دخلي|دخل لي|جالي|جالى|جاتلي|كسبت|ربحت|حولي|اتحولي|عميل دفع|العميل دفع|اخدت فلوس|اخدت من الشغل|بعت)/,
    lend: /(سلفت|اسلفت|ادين|اديت .* سلف|اقرضت)/,
    borrow: /(استلفت|اتسلفت|اقترضت|خدت سلفه|اخدت سلفه|سلفني|سلفتني)/,
    collect: /(رجعلي|رجع لي|رد لي|ردلي|سددلي|سدد لي|حصلت من|استرديت)/,
    repay: /(سددت|رجعت ل|رديت ل|دفعت قسط|دفعت القسط|سددت القسط)/,
    transfer: /(حولت من|نقلت من|سحبت من .* ل|حطيت .* في|شحنت .* من)/,
    goal_in: /(حوشت|ادخرت|حطيت .* حصاله|حطيت .* للهدف|وفرت .* لل)/
  };

  const CAT_KW = [
    ['food', /(اكل|غدا|غداء|عشا|عشاء|فطار|فطور|بقاله|سوبر ?ماركت|خضار|فاكهه|لحمه|فراخ|عيش|مطعم|كافيه|قهوه|شاي|طلبات|طلب اكل|سندوتش|كشري|فول|بيتزا|برجر|حلويات|مشروب|مياه معدنيه|كارفور|هايبر)/],
    ['transport', /(مواصلات|اوبر|كريم|ديدي|تاكسي|ميكروباص|توك ?توك|مترو|بنزين|سولار|جاز|ركنه|باص|اتوبيس|قطر|تذكره قطر|كارته)/],
    ['shopping', /(هدوم|لبس|قميص|بنطلون|جزمه|كوتشي|شنطه|شوبينج|تسوق|اتسوقت|امازون|نون|شي ?ان)/],
    ['housing', /(ايجار|الايجار|شقه|سكن)/],
    ['bills', /(كهربا|كهرباء|مياه|ميه|غاز|فاتوره|عداد)/],
    ['telecom', /(نت|انترنت|باقه|رصيد|كارت شحن|موبايل|فودافون|اورنج|اتصالات|وي)/],
    ['health', /(دكتور|دكتوره|كشف|دوا|ادويه|صيدليه|تحاليل|اشعه|مستشفي|اسنان)/],
    ['fun', /(سينما|خروجه|فسحه|لعب|بلايستيشن|نادي|جيم|ماتش|كوره)/],
    ['education', /(كورس|دروس|درس|كتاب|كتب|مدرسه|جامعه|كليه|تعليم|مصاريف دراسه)/],
    ['travel', /(سفر|سفريه|طياره|فندق|رحله|تذكره طيران)/],
    ['family', /(البيت|العيله|ماما|بابا|اخويا|اختي|مراتي|الولاد|العيال)/],
    ['subs', /(اشتراك|نتفليكس|سبوتيفاي|شاهد|يوتيوب|ادوبي|كلاود|chatgpt|claude|اب ستور|جوجل بلاي)/i],
    ['maintenance', /(صيانه|تصليح|سباك|كهربائي|نجار|ميكانيكي|غسيل العربيه)/],
    ['emergency', /(طوارئ|طارئ|حادثه)/],
    ['personal', /(حلاق|حلاقه|عطر|برفان|سجاير|شخصي)/],
    ['fees', /(عموله|رسوم|مصاريف تحويل)/]
  ];
  const INC_KW = [
    ['salary', /(مرتب|راتب)/], ['freelance', /(فريلانس|مستقل|عميل|تصميم|لوجو|بوستر|شغل حر)/], ['project', /(مشروع|بروجكت)/],
    ['business', /(بيزنس|محل|شركه|مبيعات|بعت)/], ['bonus', /(مكافاه|بونص|حافز)/], ['gift', /(هديه|عيديه|نقطه)/], ['salary', /قبضت/]
  ];

  function guessAccount(s, accounts, fallbackType) {
    const n = norm(s);
    const byName = accounts.slice().sort((a, b) => (b.name || '').length - (a.name || '').length).find((a) => a.name && n.includes(norm(a.name)));
    if (byName) return byName.id;
    const rules = [[/(فودافون كاش|فودافون|محفظه|اتصالات كاش|اورنج كاش|وي باي)/, 'wallet'], [/(انستا ?باي|instapay)/i, null], [/(بنك|البنك|الحساب|فيزا|كارت|ماستر|atm|مكنه)/i, 'bank'], [/(كاش|نقدي|في ايدي|من جيبي)/, 'cash']];
    for (const [re, t] of rules) if (re.test(n)) {
      if (t === null) { const a = accounts.find((x) => /انستا|insta/i.test(x.name || '')) || accounts.find((x) => x.type === 'bank'); if (a) return a.id; continue; }
      const a = accounts.find((x) => x.type === t); if (a) return a.id;
    }
    const d = accounts.find((a) => a.isDefault) || accounts.find((a) => a.type === (fallbackType || 'cash')) || accounts[0];
    return d ? d.id : '';
  }

  function guessDate(s) {
    const n = norm(s), t = F.today();
    if (/(امبارح|امس|البارحه)/.test(n)) return F.addDays(t, -1);
    if (/(اول امبارح|اول امس)/.test(n)) return F.addDays(t, -2);
    const m = n.match(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:\s*[\/\-]\s*(\d{2,4}))?/);
    if (m) { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : t.slice(0, 4); const d = `${y}-${F.pad(+m[2])}-${F.pad(+m[1])}`; if (!isNaN(F.parseD(d))) return d; }
    return t;
  }

  function findPerson(seg, debts) {
    const n = norm(seg);
    const known = debts.find((d) => d.person && n.includes(norm(d.person)));
    if (known) return { debtId: known.id, person: known.person };
    const m = n.match(/(?:سلفت|اسلفت|استلفت من|اتسلفت من|سلفني|رجعلي|رجع لي|ردلي|رد لي|سددت ل|سددت|رجعت ل|من|ل)\s*(?:ل)?([\u0621-\u064A]{2,}(?:\s[\u0621-\u064A]{2,})?)/);
    if (m) { const p = m[1].replace(/^(ل|ال)(?=[\u0621-\u064A]{3,})/, '').split(' ').filter((w) => !/^(جنيه|جنيهات|ج|كاش|فودافون|بنك|البنك|الف|ميه|النهارده|امبارح)$/.test(w)).join(' ').trim(); if (p) return { debtId: '', person: p }; }
    return { debtId: '', person: '' };
  }

  /** Split a sentence into one chunk per transaction. */
  function splitChunks(s) {
    const VERB = '(?:دفعت|صرفت|اشتريت|جبت|قبضت|سلفت|استلفت|اتسلفت|حولت|سددت|دخلت|جالي|رجعلي|حطيت|حوشت|كمان|خدت|اخدت)';
    const raw = s.split(new RegExp('\\s*[\\n؛;,،]\\s*|\\s+و\\s+|\\s+(?=و\\S)|\\s+(?:وكمان|كمان|وبعدين|بعدين)\\s+'))
      .map((x) => x.trim()).filter(Boolean)
      .map((x) => { const m = x.match(/^و(\S+)/); if (!m) return x; const w = m[1]; const known = new RegExp('^' + VERB + '$').test(w) || CAT_KW.some(([, re]) => re.test(w)) || INC_KW.some(([, re]) => re.test(w)) || Object.values(KW).some((re) => re.test(w)); return known ? x.slice(1) : x; });
    const out = []; let carry = '';
    for (const c of raw) {
      if (/\d/.test(c)) { out.push((carry ? carry + ' ' : '') + c); carry = ''; }
      else carry = (carry ? carry + ' ' : '') + c;
    }
    if (carry) { if (out.length) out[out.length - 1] += ' ' + carry; else out.push(carry); }
    return out;
  }

  function parseLocal(text, S) {
    const t0 = norm(wordsToDigits(norm(text)));
    const date = guessDate(t0);
    const chunks = splitChunks(t0); const out = []; let lastType = null;
    for (const c of chunks) {
      const am = c.match(/(\d+(?:\.\d+)?)\s*(?:k|ك)?\b/i);
      if (!am) continue;
      let amount = Number(am[1]); if (/\d\s*(k|ك)\b/i.test(c)) amount *= 1000;
      if (/الف/.test(c) && amount < 1000 && !/\d{4}/.test(c)) amount *= 1000;
      let type = 'expense';
      for (const k of ['transfer', 'borrow', 'collect', 'repay', 'lend', 'goal_in', 'income']) if (KW[k].test(c)) { type = k; break; }
      if (type === 'expense' && lastType && !/(دفعت|صرفت|اشتريت|جبت|دفع)/.test(c) && lastType !== 'expense' && /^\S*\d/.test(c)) type = lastType;
      lastType = type;
      const d = { type, amount, date, time: new Date().toTimeString().slice(0, 5), note: c, src: 'local' };
      if (type === 'expense') { d.cat = (CAT_KW.find(([, re]) => re.test(c)) || ['other_exp'])[0]; d.from = guessAccount(c, S.accounts, 'cash'); }
      if (type === 'income') { d.cat = (INC_KW.find(([, re]) => re.test(c)) || ['other_inc'])[0]; d.to = guessAccount(c, S.accounts, 'cash'); }
      if (type === 'lend' || type === 'repay') { Object.assign(d, findPerson(c, S.debts)); d.from = guessAccount(c, S.accounts, 'cash'); }
      if (type === 'borrow' || type === 'collect') { Object.assign(d, findPerson(c, S.debts)); d.to = guessAccount(c, S.accounts, 'cash'); }
      if (type === 'goal_in') { const g = S.goals.find((x) => c.includes(norm(x.name))) || S.goals[0]; d.goalId = g ? g.id : ''; d.from = guessAccount(c, S.accounts, 'cash'); }
      if (type === 'transfer') {
        const m = c.match(/من\s+(.+?)\s+(?:ل|الي|علي|في)\s*(.+)/);
        d.from = m ? guessAccount(m[1], S.accounts, 'bank') : guessAccount(c, S.accounts, 'bank');
        d.to = m ? guessAccount(m[2], S.accounts, 'wallet') : (S.accounts.find((a) => a.id !== d.from) || {}).id || '';
      }
      d.note = c.replace(am[0], '').replace(/(^|\s)(جنيه|جنيهات|ج\.?م|ج|ب)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
      out.push(d);
    }
    return out;
  }

  /** Prompt + schema for Claude. Data is minimal: names of accounts/categories/people only. */
  function claudePrompt(text, S) {
    const accounts = S.accounts.map((a) => ({ id: a.id, name: a.name, type: a.type }));
    const people = S.debts.map((d) => ({ debtId: d.id, person: d.person, kind: d.kind }));
    const goals = S.goals.map((g) => ({ goalId: g.id, name: g.name }));
    return `You convert an Egyptian-Arabic note about money into a JSON array of transactions. Today is ${F.today()} (Africa/Cairo). Currency ${(S.settings && S.settings.currency) || 'EGP'}.
Allowed "type": income, expense, transfer, lend (I lent someone), collect (someone repaid me), borrow (I borrowed), repay (I repaid my debt), goal_in (saving into a goal).
Expense "cat" ids: ${F.cats(S, 'expense').map((c) => c.id + '=' + c.name).join(', ')}.
Income "cat" ids: ${F.cats(S, 'income').map((c) => c.id + '=' + c.name).join(', ')}.
Accounts (use ids in "from"/"to"): ${JSON.stringify(accounts)}. If none is mentioned use the cash account for expenses/income.
Known people: ${JSON.stringify(people)}. Goals: ${JSON.stringify(goals)}.
Rules: one object per separate amount. Never invent amounts; skip items with no amount. Words like "امبارح" mean yesterday. Spelled numbers ("خمسميه وخمسين") must become numbers. Transfers between my own accounts are type transfer. Fill "note" with a short Arabic description of the item (not the amount).
Return ONLY JSON: [{"type":"expense","amount":120,"cat":"food","from":"<accountId>","to":"","debtId":"","person":"","goalId":"","date":"YYYY-MM-DD","note":"فطار"}]
Note: "${String(text).replace(/["`$\\]/g, ' ')}"`;
  }

  function cleanClaude(arr, S) {
    if (!Array.isArray(arr)) return [];
    const accIds = new Set(S.accounts.map((a) => a.id));
    return arr.filter((x) => x && F.TYPES[x.type] && Number(x.amount) > 0).slice(0, 30).map((x) => {
      const d = { type: x.type, amount: F.r2(Number(x.amount)), date: /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') ? x.date : F.today(), time: new Date().toTimeString().slice(0, 5), note: String(x.note || '').slice(0, 140), src: 'claude' };
      if (x.cat) d.cat = String(x.cat);
      if (accIds.has(x.from)) d.from = x.from;
      if (accIds.has(x.to)) d.to = x.to;
      if (x.debtId && S.debts.some((z) => z.id === x.debtId)) d.debtId = x.debtId;
      if (x.person) d.person = String(x.person).slice(0, 60);
      if (x.goalId && S.goals.some((z) => z.id === x.goalId)) d.goalId = x.goalId;
      const T = F.TYPES[d.type];
      if (T.from && !d.from) d.from = guessAccount('', S.accounts, d.type === 'transfer' ? 'bank' : 'cash');
      if (T.to && !d.to) d.to = guessAccount('', S.accounts, 'cash');
      return d;
    });
  }

  G.PARSE = { norm, wordsToDigits, parseLocal, claudePrompt, cleanClaude, guessAccount };
})(typeof window !== 'undefined' ? window : globalThis);
