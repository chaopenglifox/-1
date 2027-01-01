/* 小红圈网页原型 · 纯规则函数：不碰 DOM、不读写全局状态。金额均为整数分。 */
const ServiceSpec = (() => {
  'use strict';

  const dimsOf = sp => Object.entries((sp && sp.dims) || {});
  const infoOf = sp => Object.entries((sp && sp.infoDims) || {});
  const money = cents => 'A$' + (Number.isInteger(cents) ? cents : 0) / 100;
  const hoursOnly = sp => !!(sp && sp.unit === '小时' && sp.dims && sp.dims['时长']);
  const fixedQty = sp => hoursOnly(sp);
  const minUnits = sp => Math.max(1, Number.isInteger(sp && sp.minUnits) ? sp.minUnits : 1);

  function initialSelection(sp, preset) {
    const p = preset || {};
    const first = obj => Object.keys(obj || {})[0] || '';
    const sel = { base: p.base || first(sp.base), dims: {}, addons: [], qty: 1, date: p.date || '' };
    dimsOf(sp).forEach(([name, opts]) => {
      const keys = Object.keys(opts), zero = keys.find(k => opts[k] === 0);
      const pref = p.dims && p.dims[name];
      sel.dims[name] = keys.includes(pref) ? pref : (zero !== undefined ? zero : keys[0]);
    });
    sel.info = {};
    infoOf(sp).forEach(([name, opts]) => {
      const pref = p.info && p.info[name];
      sel.info[name] = opts.includes(pref) ? pref : opts[0];
    });
    const valid = a => typeof a === 'object' && !Array.isArray(a) && a !== null;
    (Array.isArray(p.addons) ? p.addons : []).forEach(entry => {
      const name = typeof entry === 'string' ? entry : entry && entry.name;
      const addon = (sp.addons || []).find(a => a.name === name);
      if (!addon) return;
      const qty = addon.qtyEnabled && valid(entry) && Number.isInteger(entry.qty) ? entry.qty : 1;
      if (qty > 0) sel.addons.push({ name, qty });
    });
    if (!fixedQty(sp) && Number.isInteger(p.qty) && p.qty > 0) sel.qty = p.qty;
    return sel;
  }

  // 按传入的规格价计算，不回读任何服务对象；无效选择返回 0。
  function quote(sp, sel) {
    const zero = { subtotal: 0, fee: 0, total: 0, unitPrice: 0, qty: fixedQty(sp) ? 1 : sel && sel.qty, effectiveQty: 0, billableQty: 0, baseCents: 0, addons: [] };
    if (!sp || !sel || !Object.prototype.hasOwnProperty.call(sp.base || {}, sel.base)) return zero;
    let unitPrice = sp.base[sel.base];
    if (!Number.isInteger(unitPrice) || unitPrice <= 0) return zero;
    for (const [name, opts] of dimsOf(sp)) {
      if (!Object.prototype.hasOwnProperty.call(opts, (sel.dims || {})[name])) return zero;
      const cents = opts[sel.dims[name]];
      if (!Number.isInteger(cents) || cents < 0) return zero;
      unitPrice += cents;
    }
    for (const [name, opts] of infoOf(sp)) {
      if (!Array.isArray(opts) || !opts.includes((sel.info || {})[name])) return zero;
    }
    let effectiveQty = 1;
    if (!fixedQty(sp)) {
      const q = sel.qty;
      if (!Number.isInteger(q) || q <= 0) return zero;
      effectiveQty = Math.max(q, minUnits(sp));
    }
    const selectedHours = fixedQty(sp) ? Number.parseFloat(sel.dims['时长']) : 0;
    if (fixedQty(sp)) {
      if (!Number.isFinite(selectedHours) || selectedHours <= 0) return zero;
      if (selectedHours < minUnits(sp)) {
        const minimumPrice = sp.dims['时长'][minUnits(sp) + '小时'];
        unitPrice -= sp.dims['时长'][sel.dims['时长']];
        if (minimumPrice !== undefined) {
          if (!Number.isInteger(minimumPrice) || minimumPrice < 0) return zero;
          unitPrice += minimumPrice;
        } else unitPrice += sp.base[sel.base] * (minUnits(sp) - 1);
      }
    }
    const billableQty = fixedQty(sp) ? Math.max(selectedHours, minUnits(sp)) : effectiveQty;
    const picked = sel.addons || [];
    if (!Array.isArray(picked)) return zero;
    const names = picked.map(a => a && a.name);
    if (new Set(names).size !== names.length) return zero;
    const addons = [];
    for (const entry of picked) {
      const def = (sp.addons || []).find(a => a.name === (entry && entry.name));
      const qty = entry.qty;
      if (!def || !Number.isInteger(def.priceCents) || def.priceCents < 0) return zero;
      if (!def.qtyEnabled && qty !== 1) return zero;
      if (def.qtyEnabled && (!Number.isInteger(qty) || qty <= 0)) return zero;
      addons.push({ name: def.name, qty, unitPrice: def.priceCents, lineTotal: def.priceCents * qty });
    }
    const baseCents = unitPrice * effectiveQty;
    const addonCents = addons.reduce((sum, a) => sum + a.lineTotal, 0);
    const subtotal = baseCents + addonCents;
    const rate = APP_CONFIG.fees.platform_fee_rate;
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0 || !Number.isSafeInteger(subtotal)) return zero;
    const fee = Math.round(subtotal * rate);
    return { subtotal, fee, total: subtotal + fee, qty: fixedQty(sp) ? 1 : sel.qty, unitPrice, effectiveQty, billableQty, baseCents, addons };
  }

  function snapshot(item, sp, sel) {
    return {
      specPricing: JSON.parse(JSON.stringify(sp)),
      serviceTitle: item.t, category: item.cat, unit: sp.unit, minUnits: minUnits(sp),
      baseLabel: sp.baseLabel || '基础选项', base: { name: sel.base, priceCents: sp.base[sel.base] },
      dims: dimsOf(sp).map(([name, opts]) => ({ name, option: sel.dims[name], priceCents: opts[sel.dims[name]] })),
      infoDims: infoOf(sp).map(([name, opts]) => ({ name, option: sel.info[name] })),
      addons: (sel.addons || []).map(a => {
        const def = sp.addons.find(d => d.name === a.name);
        return { name: a.name, qty: a.qty, priceCents: def.priceCents, qtyEnabled: def.qtyEnabled };
      }),
      qty: fixedQty(sp) ? 1 : sel.qty, effectiveQty: quote(sp, sel).effectiveQty,
      date: sel.date || '', quote: quote(sp, sel)
    };
  }

  // 改价覆盖商品小计（整数分），平台费重新计算；其他规格与附加项原样保留。
  function reprice(snap, subtotal) {
    const next = JSON.parse(JSON.stringify(snap));
    const q = next.quote;
    q.overridden = subtotal !== q.subtotal;
    q.subtotal = subtotal;
    q.fee = Math.round(subtotal * APP_CONFIG.fees.platform_fee_rate);
    q.total = subtotal + q.fee;
    next.priceOverride = q.overridden ? subtotal : null;
    return next;
  }

  function selectedItems(snap) {
    const rows = [{ label: snap.baseLabel || '基础选项', value: snap.base.name, price: snap.base.priceCents }];
    (snap.dims || []).forEach(d => rows.push({ label: d.name, value: d.option, price: d.priceCents }));
    (snap.infoDims || []).forEach(d => rows.push({ label: d.name, value: d.option, price: null }));
    (snap.addons || []).forEach(a => rows.push({ label: '附加项', value: a.name + (a.qtyEnabled ? ' × ' + a.qty : ''), price: a.priceCents * a.qty }));
    return rows;
  }

  return Object.freeze({ dimsOf, infoOf, money, hoursOnly, fixedQty, minUnits, initialSelection, quote, snapshot, reprice, selectedItems });
})();

