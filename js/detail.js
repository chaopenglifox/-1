/* 详情弹层：按 data-t 在 DATA 中查找；照片/描述置顶；服务范围；规格与加价项动态生成；价格实时变化 */
const Detail = (() => {
  'use strict';

  let curDetail = null;
  let detailSel = null;
  let detailPhotos = [];

  function photoList(it) {
    if (!it) return [];
    if (it.photos && it.photos.length) return it.photos.slice();
    if (it.cat && CATIMG[it.cat]) return [CATIMG[it.cat]];
    return [];
  }

  function renderPhotos(it) {
    const ps = photoList(it);
    detailPhotos = ps;
    const box = $('#dt-photos');
    if (!box) return;
    box.innerHTML = ps.map((src, i) => '<div class="dt-photo" data-dphoto="' + i + '"><img src="' + esc(src) + '" alt=""></div>').join('');
  }

  function row(label, dim, sel, opts) {
    let h = '<div class="drow"><div class="dlabel">' + esc(label) + '</div><div class="sh-chips">';
    opts.forEach(o => {
      h += '<span class="sh-chip' + (sel[dim] === o.k ? ' on' : '') + '" data-dspec="' + esc(dim) + '" data-k="' + esc(o.k) + '">' + esc(o.txt) + '</span>';
    });
    return h + '</div></div>';
  }

  function updatePrice() {
    const it = curDetail;
    const el = $('#dt-price');
    if (!el) return;
    if (!it) { el.textContent = ''; return; }
    el.textContent = 'A$' + Rules.detailTotalFor(it, detailSel || Rules.initialDetailSel(it)) + (it.unit || '');
  }

  function renderSpec() {
    const it = curDetail, sp = it && it.spec;
    const specBox = $('#dt-spec'), addBox = $('#dt-addons');
    if (!detailSel) detailSel = Rules.initialDetailSel(it);
    const sel = detailSel;
    if (!sp || !sp.base) {
      if (specBox) specBox.innerHTML = '<div class="sh-pv">无</div>';
      if (addBox) addBox.innerHTML = '<div class="sh-pv">无</div>';
      updatePrice();
      return;
    }

    const ks = Object.keys(sp.base), hourly = (ks.length === 1 && ks[0] === '1小时');
    let h = '';
    if (hourly) {
      h += row('时长', 'hours', sel, [{ k: '1', txt: '1小时' }].concat(
        Rules.nonEmptyKeys(sp.hours).map(k => ({ k: k, txt: k + '小时 +$' + sp.hours[k] }))
      ));
    } else {
      h += row('房屋类型', 'house', sel, ks.map(k => ({ k: k, txt: Rules.specBaseLabel(k) + (sp.base[k] ? ' A$' + sp.base[k] : '') })));
      h += row('卧室', 'bed', sel, [{ k: '1', txt: '1室' }].concat(
        Rules.nonEmptyKeys(sp.bed).map(k => ({ k: k, txt: k + '室 +$' + sp.bed[k] }))
      ));
      h += row('卫生间', 'bath', sel, [{ k: '1', txt: '1卫' }].concat(
        Rules.nonEmptyKeys(sp.bath).map(k => ({ k: k, txt: k + '卫 +$' + sp.bath[k] }))
      ));
      h += row('厨房', 'kitchen', sel, [{ k: '1', txt: '1厨' }].concat(
        Rules.nonEmptyKeys(sp.kitchen).map(k => ({ k: k, txt: k + '厨 +$' + sp.kitchen[k] }))
      ));
    }
    if (specBox) specBox.innerHTML = h;

    const aks = Rules.nonEmptyKeys(sp.addons);
    if (addBox) {
      if (aks.length) {
        addBox.innerHTML = '<div class="sh-chips">' + aks.map(n =>
          '<span class="sh-chip' + (sel.addons && sel.addons[n] ? ' on' : '') + '" data-daddon="' + esc(n) + '">' + esc(n) + ' +$' + esc(sp.addons[n]) + '</span>'
        ).join('') + '</div>';
      } else {
        addBox.innerHTML = '<div class="sh-pv">无</div>';
      }
    }
    updatePrice();
  }

  function openDetailSheet(c) {
    const t = c.dataset.t;
    const it = [].concat(DATA.service, DATA.item, DATA.task).find(x => x.t === t);
    curDetail = it || null;
    detailSel = null;

    const titleEl = $('#dt-title'); if (titleEl) titleEl.textContent = t;
    const provEl = $('#dt-prov'); if (provEl) provEl.textContent = (c.dataset.seller || '') + ' · 已完成 38 单';

    const desc = (it && (it.desc || it.d)) || '';
    const descEl = $('#dt-desc'); if (descEl) descEl.textContent = desc;
    renderPhotos(it);
    const hasPhoto = detailPhotos.length > 0;
    const descSec = $('#dt-desc-sec');
    if (descSec) descSec.style.display = (desc || hasPhoto) ? 'block' : 'none';

    const areaEl = $('#dt-area');
    if (areaEl) areaEl.textContent = ((it && it.loc) || 'Sydney') + ' 周边 ›';
    renderSpec();
    openSheet('sheet-detail');
  }

  function onDocumentClick(e) {
    const chip = e.target.closest('#dt-spec .sh-chip');
    if (chip) {
      if (!detailSel) detailSel = Rules.initialDetailSel(curDetail);
      const dim = chip.dataset.dspec, k = chip.dataset.k;
      if (dim && k) { detailSel[dim] = k; renderSpec(); }
      return;
    }
    const ad = e.target.closest('#dt-addons .sh-chip');
    if (ad) {
      if (!detailSel) detailSel = Rules.initialDetailSel(curDetail);
      const n = ad.dataset.daddon;
      if (n) {
        detailSel.addons = detailSel.addons || {};
        if (detailSel.addons[n]) delete detailSel.addons[n]; else detailSel.addons[n] = true;
        renderSpec();
      }
      return;
    }
    const ph = e.target.closest('[data-dphoto]');
    if (ph) {
      const src = detailPhotos[+ph.dataset.dphoto];
      if (src) {
        const img = $('#imgview-img'); if (img) img.src = src;
        const iv = $('#imgview'); if (iv) iv.classList.add('on');
      }
      return;
    }
    if (e.target.closest('#imgview')) {
      const iv = $('#imgview'); if (iv) iv.classList.remove('on');
    }
  }

  function init() { document.addEventListener('click', onDocumentClick); }

  return {
    init,
    openSheet: openDetailSheet,
    getCurrent: () => curDetail,
    getSelection: () => detailSel,
    photoList
  };
})();
