/* 小红圈网页原型 · 纯规则函数：不碰 DOM、不读写全局状态。
   页面模块通过 Rules.xxx 调用；Store 里也有读取 myA/rSub/rCity 的薄封装。 */
const Rules = (() => {
  'use strict';

  // 两点球面距离（公里）
  function hav(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
    const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(s));
  }

  // loc 到 aLoc 的距离；线上/无坐标返回 null
  function kmFromA(loc, aLoc) {
    if (loc === '线上') return null;
    const a = COORD[aLoc], b = COORD[loc];
    if (!a || !b) return null;
    return hav(a, b);
  }

  function regionText(rSub, rCity) {
    if (rSub) return rSub;
    if (rCity) return rCity;
    return '全澳';
  }

  // 从搜索词里识别城市 / 州内 suburb / 4 位 postcode，剩下的才是关键词
  function parseQuery(q) {
    let rest = (q || '').trim();
    if (!rest) return { area: null, kw: '' };
    for (const c of Object.keys(CITYSUBS)) {
      if (rest.indexOf(c) >= 0) {
        return { area: { type: 'city', val: c }, kw: rest.replace(c, '').trim() };
      }
    }
    const mm = rest.match(/(?:^|\s)(\d{4})(?=\s|$)/);
    if (mm) {
      const a = ADDR.find(x => x[1] === mm[1]);
      if (a) {
        rest = (rest.slice(0, mm.index) + ' ' + rest.slice(mm.index + mm[0].length)).trim();
        return { area: { type: 'sub', val: a[0] }, kw: rest };
      }
    }
    const low = rest.toLowerCase();
    const names = [...new Set(Object.values(CITYSUBS).flat())].sort((a, b) => b.length - a.length);
    for (const nm of names) {
      if (low.indexOf(nm.toLowerCase()) >= 0) {
        const i = low.indexOf(nm.toLowerCase());
        rest = (rest.slice(0, i) + ' ' + rest.slice(i + nm.length)).trim();
        return { area: { type: 'sub', val: nm }, kw: rest };
      }
    }
    return { area: null, kw: rest };
  }

  function cityOf(a) {
    for (const c of Object.keys(CITYSUBS)) {
      if ((CITYSUBS[c] || []).includes(a)) return c;
    }
    return '悉尼';
  }

  // 清洁服务规格的短标签（意向单 / 详情弹层用）
  function specBaseLabel(k) {
    return k === 'Apartment' ? '公寓' : k === 'House' ? '独立住宅' : k === 'Unit' ? '单元' : k === '1小时' ? '1小时' : k;
  }

  function specDimUnit(dim) {
    return { bed: '室', bath: '卫', kitchen: '厨', hours: '小时' }[dim] || '';
  }

  function nonEmptyKeys(map) {
    const out = [], m = map || {};
    Object.keys(m).forEach(k => { if (m[k] !== '' && m[k] != null) out.push(k); });
    return out;
  }

  function isHourlySpec(sp) {
    const ks = Object.keys((sp && sp.base) || {});
    return ks.length === 1 && ks[0] === '1小时';
  }

  // 清洁「小时清洁」规格：基础价直接按 1小时 计，数量固定 1
  function chatUsesHoursDim(it) {
    return !!(it && it.spec && isHourlySpec(it.spec));
  }

  function addonTotal(sp, chosen) {
    let s = 0;
    const picked = chosen || {};
    Object.keys(picked).forEach(n => {
      if (picked[n]) s += +(sp && sp.addons && sp.addons[n] || 0);
    });
    return s;
  }

  // 预约对话合计：改价覆盖时按 改价×数量；否则（基础价+房间/时长加价）×数量+加价项
  function chatTotalFor(it, spec, priceOverride) {
    if (!it) return 0;
    const sel = spec || {};
    const qty = sel.qty || 1;
    if (priceOverride != null) return priceOverride * qty;
    const sp = it.spec;
    if (!sp || !sp.base) return (+it.num || 0) * qty;
    const base = +(sp.base[sel.house] || 0);
    let add = 0;
    ['bed', 'bath', 'kitchen'].forEach(dim => {
      const v = sel[dim];
      if (v && v !== '1' && sp[dim]) add += +(sp[dim][v] || 0);
    });
    if (sp.hours && sel.hours && sel.hours !== '1') add += +(sp.hours[sel.hours] || 0);
    return (base + add) * qty + addonTotal(sp, sel.addons);
  }

  // 详情弹层合计：与上面同一套公式，详情没有数量选择（qty 默认 1）
  function detailTotalFor(it, sel) {
    if (!it) return 0;
    const sp = it.spec, s = sel || {};
    const qty = s.qty || 1;
    if (!sp || !sp.base) return (+it.num || 0) * qty;
    const base = +(sp.base[s.house] || 0);
    let add = 0;
    ['bed', 'bath', 'kitchen'].forEach(dim => {
      const v = s[dim];
      if (v && v !== '1' && sp[dim]) add += +(sp[dim][v] || 0);
    });
    if (sp.hours && s.hours && s.hours !== '1') add += +(sp.hours[s.hours] || 0);
    return (base + add) * qty + addonTotal(sp, s.addons);
  }

  function initialDetailSel(it) {
    const sel = { house: '', bed: '1', bath: '1', kitchen: '1', hours: '1', addons: {} };
    if (it && it.spec && it.spec.base) sel.house = Object.keys(it.spec.base)[0] || '';
    return sel;
  }

  // 意向单里的规格文案
  function chatSpecText(it, spec) {
    if (!it || !it.spec || !it.spec.base) return '';
    const sp = it.spec, sel = spec || {};
    let t = isHourlySpec(sp)
      ? (sel.hours || '1') + '小时'
      : specBaseLabel(sel.house) + ' · ' + sel.bed + '室 · ' + sel.bath + '卫 · ' + sel.kitchen + '厨';
    const an = Object.keys(sel.addons || {}).filter(n => sel.addons[n]);
    if (an.length) t += ' · ' + an.join('、');
    return t;
  }

  // 下单表单校验：返回 { ok, errs, message, values }
  // 兼容 validateOrderInputs(orderObject) 与 validateOrderInputs(time, addr, contacts, vals)
  function validateOrderInputs(orderOrTime, addrArg, contactsArg, valsArg) {
    let time, addr, contacts, contactVals;
    if (orderOrTime && typeof orderOrTime === 'object') {
      time = orderOrTime.time; addr = orderOrTime.addr; contacts = orderOrTime.contacts; contactVals = orderOrTime.contactVals;
    } else {
      time = orderOrTime; addr = addrArg; contacts = contactsArg; contactVals = valsArg;
    }
    time = String(time || '').trim();
    addr = String(addr || '').trim();
    contacts = Array.isArray(contacts) ? contacts : [];
    const errs = [];
    if (!time) errs.push('约定时间');
    if (!addr) errs.push('服务地址');
    const badC = contacts.filter(t => !String((contactVals || {})[t] || '').trim());
    if (contacts.length < 1) errs.push('联系方式（至少选一个并填写）');
    else if (badC.length) errs.push('联系方式内容（' + badC.join('、') + '）');
    const values = {};
    contacts.forEach(t => { values[t] = String((contactVals || {})[t] || '').trim(); });
    return { ok: !errs.length, errs, message: errs.length ? '还差：' + errs.join('；') : '', values };
  }

  return Object.freeze({
    hav, kmFromA, regionText, parseQuery, cityOf, specBaseLabel, specDimUnit, nonEmptyKeys,
    isHourlySpec, chatUsesHoursDim, addonTotal, chatTotalFor, detailTotalFor, initialDetailSel,
    chatSpecText, validateOrderInputs
  });
})();
