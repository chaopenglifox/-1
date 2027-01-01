/* 任务流程（Airtasker 式）：整页详情 / 报价与报价列表 / 接受报价确认（7% 平台费）/ 任务对话（报价意向单 + 聊天）/ 完工→确认→评价。
   状态按任务标题存在 task 对象上（offers/status/flow/deal/chatLog），并同步 localStorage，返回或刷新后可恢复。 */
const TaskFlow = (() => {
  'use strict';

  const FEE_RATE = APP_CONFIG.fees.platform_fee_rate; // 平台费只在「确认接受报价」页与接单后的意向单里出现
  const LS_KEY = 'xhq_taskflow_v1';
  const SAMPLE_NAMES = ['阿明', 'Kevin', 'Sally', '阿华', 'Lily', 'Jason', '小周', 'Nina'];
  const SAMPLE_MSGS = ['周末有空，可以上门，自带工具。', '有相关经验，时间合适可以马上开始。', '可以先沟通细节，保证做到满意。', '住得不远，可以准时到。'];
  const SAMPLE_BUMPS = [10, 20, 15, 25, 5, 30, 12, 18];
  const FLOW_LABEL = { active: '进行中', done: '已完工·待确认', confirmed: '已完成', reviewed: '已评价' };

  let curTask = null;
  let taskRole = 'worker';             // 演示视角：publisher 发布者 / worker 服务者（默认服务者，可报价；切到发布者可选报价）
  let pendingOfferIdx = -1;
  let quoteMode = 'new';               // new 首次报价 | edit 修改我的报价 | chat 任务对话里改已接受的报价
  let quoteFloor = 0;
  let toastTimer = null;

  // ===== 金额 / 规则 =====
  function budgetOf(x) { return +x.num || 0; }
  function feeOf(price) { return Math.round((+price) * FEE_RATE * 100) / 100; }              // 7% 四舍五入到分
  function totalOf(price) { return Math.round((+price + feeOf(price)) * 100) / 100; }
  function numTxt(n) { return String(Math.round((+n) * 100) / 100); }
  function money(n) {
    const v = Math.round((+n) * 100) / 100;
    const s = (Math.round(v * 100) % 100 === 0) ? String(v) : v.toFixed(2).replace(/0$/, '');
    return 'A$' + s;
  }
  function statusOf(x) { return (x && x.status) || '招募中'; }
  function offerCount(x) { return ((x && x.offers) || []).length; }
  function myOffer(x) { return ((x && x.offers) || []).find(o => o.mine) || null; }
  function acceptedOffer(x) { if (!x || !x.deal || x.deal.offerIdx == null) return null; return (x.offers || [])[x.deal.offerIdx] || null; }
  function taskOf(t) { return DATA.task.find(x => x.t === t) || null; }
  function photoSrc(p) { if (!p) return ''; return (typeof p === 'string') ? p : (p.src || p.url || p.img || ''); }
  function toast(text) {
    const el = $('#toast'); if (!el) return;
    el.textContent = text; el.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 1800);
  }

  // ===== 持久化（in-memory + localStorage） =====
  function persist() {
    try {
      const out = {};
      DATA.task.forEach(x => {
        if (x.flow || myOffer(x)) out[x.t] = { status: x.status, offers: x.offers, flow: x.flow || '', deal: x.deal || null, chatLog: x.chatLog || [] };
      });
      localStorage.setItem(LS_KEY, JSON.stringify(out));
    } catch (err) { /* 无 localStorage 时只保留内存状态 */ }
  }
  function restore() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (err) { saved = null; }
    if (!saved) return;
    DATA.task.forEach(x => {
      const s = saved[x.t];
      if (!s) return;
      if (Array.isArray(s.offers)) x.offers = s.offers;
      if (s.status) x.status = s.status;
      if (s.flow) { x.flow = s.flow; x.deal = s.deal || null; x.chatLog = s.chatLog || []; }
    });
  }

  // ===== 初始化：给任务补报价/状态字段；没报价数据的按 v 里的「N 个报价」生成 N 条示例报价 =====
  function init() {
    DATA.task.forEach(x => {
      if (!Array.isArray(x.offers)) {
        const m = (x.v || '').match(/(\d+)\s*个报价/);
        const n = m ? +m[1] : 0;
        x.offers = [];
        for (let i = 0; i < n; i++) {
          x.offers.push({
            price: budgetOf(x) + SAMPLE_BUMPS[i % SAMPLE_BUMPS.length],
            msg: SAMPLE_MSGS[i % SAMPLE_MSGS.length],
            by: SAMPLE_NAMES[i % SAMPLE_NAMES.length],
            role: '服务者'
          });
        }
      }
      if (!x.status) x.status = '招募中';
      if (x.flow === undefined) x.flow = '';
      if (!Array.isArray(x.chatLog)) x.chatLog = [];
      if (x.deal === undefined) x.deal = null;
    });
    restore();
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }

  // ===== 页面切换 =====
  function renderRole() {
    $$('#tk-role span, #tkchat-role span').forEach(e => e.classList.toggle('on', e.dataset.role === taskRole));
  }

  function openByTitle(t) {
    const x = taskOf(t);
    if (!x) return;
    if (x.flow) openChat(x); else openTask(x);
  }

  function openTask(x) {
    curTask = x;
    renderRole();
    renderTask();
    const body = $('#task-body'); if (body) body.scrollTop = 0;
    const tp = $('#taskpage'); if (tp) tp.classList.add('on');
    const tc = $('#taskchat'); if (tc) tc.classList.remove('on');
  }

  function closeTask() {
    const tp = $('#taskpage'); if (tp) tp.classList.remove('on');
    Home.render();
  }

  function openChat(x) {
    curTask = x;
    const tp = $('#taskpage'); if (tp) tp.classList.remove('on');
    renderRole();
    renderChat();
    const tc = $('#taskchat'); if (tc) tc.classList.add('on');
    const msgs = $('#tk-msgs'); if (msgs) msgs.scrollTop = msgs.scrollHeight;
  }

  // ===== 任务整页详情 =====
  function renderTask() {
    const x = curTask, body = $('#task-body');
    if (!x || !body) return;
    const status = statusOf(x), offers = offerCount(x), mine = myOffer(x);
    const stCls = status === '招募中' ? 'st-recruit' : status === '进行中' ? 'st-run' : 'st-done';
    const photos = (x.photos || []).map(photoSrc).filter(Boolean);

    let h = '<div class="tp-card">';
    h += '<h1 class="tk-title" id="tk-title">' + esc(x.t) + '</h1>';
    h += '<div class="tk-statusrow"><span class="tk-status ' + stCls + '" id="tk-status">' + esc(status) + '</span><span class="tk-count" id="tk-count">' + esc(offers) + ' 个报价</span></div>';
    h += '<div class="tk-budget">预算 <b>A$' + esc(x.num) + esc(x.unit || '') + '</b></div>';
    if (x.loc) h += '<div class="tk-row"><span class="tk-label">位置</span><span class="tk-val" id="tk-loc">' + esc(x.loc === '线上' ? '线上' : x.loc) + '</span></div>';
    if (x.seller) h += '<div class="tk-pub" data-user="' + esc(x.seller) + '" role="button" tabindex="0" aria-label="查看 ' + esc(x.seller) + ' 的主页"><span class="tk-av">' + esc(x.av || '') + '</span><span class="tk-pubname">' + esc(x.seller) + '</span><span class="tc-good">沟通顺畅</span></div>';
    h += '</div>';

    if (x.d || photos.length) {
      h += '<div class="tp-card tk-sec">';
      if (x.d) h += '<div class="tk-h">描述</div><div class="tk-desc" id="tk-desc">' + esc(x.d) + '</div>';
      if (photos.length) h += '<div class="dt-photos tk-photos">' + photos.map((src, i) =>
        '<div class="dt-photo" data-tphoto="' + i + '"><img src="' + esc(src) + '" alt=""></div>').join('') + '</div>';
      h += '</div>';
    }

    h += '<div class="tp-card tk-sec tk-offersec">' +
      '<button class="tk-offersbtn" id="tk-offers-btn">查看 ' + esc(offers) + ' 个报价 ›</button>' +
      (mine ? '<div class="tk-myquote">我的报价 ' + esc(money(mine.price)) + (mine.msg ? ' · ' + esc(mine.msg) : '') + '</div>' : '') +
      '</div>';

    body.innerHTML = h;

    const qb = $('#tk-quote'), ob = $('#tk-openchat');
    if (x.flow) {
      if (qb) qb.style.display = 'none';
      if (ob) { ob.style.display = 'block'; ob.textContent = x.flow === 'active' ? '进入任务对话' : '查看任务对话'; }
    } else {
      if (ob) ob.style.display = 'none';
      if (qb) { qb.style.display = 'block'; qb.textContent = mine ? '修改我的报价' : '报价'; }
    }
  }

  // ===== 报价弹层 =====
  function openQuoteSheet(mode) {
    const x = curTask; if (!x) return;
    const mine = myOffer(x), budget = budgetOf(x);
    let floor = budget, title = '报价', hint = '不能低于发布者的预算 ' + money(budget);
    let price = mine ? mine.price : '', msg = mine ? (mine.msg || '') : '';
    let m = mode || 'new';

    if (m === 'chat') {
      if (!x.deal || x.flow !== 'active' || taskRole !== 'worker') return;
      floor = Math.max(budget, +x.deal.price);
      title = '修改报价'; hint = '只能往高改：不能低于你当前的报价 ' + money(x.deal.price);
      price = x.deal.price; msg = x.deal.msg || '';
    } else if (mine) {
      m = 'edit';
      floor = Math.max(budget, +mine.price);
      title = '修改报价'; hint = '只能往高改：不能低于你当前的报价 ' + money(mine.price);
    }
    quoteMode = m; quoteFloor = floor;

    const tEl = $('#quote-title'), hEl = $('#quote-hint'), pEl = $('#quote-price'), mEl = $('#quote-msg'), eEl = $('#quote-err'), bEl = $('#quote-submit');
    if (tEl) tEl.textContent = title;
    if (hEl) hEl.textContent = hint;
    if (pEl) pEl.value = price;
    if (mEl) mEl.value = msg;
    if (eEl) eEl.textContent = '';
    if (bEl) { bEl.textContent = m === 'new' ? '提交报价' : '保存报价'; bEl.disabled = false; }
    openSheet('sheet-quote');
  }

  function submitQuote() {
    const x = curTask; if (!x) return;
    const pEl = $('#quote-price'), mEl = $('#quote-msg'), eEl = $('#quote-err');
    const raw = ((pEl && pEl.value) || '').trim();
    const msg = ((mEl && mEl.value) || '').trim();
    const p = Number(raw);

    if (!/^\d+(\.\d{1,2})?$/.test(raw) || !isFinite(p) || p <= 0) {
      if (eEl) eEl.textContent = '请输入有效的报价金额（数字，最多两位小数）';
      return;
    }
    if (p + 1e-9 < quoteFloor) {
      if (eEl) eEl.textContent = quoteMode === 'new'
        ? ('报价不能低于发布者的预算 ' + money(budgetOf(x)))
        : ('报价不能低于你当前的报价 ' + money(quoteFloor));
      return;
    }
    if (eEl) eEl.textContent = '';

    if (quoteMode === 'chat') {
      if (x.flow !== 'active' || taskRole !== 'worker' || !x.deal) { closeSheets(); return; }
      x.deal.price = p; x.deal.msg = msg;
      const ao = acceptedOffer(x); if (ao) { ao.price = p; ao.msg = msg; }
      x.chatLog.push({ role: 'sys', text: '服务者已修改报价为 ' + money(p) });
    } else {
      const mine = myOffer(x);
      if (mine) { mine.price = p; mine.msg = msg; }
      else x.offers.push({ price: p, msg: msg, by: '我', role: '服务者', mine: true });
    }

    closeSheets(); persist();
    if (x.flow) renderChat();
    renderTask(); Home.render(); Home.refreshLists();
    toast(quoteMode === 'new' ? '已报价' : '报价已更新');
  }

  // ===== 报价列表弹层 =====
  function openOffers() {
    const x = curTask; if (!x) return;
    const canAccept = taskRole === 'publisher' && statusOf(x) === '招募中';
    const canEdit = taskRole === 'worker' && !x.flow;
    const tEl = $('#offers-title'), sEl = $('#offers-sub'), list = $('#offers-list');
    if (tEl) tEl.textContent = '全部报价';
    if (sEl) sEl.textContent = offerCount(x) + ' 个报价 · ' + (x.flow ? '任务' + statusOf(x) + '，不能再接受报价' : (canAccept ? '选择一位服务者' : '服务者视角只能查看，发布者可接受报价'));
    if (list) list.innerHTML = offerCount(x) ? x.offers.map((o, i) =>
      '<div class="off-row" data-oi="' + i + '">' +
        '<div class="off-top"><b>' + esc(money(o.price)) + '</b>' + (o.mine ? '<span class="off-mine">我的报价</span>' : '') + '</div>' +
        '<div class="off-msg">' + esc(o.msg || '（未留言）') + '</div>' +
        '<div class="off-foot"><span class="off-by">' + esc(o.by || '服务者') + ' · 服务者</span>' +
          (canAccept ? '<button class="off-accept" data-accept="' + i + '">接受这个报价</button>' : '') +
          (canEdit && o.mine ? '<button class="off-accept ghost" data-offedit="' + i + '">修改报价</button>' : '') +
        '</div>' +
      '</div>').join('') : '<div class="sh-pv" style="padding:18px 0">还没有人报价。</div>';
    openSheet('sheet-offers');
  }

  function openAcceptSheet(idx) {
    const x = curTask, o = x && x.offers[idx];
    if (!x || !o || taskRole !== 'publisher' || statusOf(x) !== '招募中') return;
    pendingOfferIdx = idx;
    const by = $('#accept-by'); if (by) by.textContent = '服务者：' + (o.by || '') + (o.msg ? ' · 留言：' + o.msg : '');
    const amount = $('#accept-amount'); if (amount) amount.textContent = money(o.price);
    const fee = $('#accept-fee'); if (fee) fee.textContent = money(feeOf(o.price));
    const total = $('#accept-total'); if (total) total.textContent = money(totalOf(o.price));
    openSheet('sheet-accept');
  }

  function payAccepted() {
    const x = curTask, o = x && x.offers[pendingOfferIdx];
    if (!x || !o || taskRole !== 'publisher' || statusOf(x) !== '招募中') return;
    x.deal = { price: +o.price, msg: o.msg || '', by: o.by || '', offerIdx: pendingOfferIdx };
    x.status = '进行中';
    x.flow = 'active';
    x.chatLog = [{ role: 'sys', text: '发布者已接受报价并支付 ' + money(totalOf(o.price)) + '，任务进入进行中' }];
    pendingOfferIdx = -1;
    closeSheets(); persist();
    renderTask(); Home.render(); Home.refreshLists();
    openChat(x);
    toast('支付成功，任务进行中');
  }

  // ===== 任务对话 =====
  function renderChat() {
    const x = curTask; if (!x || !x.flow) return;
    const nameEl = $('#tkchat-name');
    if (nameEl) nameEl.textContent = (x.seller || '发布者') + ' · ' + x.t;
    renderRole();

    const deal = x.deal || { price: 0, msg: '', by: '' };
    const st = x.flow;
    let h = '<div class="intent-h"><b>报价意向单</b><span class="st ' + (st === 'active' ? 's0' : 's1') + '">' + esc(FLOW_LABEL[st] || '') + '</span></div>';
    h += '<div class="ir"><span>服务</span><b>' + esc(x.t) + '</b></div>';
    h += '<div class="ir"><span>报价金额</span><b>' + esc(money(deal.price)) + '</b></div>';
    if (deal.msg) h += '<div class="ir"><span>留言</span><b>' + esc(deal.msg) + '</b></div>';
    h += '<div class="ir"><span>平台费（7%）</span><b>' + esc(money(feeOf(deal.price))) + '</b></div>';
    h += '<div class="ir tot"><span>合计</span><b>' + esc(money(totalOf(deal.price))) + '</b></div>';

    let foot = '';
    if (st === 'active' && taskRole === 'worker') foot += '<span id="tk-editquote">修改报价</span>';
    foot += '<span id="tk-viewdetail">查看任务详情</span>';
    if (st === 'done') foot += '<span class="muted">等待发布者确认完工</span>';
    h += '<div class="intent-foot">' + foot + '</div>';
    h += '<div class="tk-note">服务者完工后 48 小时内未确认，系统将自动放款。</div>';
    const intentEl = $('#tk-intent'); if (intentEl) intentEl.innerHTML = h;

    const msgsEl = $('#tk-msgs');
    if (msgsEl) {
      msgsEl.innerHTML = (x.chatLog || []).map(m => {
        if (m.role === 'sys') return '<div class="msg sys">' + esc(m.text) + '</div>';
        const isPub = m.role === 'publisher';
        return '<div class="msg' + (isPub ? ' me' : '') + '"><b class="mwho">' + (isPub ? '发布者' : '服务者') + '</b><div>' + esc(m.text) + '</div></div>';
      }).join('');
      msgsEl.scrollTop = msgsEl.scrollHeight;
    }

    const btn = $('#tk-action');
    let label = '', disabled = false;
    if (st === 'active') {
      label = taskRole === 'worker' ? '完工' : '确认完工';
    } else if (st === 'done') {
      if (taskRole === 'worker') { label = '已完工·待确认'; disabled = true; }
      else label = '确认完工';
    } else if (st === 'confirmed') {
      if (taskRole === 'publisher') label = '评价'; else { label = '已完成'; disabled = true; }
    } else {
      label = '已评价'; disabled = true;
    }
    if (btn) { btn.textContent = label; btn.disabled = disabled; btn.style.opacity = disabled ? '.5' : '1'; }
  }

  function sendMsg() {
    const x = curTask; if (!x || !x.flow) return;
    const inp = $('#tk-text');
    const v = inp ? (inp.value || '').trim() : '';
    if (!v) return;
    x.chatLog.push({ role: taskRole, text: v });
    if (inp) inp.value = '';
    persist(); renderChat(); Home.refreshLists();
  }

  function openFinishConfirm() {
    const x = curTask; if (!x || !x.deal) return;
    const t = $('#tk-conf-title'), b = $('#tk-conf-body');
    if (t) t.textContent = '确认完工';
    if (b) b.textContent = '确认完工，酬劳将划拨到对方账户。';
    openSheet('sheet-tconfirm');
  }

  function confirmFinish() {
    const x = curTask; if (!x || (x.flow !== 'active' && x.flow !== 'done')) return;
    x.flow = 'confirmed';
    x.status = '已完成';
    x.chatLog.push({ role: 'sys', text: '发布者已确认完工，酬劳已划拨至服务者账户' });
    persist(); closeSheets();
    renderChat(); renderTask(); Home.render(); Home.refreshLists();
    openEvalSheet();
  }

  function openEvalSheet() {
    $$('#teval-tags .sh-chip').forEach(c => c.classList.remove('on'));
    openSheet('sheet-teval');
  }

  function submitEval() {
    const x = curTask; if (!x || x.flow !== 'confirmed') return;
    const tags = $$('#teval-tags .sh-chip.on').map(c => c.textContent);
    x.flow = 'reviewed';
    x.evalTags = tags;
    x.chatLog.push({ role: 'sys', text: '发布者已提交评价' + (tags.length ? '：' + tags.join('、') : '') + '，任务完成' });
    persist(); closeSheets();
    renderChat(); renderTask(); Home.render(); Home.refreshLists();
    toast('评价已提交');
  }

  // ===== 事件 =====
  function onDocumentClick(e) {
    if (e.target.closest('#tk-back')) { closeTask(); return; }

    const rp = e.target.closest('#tk-role span, #tkchat-role span');
    if (rp) {
      taskRole = rp.dataset.role === 'worker' ? 'worker' : 'publisher';
      renderRole();
      if (curTask && curTask.flow) renderChat();
      if (curTask) renderTask();
      return;
    }

    if (e.target.closest('#tk-quote')) { openQuoteSheet(); return; }
    if (e.target.closest('#tk-openchat')) { if (curTask && curTask.flow) openChat(curTask); return; }
    if (e.target.closest('#tk-offers-btn')) { openOffers(); return; }
    if (e.target.closest('#quote-submit')) { submitQuote(); return; }
    if (e.target.closest('#tkchat-back')) {
      const tc = $('#taskchat'); if (tc) tc.classList.remove('on');
      const tp = $('#taskpage');
      if (tp && tp.classList.contains('on')) renderTask(); else Home.render();
      Home.refreshLists();
      return;
    }
    if (e.target.closest('#tk-send')) { sendMsg(); return; }
    if (e.target.closest('#tk-editquote')) { if (curTask && curTask.flow === 'active' && taskRole === 'worker') openQuoteSheet('chat'); return; }
    if (e.target.closest('#tk-viewdetail')) {
      const tc = $('#taskchat'); if (tc) tc.classList.remove('on');
      if (curTask) openTask(curTask);
      return;
    }

    const acc = e.target.closest('[data-accept]');
    if (acc) { openAcceptSheet(+acc.dataset.accept); return; }
    if (e.target.closest('#accept-pay')) { payAccepted(); return; }
    const offEdit = e.target.closest('[data-offedit]');
    if (offEdit) { openQuoteSheet('edit'); return; }

    if (e.target.closest('#tk-action')) {
      const x = curTask; if (!x || !x.flow) return;
      if (x.flow === 'active') {
        if (taskRole === 'worker') {
          x.flow = 'done';
          x.chatLog.push({ role: 'sys', text: '服务者已完工，等待发布者确认' });
          persist(); renderChat(); renderTask(); Home.render(); Home.refreshLists();
          toast('已完工，等待发布者确认');
        } else openFinishConfirm();
      } else if (x.flow === 'done') {
        if (taskRole === 'publisher') openFinishConfirm();
      } else if (x.flow === 'confirmed') {
        if (taskRole === 'publisher') openEvalSheet();
      }
      return;
    }

    if (e.target.closest('#tk-conf-cancel')) { closeSheets(); return; }
    if (e.target.closest('#tk-conf-ok')) { confirmFinish(); return; }
    const et = e.target.closest('#teval-tags .sh-chip');
    if (et) { et.classList.toggle('on'); return; }
    if (e.target.closest('#teval-submit')) { submitEval(); return; }

    const tph = e.target.closest('[data-tphoto]');
    if (tph) {
      const src = curTask ? photoSrc((curTask.photos || [])[+tph.dataset.tphoto]) : '';
      if (src) {
        const img = $('#imgview-img'); if (img) img.src = src;
        const iv = $('#imgview'); if (iv) iv.classList.add('on');
      }
      return;
    }
  }

  function onDocumentKeydown(e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'tk-text') {
      e.preventDefault();
      sendMsg();
    }
  }

  return {
    init, openByTitle, openTask, openChat, renderTask,
    statusOf, offerCount, money, feeOf, totalOf, FEE_RATE
  };
})();