const Rules = (() => {
  'use strict';
  function hav(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  function kmFromA(loc, aLoc) {
    if (loc === '线上') return null;
    const a = COORD[aLoc], b = COORD[loc];
    return a && b ? hav(a, b) : null;
  }
  function regionText(rSub, rCity) { return rSub || rCity || '全澳'; }
  function parseQuery(q) {
    let rest = (q || '').trim();
    if (!rest) return { area: null, kw: '' };
    for (const c of Object.keys(CITYSUBS)) if (rest.includes(c)) return { area: { type: 'city', val: c }, kw: rest.replace(c, '').trim() };
    const mm = rest.match(/(?:^|\s)(\d{4})(?=\s|$)/);
    if (mm) { const a = ADDR.find(x => x[1] === mm[1]); if (a) { rest = (rest.slice(0, mm.index) + ' ' + rest.slice(mm.index + mm[0].length)).trim(); return { area: { type: 'sub', val: a[0] }, kw: rest }; } }
    const low = rest.toLowerCase();
    const names = [...new Set(Object.values(CITYSUBS).flat())].sort((a, b) => b.length - a.length);
    for (const nm of names) {
      const i = low.indexOf(nm.toLowerCase());
      if (i >= 0) return { area: { type: 'sub', val: nm }, kw: (rest.slice(0, i) + ' ' + rest.slice(i + nm.length)).trim() };
    }
    return { area: null, kw: rest };
  }
  function cityOf(a) {
    for (const c of Object.keys(CITYSUBS)) if ((CITYSUBS[c] || []).includes(a)) return c;
    return '悉尼';
  }
  function validateOrderInputs(orderOrTime, addrArg, contactsArg, valsArg) {
    const isObj = orderOrTime && typeof orderOrTime === 'object';
    const time = String((isObj ? orderOrTime.time : orderOrTime) || '').trim();
    const addr = String((isObj ? orderOrTime.addr : addrArg) || '').trim();
    const contacts = Array.isArray(isObj ? orderOrTime.contacts : contactsArg) ? (isObj ? orderOrTime.contacts : contactsArg) : [];
    const vals = isObj ? orderOrTime.contactVals : valsArg;
    const errs = [], values = {};
    if (!time) errs.push('约定时间');
    if (!addr) errs.push('服务地址');
    const bad = contacts.filter(t => !String((vals || {})[t] || '').trim());
    if (contacts.length < 1) errs.push('联系方式（至少选一个并填写）');
    else if (bad.length) errs.push('联系方式内容（' + bad.join('、') + '）');
    contacts.forEach(t => { values[t] = String((vals || {})[t] || '').trim(); });
    return { ok: !errs.length, errs, message: errs.length ? '还差：' + errs.join('；') : '', values };
  }
  return Object.freeze({ hav, kmFromA, regionText, parseQuery, cityOf, validateOrderInputs, spec: ServiceSpec });
})();
Object.defineProperty(globalThis, 'ServiceSpec', { value: Rules.spec, writable: true });
