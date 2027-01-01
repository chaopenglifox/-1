/* 详情弹层：服务规格单选/多选、实时算价；房屋租赁只联系房东。 */
const Detail = (() => {
  'use strict';

  let curDetail = null, detailSel = null, detailPhotos = [];
  const isRental = it => !!(it && it.cat === '房屋租赁');

  function photoList(it) {
    if (!it) return [];
    if (it.photos && it.photos.length) return it.photos.slice();
    return it.cat && CATIMG[it.cat] ? [CATIMG[it.cat]] : [];
  }

  function renderPhotos(it) {
    detailPhotos = photoList(it);
    const box = $('#dt-photos');
    if (box) box.innerHTML = detailPhotos.map((src, i) => '<div class="dt-photo" data-dphoto="' + i + '"><img src="' + esc(src) + '" alt=""></div>').join('');
  }

  function row(label, group, name, options, selected, hint) {
    return '<div class="drow"><div class="dlabel">' + esc(label) + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</div><div class="sh-chips" role="radiogroup" aria-label="' + esc(label) + '">' +
      options.map(o => '<span class="sh-chip' + (selected === o.k ? ' on' : '') + '" role="radio" aria-checked="' + (selected === o.k) + '" tabindex="0" data-dspec="' + esc(name) + '" data-group="' + group + '" data-k="' + esc(o.k) + '">' + esc(o.label) + '</span>').join('') + '</div></div>';
  }

  function dimsHTML(sp, sel) {
    let h = row(sp.baseLabel || '基础选项', 'base', 'base', Object.entries(sp.base).map(([k, cents]) => ({ k, label: k + ' ' + ServiceSpec.money(cents) })), sel.base);
    ServiceSpec.dimsOf(sp).forEach(([name, opts], i) => {
      const hint = ServiceSpec.hoursOnly(sp) && name === '时长' ? '起步 ' + ServiceSpec.minUnits(sp) + ' 小时' : '';
      h += row(name, 'dims', name, Object.entries(opts).map(([k, cents]) => ({ k, label: k + (cents ? ' +' + ServiceSpec.money(cents) : ' 不加价') })), sel.dims[name], hint);
    });
    ServiceSpec.infoOf(sp).forEach(([name, opts], i) => {
      h += row(name, 'info', name, opts.map(k => ({ k, label: k })), sel.info[name]);
    });
    if (!ServiceSpec.fixedQty(sp)) h += '<div class="drow"><div class="dlabel">数量（' + esc(sp.unit) + '）</div><div class="qty dqty"><button type="button" data-dqty="-1" aria-label="减少数量"' + (sel.qty <= 1 ? ' disabled' : '') + '>−</button><output>' + sel.qty + '</output><button type="button" data-dqty="1" aria-label="增加数量">＋</button></div></div>';
    return h || '<div class="sh-pv">无</div>';
  }

  function renderSpec() {
    const it = curDetail, sp = it && it.spec_pricing, specBox = $('#dt-spec'), addBox = $('#dt-addons');
    if (!detailSel) detailSel = sp ? ServiceSpec.initialSelection(sp) : null;
    const sel = detailSel, action = $('#sheet-detail [data-go]');
    if (action) action.textContent = isRental(it) ? '联系房东' : '预约';
    if (!sp || !sel) {
      if (specBox) specBox.innerHTML = '<div class="sh-pv">' + (isRental(it) ? '联系房东了解房源详情' : '无') + '</div>';
      if (addBox) addBox.innerHTML = '<div class="sh-pv">无</div>';
      updatePrice();
      return;
    }
    if (specBox) specBox.innerHTML = dimsHTML(sp, sel);
    if (addBox) {
      addBox.innerHTML = sp.addons.length ? sp.addons.map((a, i) => {
        const picked = sel.addons.find(x => x.name === a.name);
        return '<div class="daddon"><span class="sh-chip' + (picked ? ' on' : '') + '" role="checkbox" aria-checked="' + !!picked + '" tabindex="0" data-daddon="' + esc(a.name) + '">' + esc(a.name) + ' +' + ServiceSpec.money(a.priceCents) + (a.qtyEnabled ? ' × ' + (picked ? picked.qty : 1) : '') + '</span>' +
          (a.qtyEnabled && picked ? '<span class="qty dqty"><button type="button" data-daddonqty="' + esc(a.name) + '" data-delta="-1" aria-label="减少' + esc(a.name) + '"' + (picked.qty <= 1 ? ' disabled' : '') + '>−</button><output>' + picked.qty + '</output><button type="button" data-daddonqty="' + esc(a.name) + '" data-delta="1" aria-label="增加' + esc(a.name) + '">＋</button></span>' : '') + '</div>';
      }).join('') : '<div class="sh-pv">无</div>';
    }
    updatePrice();
  }

  function updatePrice() {
    const it = curDetail, el = $('#dt-price');
    if (!el) return;
    if (isRental(it) || !it || !it.spec_pricing) { el.textContent = isRental(it) ? '' : (it ? 'A$' + esc(it.num) + esc(it.unit || '') : ''); return; }
    const sp = it.spec_pricing, sel = detailSel || ServiceSpec.initialSelection(sp), q = ServiceSpec.quote(sp, sel);
    let t = '商品小计 ' + ServiceSpec.money(q.subtotal);
    if (ServiceSpec.fixedQty(sp) || q.effectiveQty !== sel.qty) t += ' · 起步 ' + ServiceSpec.minUnits(sp) + ' 小时';
    if (ServiceSpec.fixedQty(sp)) t += '（数量固定 1，按所选时长）';
    else t += ' · ' + sel.qty + ' ' + sp.unit;
    el.textContent = t;
  }

  function openDetailSheet(c) {
    const t = c.dataset.t, seller = c.dataset.seller;
    const it = [].concat(DATA.service, DATA.item, DATA.task).find(x => x.t === t && (!seller || x.seller === seller));
    curDetail = it || null;
    detailSel = null;
    const titleEl = $('#dt-title'); if (titleEl) titleEl.textContent = t;
    const sellerName = seller || (it && it.seller) || '';
    const provEl = $('#dt-prov');
    if (provEl) {
      const u = typeof USERS !== 'undefined' ? (sellerName === '我' ? ME : USERS[sellerName]) : null;
      const done = (u && u.public && u.public.doneCount != null) ? u.public.doneCount : 38;
      provEl.dataset.user = sellerName;
      provEl.textContent = sellerName + ' · 已完成 ' + done + ' 单 ›';
    }
    const desc = (it && (it.desc || it.d)) || '';
    const descEl = $('#dt-desc'); if (descEl) descEl.textContent = desc;
    renderPhotos(it);
    const descSec = $('#dt-desc-sec');
    if (descSec) descSec.style.display = (desc || detailPhotos.length) ? 'block' : 'none';
    const areaEl = $('#dt-area'); if (areaEl) areaEl.textContent = ((it && it.loc) || 'Sydney') + ' 周边 ›';
    renderSpec();
    openSheet('sheet-detail');
  }

  // 从公开人物页返回时重新打开同一张详情；已有选择保留。
  function openCurrent() {
    if (!curDetail) return;
    const prev = detailSel && JSON.parse(JSON.stringify(detailSel));
    openDetailSheet({ dataset: { t: curDetail.t, seller: curDetail.seller || '' } });
    if (prev) { detailSel = prev; renderSpec(); }
  }

  function pickedAddon(ad) {
    const n = ad.dataset.daddon, i = detailSel.addons.findIndex(a => a.name === n);
    if (i >= 0) detailSel.addons.splice(i, 1); else detailSel.addons.push({ name: n, qty: 1 });
    renderSpec();
  }

  function onDocumentClick(e) {
    const qtyButton = e.target.closest('#dt-spec [data-dqty]');
    if (qtyButton && detailSel) {
      detailSel.qty = Math.max(1, Math.min(1000000, detailSel.qty + Number(qtyButton.dataset.dqty)));
      renderSpec();
      return;
    }
    const chip = e.target.closest('#dt-spec [data-dspec]');
    if (chip && detailSel) {
      const group = chip.dataset.group, name = chip.dataset.dspec, key = chip.dataset.k;
      if (group === 'base') detailSel.base = key;
      else if (group === 'dims') detailSel.dims[name] = key;
      else if (group === 'info') detailSel.info[name] = key;
      renderSpec();
      return;
    }
    const ad = e.target.closest('#dt-addons [data-daddon]');
    if (ad && detailSel) {
      pickedAddon(ad);
      return;
    }
    if (e.target.closest('[data-daddonqty]')) {
      const qb = e.target.closest('[data-daddonqty]');
      const entry = detailSel && detailSel.addons.find(a => a.name === qb.dataset.daddonqty);
      if (entry) { entry.qty += Number(qb.dataset.delta); if (entry.qty < 1) entry.qty = 1; renderSpec(); }
      return;
    }
    const ph = e.target.closest('[data-dphoto]');
    if (ph) {
      const src = detailPhotos[+ph.dataset.dphoto];
      if (src) { const img = $('#imgview-img'); if (img) img.src = src; const iv = $('#imgview'); if (iv) iv.classList.add('on'); }
      return;
    }
    if (e.target.closest('#imgview')) { const iv = $('#imgview'); if (iv) iv.classList.remove('on'); }
  }

  function onDocumentKeydown(e) {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    const chip = e.target.closest && e.target.closest('#dt-spec [data-dspec], #dt-addons [data-daddon]');
    if (chip) { e.preventDefault(); chip.click(); }
  }

  function init() {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }

  return { init, openSheet: openDetailSheet, openCurrent, isRental, getCurrent: () => curDetail, getSelection: () => detailSel, photoList };
})();
