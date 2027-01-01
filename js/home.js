/* 首页：三页签 / 搜索 / 类别页与为你推荐 / 瀑布流与任务卡 / 区域、地址、排序 / 滑动、下拉刷新、回退 */
const Home = (() => {
  'use strict';

  let tb = null, sc = null, kwEl = null, kwclr = null, feedEl = null, placepill = null, sortpill = null, pullind = null;
  let _col = false;
  const rentalMessages = Object.create(null);
  let chatReturn = null;
  function returnToChat() {
    const it = Detail.getCurrent();
    if (!it) return;
    const role = (Store.getChat(it.t) || {}).chatRole;
    Booking.open(it, Detail.getSelection());
    if (role === 'seller') Booking.setRole('seller');
    const cp = $('#chatpage'); if (cp) cp.classList.add('on');
  }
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
    const offers = TaskFlow.offerCount(x);
    const status = TaskFlow.statusOf(x);
    const stCls = status === '招募中' ? '' : (status === '进行中' ? ' st-run' : ' st-done');
    return '<div class="taskcard" data-open="task" data-t="' + esc(x.t) + '" data-p="' + esc(x.num + (x.unit || '')) + '" data-seller="' + esc(x.seller) + '" data-img="' + esc(x.img) + '">' +
      '<div class="tc-top"><span class="tc-st' + stCls + '">' + esc(status) + '</span><span class="tc-time">刚刚</span></div>' +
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

  // ===== 订单页 / 消息页（DOM 动态创建，复用 .chatpage 全屏容器与桌面/安全区规则） =====
  const OWN_STATE = { ordered: '进行中', done: '已完工·待确认', confirmed: '已完成', reviewed: '已评价' };
  const TASK_FLOW = { active: '进行中', done: '已完工·待确认', confirmed: '已完成', reviewed: '已评价' };
  const PENDING = ['ordered', 'active', 'done'];
  const FINISHED = ['confirmed', 'reviewed'];
  let ordersPage = null, messagesPage = null;
  let orderFilter = 'all', msgTab = 'chat';
  let msgReadTotal = 0;                      // 仅内存已读标记，不持久化
  let wasInMessages = false;                 // 是否曾打开消息页（用于新消息红点）
  let handoff = null;                        // 从列表点进聊天/任务页的来源，返回时回到该列表

  function money(v) {
    const n = Number(v);
    if (!isFinite(n)) return 'A$0';
    const cents = Math.round(n * 100);
    let s = cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace(/0$/, '');
    return 'A$' + s;
  }
  function lastText(log) {
    const arr = Array.isArray(log) ? log : [];
    for (let i = arr.length - 1; i >= 0; i--) {
      const t = arr[i] && String(arr[i].text || '').trim();
      if (t) return t;
    }
    return '';
  }
  function sellerOf(title) {
    const s = (DATA.service || []).find(x => x.t === title);
    return (s && s.seller) || '服务者';
  }
  function serviceOf(title) {
    return (DATA.service || []).find(x => x.t === title) || null;
  }
  function orderEntries() {
    const out = [];
    Object.keys(Store.chatStore || {}).forEach(title => {
      const c = Store.chatStore[title];
      if (!c || !OWN_STATE[c.chatState]) return;
      const ord = c.chatOrder || {}, snap = ord.snapshot || c.chatSnapshot || {};
      const q = snap.quote || {};
      out.push({
        kind: 'service', title, typeLabel: '服务',
        other: sellerOf(snap.serviceTitle || title),
        amount: (Number(q.total) || 0) / 100, state: c.chatState, stateLabel: OWN_STATE[c.chatState],
        sub: [ord.time, ord.addr].filter(Boolean).join(' · ')
      });
    });
    (DATA.task || []).forEach(x => {
      if (!x.deal || !TASK_FLOW[x.flow]) return;
      out.push({
        kind: 'task', title: x.t, typeLabel: '任务',
        other: x.deal.by || '服务者',
        amount: Number(TaskFlow.totalOf(x.deal.price)), state: x.flow, stateLabel: TASK_FLOW[x.flow],
        sub: '', task: x
      });
    });
    return out;
  }
  function sortedOrders() {
    return orderEntries().sort((a, b) => {
      const pa = PENDING.indexOf(a.state), pb = PENDING.indexOf(b.state);
      return (pa < 0 ? 1 : 0) - (pb < 0 ? 1 : 0) || pa - pb;
    });
  }
  function chatEntries() {
    const out = [];
    Object.keys(Store.chatStore || {}).forEach(title => {
      const c = Store.chatStore[title];
      if (!c || !c.chatSnapshot) return;
      const snap = c.chatSnapshot;
      const other = sellerOf(snap.serviceTitle || title);
      out.push({
        kind: 'service', title, other, av: Array.from(other)[0] || '服',
        serviceTitle: snap.serviceTitle || title,
        last: lastText(c.chatLog) || (OWN_STATE[c.chatState] || '预约中'),
        stateLabel: OWN_STATE[c.chatState] || '预约中',
        svc: serviceOf(title)
      });
    });
    (DATA.task || []).forEach(x => {
      if (!x.deal || !Array.isArray(x.chatLog) || !x.chatLog.length) return;
      const other = x.deal.by || '服务者';
      out.push({
        kind: 'task', title: x.t, other, av: Array.from(other)[0] || '服',
        serviceTitle: x.t,
        last: lastText(x.chatLog) || (TASK_FLOW[x.flow] || '进行中'),
        stateLabel: TASK_FLOW[x.flow] || '进行中',
        task: x
      });
    });
    return out;
  }
  function sysEntries() {
    const out = [];
    Object.keys(Store.chatStore || {}).forEach(title => {
      const c = Store.chatStore[title];
      if (!c || !Array.isArray(c.chatLog)) return;
      c.chatLog.forEach(m => {
        if (m && m.role === 'sys' && String(m.text || '').trim()) {
          out.push({ title: String(m.text).trim(), source: c.chatSnapshot ? (c.chatSnapshot.serviceTitle || title) : title, tag: '交易' });
        }
      });
    });
    (DATA.task || []).forEach(x => {
      if (!Array.isArray(x.chatLog)) return;
      x.chatLog.forEach(m => {
        if (m && m.role === 'sys' && String(m.text || '').trim()) {
          out.push({ title: String(m.text).trim(), source: x.t, tag: '交易' });
        }
      });
    });
    return out.reverse();
  }
  function counts() {
    return { chat: chatEntries().length, sys: sysEntries().length };
  }
  function messageTotal() {
    let n = 0;
    Object.keys(Store.chatStore || {}).forEach(title => {
      const log = (Store.chatStore[title] || {}).chatLog;
      if (Array.isArray(log)) n += log.filter(m => m && String(m.text || '').trim()).length;
    });
    (DATA.task || []).forEach(x => {
      if (!x.deal) return;
      const log = x.chatLog;
      if (Array.isArray(log)) n += log.filter(m => m && String(m.text || '').trim()).length;
    });
    return n;
  }
  function syncMsgDot() {
    const tab = $('.tab[data-page="messages"]');
    if (!tab) return;
    const total = messageTotal();
    let dot = tab.querySelector('.msgdot');
    const unread = Math.max(0, total - msgReadTotal);
    const show = unread > 0 && (wasInMessages || total > 0);
    if (show) {
      if (!dot) { dot = document.createElement('span'); dot.className = 'msgdot'; tab.appendChild(dot); }
      dot.textContent = unread > 99 ? '99+' : String(unread);
    } else if (dot) dot.remove();
  }
  function createFullPage(id, title) {
    if (document.getElementById(id)) return document.getElementById(id);
    const el = document.createElement('div');
    el.className = 'chatpage listpage';
    el.id = id;
    el.innerHTML = '<div class="lp-head"><span class="back" data-lp-back="1">←</span><b>' + esc(title) + '</b></div>' +
      '<div class="lp-body" id="' + id + '-body"></div>';
    const app = $('.app');
    if (app) app.appendChild(el);
    return el;
  }
  function setTabActive(pg) {
    $$('.tab[data-page]').forEach(x => x.classList.toggle('on', x.dataset.page === pg));
  }
  function closeListPages() {
    if (ordersPage) ordersPage.classList.remove('on');
    if (messagesPage) messagesPage.classList.remove('on');
  }
  function renderOrders() {
    const body = ordersPage && $('#orderspage-body');
    if (!body) return;
    const all = sortedOrders();
    const list = all.filter(x => orderFilter === 'all' || (orderFilter === 'pending' ? PENDING.includes(x.state) : FINISHED.includes(x.state)));
    const chips = [['all', '全部'], ['pending', '进行中'], ['done', '已完成']].map(([k, label]) =>
      '<span class="lp-chip' + (orderFilter === k ? ' on' : '') + '" data-of="' + k + '">' + label + '</span>').join('');
    let h = '<div class="lp-chips">' + chips + '</div>';
    if (!list.length) {
      h += '<div class="lp-empty"><div class="lp-empty-t">还没有订单</div><button type="button" class="sh-btn lp-empty-btn" data-lp-home="1">去首页看看</button></div>';
    } else {
      h += '<div class="lp-list">' + list.map(x =>
        '<div class="lp-card" data-o-kind="' + x.kind + '" data-o-title="' + esc(x.title) + '">' +
          '<div class="lp-card-top"><b>' + esc(x.title) + '</b><span class="lp-st">' + esc(x.stateLabel) + '</span></div>' +
          '<div class="lp-card-meta"><span class="lp-type">' + esc(x.typeLabel) + '</span><span>对方：' + esc(x.other) + '</span></div>' +
          '<div class="lp-card-bot"><span class="lp-sub">' + esc(x.sub) + '</span><strong>' + esc(money(x.amount)) + '</strong></div>' +
        '</div>').join('') + '</div>';
    }
    body.innerHTML = h;
    body.scrollTop = 0;
  }
  function renderMessages() {
    const body = messagesPage && $('#messagespage-body');
    if (!body) return;
    const c = counts();
    const tabs = '<div class="lp-seg"><span class="s' + (msgTab === 'chat' ? ' on' : '') + '" data-mt="chat">私聊 <em>' + c.chat + '</em></span>' +
      '<span class="s' + (msgTab === 'sys' ? ' on' : '') + '" data-mt="sys">系统通知 <em>' + c.sys + '</em></span></div>';
    let h = tabs;
    if (msgTab === 'chat') {
      const list = chatEntries();
      h += list.length
        ? '<div class="lp-list">' + list.map(x =>
            '<div class="lp-card lp-msg" data-m-kind="' + x.kind + '" data-m-title="' + esc(x.title) + '">' +
              '<div class="lp-av">' + esc(x.av) + '</div>' +
              '<div class="lp-msg-main"><div class="lp-msg-top"><b>' + esc(x.other) + '</b><span class="lp-st">' + esc(x.stateLabel) + '</span></div>' +
              '<div class="lp-msg-svc">' + esc(x.serviceTitle) + '</div>' +
              '<div class="lp-msg-last">' + esc(x.last) + '</div></div>' +
            '</div>').join('') + '</div>'
        : '<div class="lp-empty"><div class="lp-empty-t">还没有私聊</div><button type="button" class="sh-btn lp-empty-btn" data-lp-home="1">去首页看看</button></div>';
    } else {
      const list = sysEntries();
      h += list.length
        ? '<div class="lp-list">' + list.map(x =>
            '<div class="lp-card lp-sys"><div class="lp-sys-top"><span class="lp-tag">' + esc(x.tag) + '</span><span class="lp-sys-src">' + esc(x.source) + '</span></div>' +
            '<div class="lp-sys-text">' + esc(x.title) + '</div></div>').join('') + '</div>'
        : '<div class="lp-empty"><div class="lp-empty-t">暂无系统通知</div></div>';
    }
    body.innerHTML = h;
    body.scrollTop = 0;
  }
  function openOrders() {
    if (!ordersPage) ordersPage = createFullPage('orderspage', '订单');
    closeSheets();
    ['chatpage', 'taskpage', 'taskchat', 'userpage', 'mepage', 'svcpage', 'pubpage'].forEach(id => {
      const el = document.getElementById(id); if (el) el.classList.remove('on');
    });
    closeListPages();
    handoff = null;
    setTabActive('orders');
    renderOrders();
    ordersPage.classList.add('on');
  }
  function openMessages() {
    wasInMessages = true;
    if (!messagesPage) messagesPage = createFullPage('messagespage', '消息');
    closeSheets();
    ['chatpage', 'taskpage', 'taskchat', 'userpage', 'mepage', 'svcpage', 'pubpage'].forEach(id => {
      const el = document.getElementById(id); if (el) el.classList.remove('on');
    });
    closeListPages();
    handoff = null;
    setTabActive('messages');
    msgReadTotal = messageTotal();
    syncMsgDot();
    renderMessages();
    messagesPage.classList.add('on');
  }
  function backToHome() {
    closeSheets();
    closeListPages();
    handoff = null;
    setTabActive('home');
    syncMsgDot();
  }
  function openFromList(kind, title) {
    const from = messagesPage && messagesPage.classList.contains('on') ? 'messages'
      : (ordersPage && ordersPage.classList.contains('on') ? 'orders' : null);
    if (kind === 'service') {
      const svc = serviceOf(title);
      if (!svc) return;
      closeListPages();
      handoff = from;
      Booking.open(svc);
    } else {
      const x = (DATA.task || []).find(t => t.t === title);
      if (!x) return;
      closeListPages();
      handoff = from;
      TaskFlow.openByTitle(title);
    }
  }
  function onListPageClick(e) {
    const lp = e.target.closest ? e.target.closest('#orderspage,#messagespage') : null;
    if (!lp) return false;
    if (e.target.closest('[data-lp-back]') || e.target.closest('[data-lp-home]')) { backToHome(); return true; }
    if (e.target.closest('[data-of]')) {
      orderFilter = e.target.closest('[data-of]').dataset.of;
      renderOrders(); return true;
    }
    if (e.target.closest('[data-mt]')) {
      msgTab = e.target.closest('[data-mt]').dataset.mt;
      renderMessages(); syncMsgDot(); return true;
    }
    const oc = e.target.closest('[data-o-title]');
    if (oc) { openFromList(oc.dataset.oKind, oc.dataset.oTitle); return true; }
    const mc = e.target.closest('[data-m-title]');
    if (mc) { openFromList(mc.dataset.mKind, mc.dataset.mTitle); return true; }
    return true;
  }

  function goHomeTab() {
    closeSheets();
    closeListPages();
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
    if (onListPageClick(e)) return;

    const c = e.target.closest('[data-open="detail"],[data-open="task"]');
    if (c) {
      // 任务卡走整页 TaskFlow（#taskpage）；服务 / 二手卡仍走 Detail 弹层（.sheet）
      if (c.dataset.open === 'task' || c.classList.contains('taskcard')) { TaskFlow.openByTitle(c.dataset.t); return; }
      Detail.openSheet(c); return;
    }

    if (e.target.closest('#chatback, #tkchat-back')) {
      const cp = $('#chatpage'); if (cp) cp.classList.remove('on');
      const tc = $('#taskchat'); if (tc) tc.classList.remove('on');
      if (handoff === 'messages' && messagesPage) {
        closeSheets();
        setTabActive('messages');
        renderMessages();
        messagesPage.classList.add('on');
        return;
      }
      if (handoff === 'orders' && ordersPage) {
        closeSheets();
        setTabActive('orders');
        renderOrders();
        ordersPage.classList.add('on');
        return;
      }
      handoff = null;
      if (e.target.closest('#tkchat-back')) {
        const tp = $('#taskpage');
        if (tp && tp.classList.contains('on')) TaskFlow.renderTask();
        else { Home.render(); setTabActive('home'); }
        return;
      }
      const back = chatReturn;
      chatReturn = null;
      if (back) back();
      return;
    }
    if (e.target.closest('#chat-send')) {
      const it = Detail.getCurrent(), msgInp = $('#chat-text');
      if (it && Detail.isRental(it) && $('#chatpage').classList.contains('on')) {
        const v = msgInp ? (msgInp.value || '').trim() : '';
        if (v) {
          (rentalMessages[it.t] = rentalMessages[it.t] || []).push(v);
          msgInp.value = '';
          const box = $('#chat-msgs');
          if (box) box.insertAdjacentHTML('afterbegin', '<div class="msg me">' + esc(v) + '</div>');
        }
        return;
      }
      Booking.handleClick(e);
      return;
    }
    if (e.target.closest('#chat-send') || e.target.closest('#chat-intent') || e.target.closest('#chat-edit') || e.target.closest('#chat-cancel') || e.target.closest('#chat-action')) {
      const it = Detail.getCurrent(), msgInp = $('#chat-text');
      if (it && Detail.isRental(it) && $('#chatpage').classList.contains('on') && !Booking.getCurrent()) {
        if (e.target.closest('#chat-send') && msgInp) {
          const v = (msgInp.value || '').trim();
          if (v) { (rentalMessages[it.t] = rentalMessages[it.t] || []).push(v); msgInp.value = ''; const box = $('#chat-msgs'); if (box) box.insertAdjacentHTML('afterbegin', '<div class="msg me">' + esc(v) + '</div>'); }
        }
        return;
      }
      Booking.handleClick(e);
      return;
    }
    const rp = e.target.closest('#chatrole span');
    if (rp) {
      const it = Detail.getCurrent(), on = $('#chatpage') && $('#chatpage').classList.contains('on');
      if (it && on && !Detail.isRental(it) && Booking.getCurrent()) Booking.setRole(rp.dataset.role);
    }
    if (e.target.closest('#chat-send') || e.target.closest('#chat-edit') || e.target.closest('#chat-cancel') || e.target.closest('#chat-action')) return;
    if (e.target.closest('#chat-send') || e.target.closest('#chat-edit') || e.target.closest('#chat-cancel') || e.target.closest('#chat-action')) return;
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
        if (!it) { showPlaceholder('预约对话'); const mb = $('#menu-body'); if (mb) mb.textContent = '请先打开一个服务详情。'; return; }
        if (Detail.isRental(it)) {
          // 租赁留言与预约对话分开保存，不生成意向单、订单或付款入口。
          closeSheets();
          const nameEl = $('#chat-name'); if (nameEl) nameEl.textContent = (it.seller || '房东') + ' · ' + (it.t || '');
          const intentEl = $('#chat-intent');
          if (intentEl) intentEl.innerHTML = '<div class="intent-h"><b>联系房东</b><span class="st s0">仅留言</span></div><div class="sh-pv">此房源只支持留言咨询，不生成预约单，也不支持下单或付款。</div>';
          $$('#chatrole span').forEach(x => x.classList.toggle('on', x.dataset.role === 'buyer'));
          const msgEl = $('#chat-msgs');
          if (msgEl) msgEl.innerHTML = (rentalMessages[it.t] || []).map(m => '<div class="msg me">' + esc(m) + '</div>').join('') + '<div class="msg sys">请给房东留言，了解房源、看房时间或租期。</div>';
          chatReturn = Booking.getCurrent() ? returnToChat : null;
          const inp = $('#chat-text'); if (inp) inp.value = '';
          const act = $('#chat-action'); if (act) { act.textContent = '仅留言咨询'; act.disabled = true; act.style.opacity = '.5'; }
          const cp = $('#chatpage'); if (cp) cp.classList.add('on');
        } else { chatReturn = null; Booking.open(it, Detail.getSelection()); }
        handoff = null;
        return;
      }
      if (k === 'publish-task') { showPlaceholder('发布任务'); return; }
      showPlaceholder(k);
      return;
    }

    const p = e.target.closest('.tab[data-page]');
    if (p) {
      const pg = p.dataset.page;
      // 「我的」进入私有个人主页 #mepage；订单/消息进入整页；首页回首页
      if (pg === 'profile') {
        $$('.tab[data-page]').forEach(x => x.classList.toggle('on', x === p));
        closeListPages();
        handoff = null;
        if (typeof People !== 'undefined') People.openMe();
        return;
      }
      handoff = null;
      if (pg === 'orders') { openOrders(); return; }
      if (pg === 'messages') { openMessages(); return; }
      goHomeTab();
      return;
    }

    if (e.target.closest('#publish')) { closeListPages(); handoff = null; openSheet('sheet-publish'); }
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
    syncMsgDot();

    sc.addEventListener('scroll', () => {
      const y = sc.scrollTop;
      if (!_col && y > 8) { _col = true; tb.classList.add('collapsed'); }
      else if (_col && y <= 0) { _col = false; tb.classList.remove('collapsed'); }
    }, { passive: true });

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      const el = e.target.closest && e.target.closest('#chatrole span');
      if (el) { e.preventDefault(); el.click(); }
    });

    const regionEl = $('#sheet-region');
    if (regionEl) regionEl.addEventListener('click', onRegionClick);
    const addrEl = $('#sheet-addr');
    if (addrEl) addrEl.addEventListener('click', onAddrClick);

    $$('.seg .s').forEach(e => {
      e.addEventListener('click', () => switchTab(e.dataset.k));
      e.addEventListener('keydown', ev => {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); e.click(); }
      });
    });
    const publishEl = $('#publish');
    if (publishEl) publishEl.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); publishEl.click(); }
    });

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

  return { init, render: renderFeed, renderFeed, switchTab, openOrders, openMessages, refreshLists: () => { syncMsgDot(); if (ordersPage && ordersPage.classList.contains('on')) renderOrders(); if (messagesPage && messagesPage.classList.contains('on')) renderMessages(); } };
})();
