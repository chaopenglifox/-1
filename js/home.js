/* 首页：三页签 / 搜索 / 类别页与为你推荐 / 瀑布流与任务卡 / 区域、地址、排序 / 滑动、下拉刷新、回退 */
const Home = (() => {
  'use strict';

  let tb = null, sc = null, kwEl = null, kwclr = null, feedEl = null, placepill = null, sortpill = null, pullind = null;
  let _col = false;
  let tx = 0, ty = 0, pullY = null, pullD = 0;

  const TABS = ['service', 'item', 'task'];

  function cardHTML(x) {
    const unit = x.unit || '';
    return '<div class="card" data-open="detail" data-t="' + esc(x.t) + '" data-p="' + esc(x.num + unit) + '" data-seller="' + esc(x.seller) + '" data-img="' + esc(x.img) + '">' +
      '<div class="img" style="height:' + (+x.h || 120) + 'px;background:' + esc(x.c || '#E5DED3') + '">' +
      '<span class="imgtag">' + esc(x.img) + '</span></div>' +
      '<div class="body"><div class="tt">' + esc(x.t) + '</div>' +
      '<div class="pr"><span class="cur">A$</span><strong>' + esc(x.num) + '</strong>' + (unit ? '<span class="unit">' + esc(unit) + '</span>' : '') + '</div>' +
      '<div class="divider"><span class="who"><span class="avat2">' + esc(x.av) + '</span>' + esc(x.seller) + '</span><span class="locp">' + esc(x.loc) + '</span></div>' +
      '</div></div>';
  }

  function taskCardHTML(x) {
    const m = (x.v || '').match(/(\d+)\s*个报价/);
    const offers = m ? m[1] : '0';
    return '<div class="taskcard" data-open="detail" data-t="' + esc(x.t) + '" data-p="' + esc(x.num + (x.unit || '')) + '" data-seller="' + esc(x.seller) + '" data-img="' + esc(x.img) + '">' +
      '<div class="tc-top"><span class="tc-st">招募中</span><span class="tc-time">刚刚</span></div>' +
      '<div class="tc-main"><span class="tc-title">' + esc(x.t) + '</span><span class="tc-price">A$' + esc(x.num) + '</span></div>' +
      '<div class="tc-desc">' + esc(x.d || '') + '</div>' +
      '<div class="tc-meta">📍 ' + esc(x.loc === '线上' ? '线上' : x.loc) + ' · ' + esc(x.cat || x.sub || '') + '</div>' +
      '<div class="tc-foot"><span class="tc-av">' + esc(x.av) + '</span><span class="tc-good">沟通顺畅</span><span class="tc-off">' + esc(offers) + ' 人已报价</span></div>' +
      '</div>';
  }

  function catIconHTML(c) {
    const im = CATIMG[c] || '';
    const bg = CATBG[c] || '#E5DED3';
    return '<div class="caticon" data-cat="' + esc(c) + '"><span class="cic" style="background:' + esc(bg) + '">' +
      (im ? '<img src="' + esc(im) + '" alt="">' : esc(c[0])) + '</span><span class="cin">' + esc(c) + '</span></div>';
  }

  function recHTML() {
    const base = DATA[Store.curK].slice();
    const countCat = {};
    base.forEach(x => { countCat[x.cat] = (countCat[x.cat] || 0) + 1; });
    const scored = base.slice().sort((a, b) => {
      const da = Store.kmFromA(a.loc), db = Store.kmFromA(b.loc);
      const sa = (countCat[a.cat] || 0) * 100 - (da === null ? 60 : da);
      const sb = (countCat[b.cat] || 0) * 100 - (db === null ? 60 : db);
      return sb - sa;
    });
    const arr = scored.slice(0, 6);
    const a = [], b = [];
    arr.forEach((x, i) => (i % 2 ? b : a).push(cardHTML(x)));
    return '<div class="recblock"><div class="rechead"><b>为你推荐</b><span>猜你喜欢</span></div>' +
      '<div class="recfeed"><div class="col">' + a.join('') + '</div><div class="col">' + b.join('') + '</div></div></div>';
  }

  function buildFilter(kind) {
    const titles = { dist: '距离', sort: '排序' };
    const titleEl = $('#filter-title');
    if (titleEl) titleEl.textContent = titles[kind] || '';
    const arr = kind === 'dist' ? DISTS : SORTS;
    const cur = kind === 'dist' ? Store.distSel : Store.sortSel;
    const list = $('#filterlist');
    if (list) list.innerHTML = arr.map(v => '<div class="fopt' + (cur === v ? ' on' : '') + '" data-kind="' + esc(kind) + '" data-val="' + esc(v) + '">' + esc(v) + '</div>').join('');
    openSheet('sheet-filter');
  }

  function renderAddrList() {
    const input = $('#addrsearch');
    const q = ((input && input.value) || '').trim().toLowerCase();
    let rows;
    if (!q) {
      rows = ADDR.filter(a => HOT.indexOf(a[0]) >= 0).slice(0, 12);
    } else {
      rows = ADDR.filter(a => a[0].toLowerCase().includes(q) || a[1].startsWith(q))
        .sort((a, b) => {
          const xa = (a[0].toLowerCase().startsWith(q) || a[1].startsWith(q)) ? 0 : 1;
          const xb = (b[0].toLowerCase().startsWith(q) || b[1].startsWith(q)) ? 0 : 1;
          return xa - xb || a[0].localeCompare(b[0]);
        }).slice(0, 14);
    }
    const box = $('#addrlist');
    if (!box) return;
    box.innerHTML = rows.length
      ? rows.map(a => '<div class="addrrow" data-a="' + esc(a[0]) + '"><b>' + esc(a[0]) + '</b><span>' + esc(a[1]) + ' ' + esc(a[2]) + '</span></div>').join('')
      : '<div class="rghead">没有找到匹配的 suburb</div>';
  }

  function buildRegionSheet() {
    const av = $('#av');
    if (av) av.textContent = Store.myA;
    const dc = $('#distchips');
    if (dc) dc.innerHTML = ['1公里', '5公里', '10公里', '50公里'].map(v => '<span class="dchip' + (Store.distSel === v ? ' on' : '') + '" data-d="' + v + '">' + v + '</span>').join('');

    let html = '';
    html += '<div class="rg2' + (Store.rCity === '' && Store.rSub === '' ? ' on' : '') + '" data-whole="1">全澳</div>';
    const cities = ['悉尼', '墨尔本', '布里斯班', '珀斯', '阿德莱德'];
    html += '<div class="cityrow">' + cities.map(c => '<span class="citypick' + (Store.rCity === c ? ' on' : '') + '" data-city="' + c + '">' + c + '</span>').join('') + '</div>';

    if (Store.rCity) {
      const hh = APP_CONFIG.hotSuburbsByCity[Store.rCity] || [];
      html += '<div class="rghead">' + esc(Store.rCity) + ' · 热门华人 suburb</div>';
      html += '<div class="hotchips">' + hh.slice(0, 10).map(s => '<span class="hchip' + (Store.rSub === s ? ' on' : '') + '" data-sub="' + esc(s) + '">' + esc(s) + '</span>').join('') + '</div>';
    }

    html += '<div class="alltoggle" id="alltoggle"><span>全部 suburb</span><em>' + (Store.allOpen ? '收起 ▴' : '展开 ▾') + '</em></div>';

    if (Store.allOpen) {
      const list = CITYSUBS[Store.citySel] || [];
      html += '<div class="rghead">' + esc(Store.citySel) + ' · 全部 suburb</div>';
      let last = '', lh = '';
      list.forEach(s => {
        const L = s[0].toUpperCase();
        if (L !== last) { last = L; lh += '<div class="rghead" data-letter="' + esc(L) + '">' + esc(L) + '</div>'; }
        lh += '<div class="rg2' + (Store.rSub === s ? ' on' : '') + '" data-sub="' + esc(s) + '">' + esc(s) + '</div>';
      });
      html += '<div class="regbody"><div class="reglist" id="reglist">' + lh + '</div><div class="regindex" id="regindex"></div></div>';
    }

    const area = $('#regarea');
    if (area) area.innerHTML = html;

    if (Store.allOpen) {
      const list = CITYSUBS[Store.citySel] || [];
      const letters = [...new Set(list.map(s => s[0].toUpperCase()))];
      const idx = $('#regindex');
      if (idx) idx.innerHTML = letters.map(L => '<span data-jump="' + esc(L) + '">' + esc(L) + '</span>').join('');
    }
  }

  function renderFeed() {
    $$('.seg .s').forEach(e => e.classList.toggle('on', e.dataset.k === Store.curK));
    if (!kwEl) return;
    kwEl.placeholder = PH[Store.curK];

    const rawK = (Store.KW[Store.curK] || '').trim();
    const pq = Rules.parseQuery(rawK);
    const k = pq.kw.toLowerCase();
    const isCatPage = (Store.curK === 'service' || Store.curK === 'item') && Store.catSel === '' && !rawK && !Store.rSub && !Store.distSel;

    const filterrow = $('.filterrow');
    if (filterrow) filterrow.style.display = isCatPage ? 'none' : 'flex';

    let matched = DATA[Store.curK].filter(x => !k || (x.t + ' ' + x.v + ' ' + x.img + ' ' + (x.cat || '')).toLowerCase().includes(k));

    if (pq.area) {
      if (pq.area.type === 'city') {
        const sset = CITYSUBS[pq.area.val] || [];
        matched = matched.filter(x => x.loc === '线上' || sset.includes(x.loc));
      } else {
        matched = matched.filter(x => x.loc === pq.area.val || x.loc === '线上');
      }
    }
    if (Store.rSub) matched = matched.filter(x => x.loc === Store.rSub || x.loc === '线上');
    if (Store.rCity) matched = matched.filter(x => x.loc === '线上' || (CITYSUBS[Store.rCity] || []).includes(x.loc));
    if (Store.distSel) {
      const lim = parseFloat(Store.distSel);
      const over = Store.distSel.indexOf('+') >= 0;
      matched = matched.filter(x => {
        if (x.loc === '线上') return true;
        const dd = Store.kmFromA(x.loc);
        if (dd === null) return false;
        return over ? dd > 100 : dd <= lim;
      });
    }
    if (Store.sortSel === '距离最近') {
      matched = matched.slice().sort((a, b) => {
        const da = Store.kmFromA(a.loc), db = Store.kmFromA(b.loc);
        return (da === null ? 9999 : da) - (db === null ? 9999 : db);
      });
    }

    if (isCatPage) {
      const counts = {};
      matched.forEach(x => { (counts[x.cat] = counts[x.cat] || []).push(x); });
      const cats = CATSBY[Store.curK].filter(c => counts[c]).sort((a, b) => counts[b].length - counts[a].length);
      const icons = cats.map(c => catIconHTML(c));
      feedEl.innerHTML = '<div class="catpagewrap">' +
        (cats.length ? '<div class="catgrid2">' + icons.join('') + '</div>' : '<div class="emptyfeed">没有符合条件的结果，试试别的筛选</div>') +
        recHTML() + '</div>';
    } else {
      let arr = matched;
      if (Store.catSel) arr = arr.filter(x => x.cat === Store.catSel);
      if (Store.curK === 'task') {
        feedEl.innerHTML = arr.length
          ? '<div class="tlist">' + arr.map(taskCardHTML).join('') + '</div>'
          : '<div class="emptyfeed">没有符合条件的结果，试试别的筛选</div>';
      } else {
        const a = [], b = [];
        arr.forEach((x, i) => (i % 2 ? b : a).push(cardHTML(x)));
        feedEl.innerHTML = arr.length
          ? '<div class="col">' + a.join('') + '</div><div class="col">' + b.join('') + '</div>'
          : '<div class="emptyfeed">没有符合条件的结果，试试别的筛选</div>';
      }
    }

    if (placepill) placepill.innerHTML = esc(Store.regionText()) + ' <b>▾</b>';
    const ccb = $('#catcrumb');
    if (ccb) {
      if ((Store.curK === 'service' || Store.curK === 'item') && !isCatPage) {
        ccb.style.display = 'inline-flex';
        ccb.textContent = '‹ ' + (Store.catSel || '全部类别');
      } else {
        ccb.style.display = 'none';
      }
    }
    if (sortpill) sortpill.innerHTML = esc(Store.sortSel || '排序') + ' <b>▾</b>';
    if (document.activeElement !== kwEl) kwEl.value = Store.KW[Store.curK];
    if (kwclr) kwclr.style.display = Store.KW[Store.curK] ? 'inline' : 'none';
  }

  function switchTab(k) {
    if (TABS.indexOf(k) < 0) return;
    Store.curK = k;
    Store.catSel = (k === 'service' || k === 'item') ? (Store.tabCat[k] || '') : '';
    renderFeed();
  }

  function showPlaceholder(title) {
    const mt = $('#menu-title'), mb = $('#menu-body');
    if (mt) mt.textContent = title;
    if (mb) mb.textContent = '这一屏还没做，下一步补。';
    openSheet('sheet-menu');
  }

  function goHomeTab() {
    closeSheets();
    if (Store.curK === 'service' || Store.curK === 'item') {
      Store.catSel = '';
      Store.tabCat[Store.curK] = '';
      Store.rSub = '';
      Store.distSel = '';
      Store.KW[Store.curK] = '';
      if (kwEl) kwEl.value = '';
      renderFeed();
    }
    if (sc) sc.scrollTop = 0;
  }

  function onDocumentClick(e) {
    const c = e.target.closest('[data-open="detail"]');
    if (c) { Detail.openSheet(c); return; }

    const cc = e.target.closest('#feed .caticon');
    if (cc) {
      Store.catSel = cc.dataset.cat;
      if (Store.curK === 'service' || Store.curK === 'item') Store.tabCat[Store.curK] = Store.catSel;
      try { history.pushState({ cat: Store.catSel }, ''); } catch (err) { /* file:// 下个别浏览器不允许时仍可正常浏览 */ }
      renderFeed();
      return;
    }

    if (e.target.closest('#placepill')) { Store.allOpen = false; buildRegionSheet(); openSheet('sheet-region'); return; }

    if (e.target.closest('#catcrumb')) {
      Store.catSel = '';
      if (Store.curK === 'service' || Store.curK === 'item') Store.tabCat[Store.curK] = '';
      Store.rSub = '';
      Store.distSel = '';
      Store.KW[Store.curK] = '';
      kwEl.value = '';
      renderFeed();
      return;
    }

    if (e.target.closest('#sortpill')) { buildFilter('sort'); return; }

    const fo = e.target.closest('#sheet-filter .fopt');
    if (fo) {
      const val = fo.dataset.val;
      if (fo.dataset.kind === 'dist') Store.distSel = val; else Store.sortSel = val;
      closeSheets();
      renderFeed();
      return;
    }

    const g = e.target.closest('[data-go]');
    if (g) {
      const k = g.dataset.go;
      if (k === 'publish-item') { Publish.openItem(); return; }
      if (k === 'publish-service') { Publish.openService(); return; }
      if (k === 'chat') {
        const it = Detail.getCurrent();
        if (it) Booking.open(it, Detail.getSelection());
        else showPlaceholder('预约对话');
        if (!it) { const mb = $('#menu-body'); if (mb) mb.textContent = '请先打开一个服务详情。'; }
        return;
      }
      if (k === 'publish-task') { showPlaceholder('发布任务'); return; }
      showPlaceholder(k);
      return;
    }

    const p = e.target.closest('.tab[data-page]');
    if (p) {
      const pg = p.dataset.page;
      $$('.tab[data-page]').forEach(x => x.classList.toggle('on', x === p));
      if (pg !== 'home') {
        showPlaceholder({ orders: '订单', messages: '消息', profile: '我的' }[pg] || pg);
      } else {
        goHomeTab();
      }
      return;
    }

    if (e.target.closest('#publish')) openSheet('sheet-publish');
  }

  // 区域弹层的点击只作用于 #sheet-region 内部；清洁发布里的 hchip/citypick 在 #svcpage 内由 Publish 自己处理
  function onRegionClick(e) {
    const hc = e.target.closest('.hchip');
    if (hc) { Store.rSub = hc.dataset.sub || ''; closeSheets(); renderFeed(); return; }

    if (e.target.closest('#alltoggle')) { Store.allOpen = !Store.allOpen; buildRegionSheet(); return; }

    const rsx = e.target.closest('.rg2');
    if (rsx) {
      if (rsx.dataset.whole) { Store.rCity = ''; Store.rSub = ''; closeSheets(); renderFeed(); return; }
      Store.rSub = rsx.dataset.sub || '';
      closeSheets();
      renderFeed();
      return;
    }

    const cpk = e.target.closest('.citypick');
    if (cpk) {
      Store.rCity = cpk.dataset.city;
      Store.citySel = Store.rCity;
      Store.rSub = '';
      buildRegionSheet();
      renderFeed();
      return;
    }

    if (e.target.closest('#achip')) {
      const as = $('#addrsearch'); if (as) as.value = '';
      renderAddrList();
      openSheet('sheet-addr');
      return;
    }

    const dch = e.target.closest('.dchip');
    if (dch) {
      const dv = dch.dataset.d || '';
      Store.distSel = (Store.distSel === dv ? '' : dv);
      closeSheets();
      renderFeed();
      return;
    }

    const jump = e.target.closest('[data-jump]');
    if (jump) {
      const LL = jump.textContent;
      const el = document.querySelector('#reglist .rghead[data-letter="' + LL + '"]');
      if (el) el.scrollIntoView({ block: 'start' });
    }
  }

  function onAddrClick(e) {
    const arow = e.target.closest('.addrrow');
    if (!arow) return;
    Store.myA = arow.dataset.a;
    renderFeed();
    closeSheets();
    buildRegionSheet();
    openSheet('sheet-region');
  }

  function canPull() {
    const k = (Store.KW[Store.curK] || '').trim();
    return !((Store.curK === 'service' || Store.curK === 'item') && Store.catSel === '' && !k && !Store.rSub && !Store.distSel);
  }

  function init() {
    tb = $('#topbar'); sc = $('#scroll'); kwEl = $('#kw'); kwclr = $('#kwclr');
    feedEl = $('#feed'); placepill = $('#placepill'); sortpill = $('#sortpill'); pullind = $('#pullind');

    sc.addEventListener('scroll', () => {
      const y = sc.scrollTop;
      if (!_col && y > 8) { _col = true; tb.classList.add('collapsed'); }
      else if (_col && y <= 0) { _col = false; tb.classList.remove('collapsed'); }
    }, { passive: true });

    document.addEventListener('click', onDocumentClick);

    const regionEl = $('#sheet-region');
    if (regionEl) regionEl.addEventListener('click', onRegionClick);
    const addrEl = $('#sheet-addr');
    if (addrEl) addrEl.addEventListener('click', onAddrClick);

    $$('.seg .s').forEach(e => e.addEventListener('click', () => switchTab(e.dataset.k)));

    kwEl.addEventListener('input', () => {
      Store.KW[Store.curK] = kwEl.value;
      Store.catSel = '';
      if (Store.curK === 'service' || Store.curK === 'item') Store.tabCat[Store.curK] = '';
      renderFeed();
    });
    kwclr.addEventListener('click', () => {
      Store.KW[Store.curK] = '';
      kwEl.value = '';
      renderFeed();
    });

    const addrsearch = $('#addrsearch');
    if (addrsearch) addrsearch.addEventListener('input', renderAddrList);

    window.addEventListener('popstate', () => {
      if (Store.catSel) {
        Store.catSel = '';
        if (Store.curK === 'service' || Store.curK === 'item') Store.tabCat[Store.curK] = '';
        renderFeed();
      }
    });

    // 触摸横滑切页签（循环）
    sc.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    sc.addEventListener('touchend', e => {
      const t = e.changedTouches[0];
      const dx = t.clientX - tx, dy = t.clientY - ty;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        let i = TABS.indexOf(Store.curK) + (dx < 0 ? 1 : -1);
        i = (i + TABS.length) % TABS.length;
        switchTab(TABS[i]);
        sc.scrollTop = 0;
      }
    }, { passive: true });

    // 触摸下拉刷新（仅商品页/任务可见时，阈值 60px）
    sc.addEventListener('touchstart', e => {
      if (sc.scrollTop <= 0 && canPull()) { pullY = e.touches[0].clientY; pullD = 0; }
      else pullY = null;
    }, { passive: true });
    sc.addEventListener('touchmove', e => {
      if (pullY === null) return;
      const dy = e.touches[0].clientY - pullY;
      if (dy > 0) {
        pullD = dy;
        if (pullind) {
          pullind.classList.add('on');
          pullind.textContent = dy >= 60 ? '松开刷新' : '下拉刷新';
        }
      }
    }, { passive: true });
    sc.addEventListener('touchend', () => {
      if (pullY === null) return;
      pullY = null;
      if (pullD >= 60) {
        if (pullind) pullind.textContent = '刷新中…';
        setTimeout(() => {
          if (pullind) pullind.textContent = '已更新';
          renderFeed();
          setTimeout(() => {
            if (pullind) { pullind.classList.remove('on'); pullind.textContent = '下拉刷新'; }
          }, 600);
        }, 700);
      } else if (pullind) {
        pullind.classList.remove('on');
      }
      pullD = 0;
    });
  }

  return { init, render: renderFeed, renderFeed, switchTab };
})();
