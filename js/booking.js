/* 预约对话：chatStore 恢复；意向单、待买家确认与订单快照都基于首次预约时的规格快照。 */
const Booking = (() => {
  'use strict';

  const ORDER_STATES = ['ordered', 'done', 'confirmed', 'reviewed'];
  const STATE_LABEL = { intent: '预约中', agreed: '已同意', pending_buyer: '待买家确认', ordered: '进行中', done: '已完工·待确认', confirmed: '已完成', reviewed: '已评价' };
  let chatItem = null, chatState = 'intent', chatRole = 'buyer', chatSpec = null;
  let chatSnapshot = null, chatOrder = null, chatLog = [];
  let draft = null, ordSelContacts = [], ordContactVals = {}, pendingAction = null;
  const isOrder = () => ORDER_STATES.includes(chatState);
  const isPreOrder = () => ['intent', 'agreed', 'pending_buyer'].includes(chatState);
  const clone = v => JSON.parse(JSON.stringify(v));
  const chatTotal = () => chatSnapshot ? chatSnapshot.quote.total : 0;
  const chatPush = (role, text) => chatLog.push({ role, text });
  const getCurrent = () => chatItem;

  function sendMessage(text) {
    const v = String(text || '').trim();
    if (!chatItem || !v) return;
    chatPush(chatRole, v);
    renderChat();
    if (typeof Home !== 'undefined' && Home.refreshLists) Home.refreshLists();
  }

  function setRole(role) {
    if (!chatItem || !['buyer', 'seller'].includes(role)) return;
    chatRole = role;
    renderChat();
  }

  function renderChat() {
    const it = chatItem;
    if (!it) return;
    const nameEl = $('#chat-name');
    if (nameEl) nameEl.textContent = (it.seller || '服务者') + ' · ' + (it.t || '');
    $$('#chatrole span').forEach(e => e.classList.toggle('on', e.dataset.role === chatRole));
    const q = chatSnapshot.quote, order = isOrder();
    let h = '<div class="intent-h"><b>' + (order ? '订单信息' : '服务意向单') + '</b><span class="st ' + (chatState === 'intent' || chatState === 'pending_buyer' ? 's0' : 's1') + '">' + esc(STATE_LABEL[chatState] || '') + '</span></div>';
    h += '<div class="ir"><span>服务</span><b>' + esc(chatSnapshot.serviceTitle) + '</b></div>';
    ServiceSpec.selectedItems(chatSnapshot).forEach(r => {
      h += '<div class="ir"><span>' + esc(r.label) + '</span><b>' + esc(r.value) + (r.price === null ? '' : ' · ' + ServiceSpec.money(r.price)) + '</b></div>';
    });
    h += '<div class="ir"><span>数量</span><b>' + esc(chatSnapshot.effectiveQty) + ' ' + esc(chatSnapshot.unit) + '</b></div>';
    if (chatSnapshot.date) h += '<div class="ir"><span>期望日期</span><b>' + esc(chatSnapshot.date) + '</b></div>';
    if (q.overridden) h += '<div class="ir"><span>发布者改价</span><b>' + ServiceSpec.money(q.subtotal) + '</b></div>';
    if (order) {
      h += '<div class="ir"><span>约定时间</span><b>' + esc(chatOrder.time) + '</b></div>';
      h += '<div class="ir"><span>地址</span><b>' + esc(chatOrder.addr) + '</b></div>';
      const ctxt = (chatOrder.contacts || []).map(t => t + '：' + ((chatOrder.contactVals || {})[t] || '')).join(' / ');
      h += '<div class="ir"><span>联系方式</span><b>' + esc(ctxt) + '</b></div>';
    }
    h += '<div class="ir"><span>商品小计</span><b>' + ServiceSpec.money(q.subtotal) + '</b></div>';
    h += '<div class="ir"><span>平台费（' + Math.round(APP_CONFIG.fees.platform_fee_rate * 100) + '%）</span><b>' + ServiceSpec.money(q.fee) + '</b></div>';
    h += '<div class="ir tot"><span>合计</span><b>' + ServiceSpec.money(q.total) + '</b></div>';
    let foot = '';
    if (isPreOrder()) {
      if (chatRole === 'seller' && chatState !== 'pending_buyer') foot += '<span id="chat-edit" role="button" tabindex="0">修改</span>';
      else if (chatRole === 'buyer') foot += '<span id="chat-edit" role="button" tabindex="0">' + (chatState === 'pending_buyer' ? '查看修改内容' : '修改') + '</span>';
      if (chatState !== 'pending_buyer') foot += '<span id="chat-cancel" role="button" tabindex="0">✕ 取消预约</span>';
      else foot += '<span class="muted">等待买家确认表单后下单</span>';
    } else foot = '<span class="muted">已下单，走订单流程</span>';
    h += '<div class="intent-foot">' + foot + '</div>';
    const intentEl = $('#chat-intent'); if (intentEl) intentEl.innerHTML = h;
    const msgsEl = $('#chat-msgs');
    if (msgsEl) msgsEl.innerHTML = chatLog.map(m => {
      if (m.role === 'sys') return '<div class="msg sys">' + esc(m.text) + '</div>';
      return '<div class="msg ' + (m.role === 'buyer' ? 'me' : '') + '"><b class="mwho">' + (m.role === 'buyer' ? '买家' : '发布者') + '</b><div>' + esc(m.text) + '</div></div>';
    }).join('');

    const btn = $('#chat-action');
    let label = '', disabled = false;
    if (chatRole === 'buyer') {
      if (chatState === 'pending_buyer') label = '确认这份表单';
      else if (chatState === 'intent' || chatState === 'agreed') label = '下单';
      else if (chatState === 'ordered' || chatState === 'done') label = '确认完工';
      else if (chatState === 'confirmed') label = '评价';
      else { label = '已评价'; disabled = true; }
    } else if (chatState === 'pending_buyer') { label = '等待买家确认'; disabled = true; }
    else if (chatState === 'intent') label = '同意预约';
    else if (chatState === 'agreed') { label = '等待买家下单'; disabled = true; }
    else if (chatState === 'ordered') label = '完工';
    else if (chatState === 'done') { label = '已通知客户完工'; disabled = true; }
    else { label = '订单已完成'; disabled = true; }
    if (btn) { btn.textContent = label; btn.disabled = disabled; btn.style.opacity = disabled ? '.5' : '1'; }

    Store.saveChat(it.t, {
      chatState, chatRole, chatSpec: clone(chatSpec), chatSnapshot: clone(chatSnapshot),
      chatOrder: chatOrder ? clone(chatOrder) : null, chatLog: chatLog.slice()
    });
    if (typeof Home !== 'undefined' && Home.refreshLists) Home.refreshLists();
  }

  function openChat(it, preset) {
    if (!it || it.cat === '房屋租赁' || !it.spec_pricing) return;
    const saved = Store.getChat(it.t);
    chatItem = it;
    if (saved && saved.chatSnapshot && saved.chatState && STATE_LABEL[saved.chatState]) {
      const st = clone(saved);
      chatState = st.chatState; chatRole = st.chatRole === 'seller' ? 'seller' : 'buyer';
      chatSpec = st.chatSpec || null; chatSnapshot = st.chatSnapshot;
      chatOrder = st.chatOrder || null; chatLog = st.chatLog || [];
    } else {
      const sp = clone(it.spec_pricing);
      chatSpec = ServiceSpec.initialSelection(sp, preset);
      chatSnapshot = ServiceSpec.snapshot(it, sp, chatSpec);
      chatState = 'intent'; chatRole = 'buyer'; chatOrder = null;
      chatLog = [{ role: 'sys', text: '已发起预约，等待发布者同意' }];
    }
    closeSheets();
    renderChat();
    const cp = $('#chatpage'); if (cp) cp.classList.add('on');
  }

  // ===== 下单弹层（只读快照；pending_buyer 不可打开） =====
  function renderOrderContacts() {
    $$('#ord-contacts .sh-chip').forEach(e => e.classList.toggle('on', ordSelContacts.includes(e.dataset.c)));
  }

  function renderOrderContactInputs() {
    const box = $('#ord-contacts-inputs');
    if (!box) return;
    box.innerHTML = ordSelContacts.map(t => {
      const ph = { 电话: '输入手机号', 邮箱: '输入邮箱地址', 微信: '输入微信号', WhatsApp: '输入 WhatsApp 号码' }[t] || '输入' + t;
      return '<div class="of"><label>' + esc(t) + ' 具体号码 / 账号</label><input data-ocv="' + esc(t) + '" placeholder="' + esc(ph) + '" value="' + esc(ordContactVals[t] || '') + '"></div>';
    }).join('');
  }

  function openOrderSheet() {
    if (chatRole !== 'buyer' || !['intent', 'agreed'].includes(chatState) || !chatSnapshot) return false;
    const q = chatSnapshot.quote;
    if (!$('#ord-spec')) {
      $('#ord-total').closest('.of').insertAdjacentHTML('beforebegin',
        '<div class="of" id="ord-breakdown"><div id="ord-spec"></div>' +
        '<div class="ir"><span>商品小计</span><b id="ord-subtotal"></b></div>' +
        '<div class="ir"><span id="ord-fee-label"></span><b id="ord-fee"></b></div></div>');
    }
    $('#ord-fee-label').textContent = '平台费（' + Number((APP_CONFIG.fees.platform_fee_rate * 100).toFixed(6)) + '%）';
    ordSelContacts = []; ordContactVals = {};
    ['#ord-time', '#ord-addr'].forEach(id => { const el = $(id); if (el) el.value = ''; });
    const er = $('#ord-err'); if (er) er.textContent = '';
    const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
    set('#ord-subtotal', ServiceSpec.money(q.subtotal));
    set('#ord-fee', ServiceSpec.money(q.fee));
    set('#ord-total', ServiceSpec.money(q.total));
    const details = $('#ord-spec'); if (details) details.innerHTML = ServiceSpec.selectedItems(chatSnapshot).map(r => '<div class="ir"><span>' + esc(r.label) + '</span><b>' + esc(r.value) + '</b></div>').join('') + '<div class="ir"><span>数量</span><b>' + esc(chatSnapshot.effectiveQty) + ' ' + esc(chatSnapshot.unit) + '</b></div>';
    renderOrderContacts();
    renderOrderContactInputs();
    openSheet('sheet-order');
    return true;
  }

  // ===== 修改意向弹层：只使用快照内的规格和金额，不回读服务最新数据。 =====
  function draftSpec() {
    return draft.spec;
  }

  function renderDraft() {
    const p = draft.spec, sel = draft.sel, box = $('#spec-dims');
    const dims = Object.entries(p.dims || {}).map(([name, opts]) => ({ name, kind: 'dims', items: Object.entries(opts).map(([k, cents]) => [k, k + (cents ? ' +' + ServiceSpec.money(cents) : ' 不加价')]) }));
    const infos = Object.entries(p.infoDims || {}).map(([name, opts]) => ({ name, kind: 'info', items: opts.map(k => [k, k]) }));
    let h = '<div class="of"><label>' + esc(p.baseLabel || '基础选项') + '</label><div class="pubchips" data-specrow="base" data-kind="base">' +
      Object.entries(p.baseMap || {}).map(([k, cents]) => '<span class="pubchip' + (sel.base === k ? ' on' : '') + '" data-k="' + esc(k) + '">' + esc(k + ' ' + ServiceSpec.money(cents)) + '</span>').join('') + '</div></div>';
    const rows = dims.concat(infos);
    h += rows.map((d, i) => '<div class="of"><label>' + esc(d.name) + (ServiceSpec.hoursOnly(p) && d.name === '时长' ? ' · 起步 ' + ServiceSpec.minUnits(p) + ' 小时' : '') + '</label><div class="pubchips" data-specrow="' + i + '" data-kind="' + d.kind + '" data-name="' + esc(d.name) + '">' +
        d.items.map(([k, label]) => '<span class="pubchip' + ((d.kind === 'dims' ? sel.dims[d.name] : sel.info[d.name]) === k ? ' on' : '') + '" data-k="' + esc(k) + '">' + esc(label) + '</span>').join('') + '</div></div>').join('');
    if ((p.addons || []).length) {
      h += '<div class="of"><label>附加项（可多选）</label>' + p.addons.map((a, i) => {
        const entry = sel.addons.find(x => x.name === a.name);
        return '<div class="daddon"><span class="pubchip' + (entry ? ' on' : '') + '" role="checkbox" aria-checked="' + !!entry + '" tabindex="0" data-specaddon="' + esc(a.name) + '">' + esc(a.name) + ' +' + ServiceSpec.money(a.priceCents) + '</span>' +
          (a.qtyEnabled && entry ? '<span class="qty dqty"><button type="button" data-specaqty="' + i + '" data-delta="-1" aria-label="减少' + esc(a.name) + '"' + (entry.qty <= 1 ? ' disabled' : '') + '>−</button><output>' + entry.qty + '</output><button type="button" data-specaqty="' + i + '" data-delta="1" aria-label="增加' + esc(a.name) + '">＋</button></span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    if (box) box.innerHTML = h;
    const qtyEl = $('#spec-qty'); if (qtyEl) qtyEl.textContent = sel.qty;
    const dateEl = $('#spec-date'); if (dateEl) dateEl.value = sel.date || '';
    const pricewrap = $('#spec-pricewrap'); if (pricewrap) pricewrap.style.display = draft.canReprice ? 'block' : 'none';
    const priceEl = $('#spec-price'); if (priceEl) priceEl.value = draft.priceText;
    const qr = $('#spec-qtyrow'); if (qr) qr.style.display = ServiceSpec.fixedQty(p) ? 'none' : '';
    if (qr) qr.querySelector('label').textContent = '数量（' + p.unit + '）' + (p.unit === '小时' ? ' · 起步 ' + ServiceSpec.minUnits(p) + ' 小时' : '');
    const err = $('#spec-err'); if (err) err.textContent = draft.err || '';
    const hint = $('#spec-price-hint'); if (hint) hint.textContent = draft.canReprice ? '留空=按规格价；商品小计不含平台费。' : '';
  }

  function openSpecSheet() {
    if (!chatSnapshot || !chatItem || !isPreOrder()) return;
    if (chatRole === 'seller' && chatState === 'pending_buyer') return;
    if (chatRole === 'buyer' && !['intent', 'agreed'].includes(chatState)) return;
    const spec = clone(chatSnapshot.specPricing || { unit: chatSnapshot.unit, minUnits: chatSnapshot.minUnits });
    if (!chatSnapshot.specPricing) {
    Object.assign(spec, { baseLabel: chatSnapshot.baseLabel, base: { [chatSnapshot.base.name]: chatSnapshot.base.priceCents },
      dims: Object.fromEntries((chatSnapshot.dims || []).map(d => [d.name, { [d.option]: d.priceCents }])),
      infoDims: Object.fromEntries((chatSnapshot.infoDims || []).map(d => [d.name, [d.option]])),
      addons: (chatSnapshot.addons || []).map(a => ({ name: a.name, priceCents: a.priceCents, qtyEnabled: a.qtyEnabled })) });
    }
    spec.baseMap = Object.assign({}, spec.base);
    draft = { spec, sel: ServiceSpec.initialSelection(spec, {
      base: chatSnapshot.base.name,
      dims: Object.fromEntries((chatSnapshot.dims || []).map(d => [d.name, d.option])),
      info: Object.fromEntries((chatSnapshot.infoDims || []).map(d => [d.name, d.option])),
      addons: chatSnapshot.addons, qty: chatSnapshot.qty, date: chatSnapshot.date
    }), canReprice: chatRole === 'seller', priceText: chatSnapshot.priceOverride == null ? '' : (chatSnapshot.priceOverride / 100).toString(), err: '' };
    renderDraft();
    openSheet('sheet-spec');
    const specBox = $('#sheet-spec'); if (specBox) specBox.scrollTop = 0;
  }

  function parseOverride(raw) {
    const s = String(raw == null ? '' : raw).trim();
    if (!s) return { value: null };
    const m = s.match(/^(\d+)(?:\.(\d{1,2}))?$/);
    if (!m) return { error: '请输入非负金额，最多两位小数' };
    const value = Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0'));
    return Number.isSafeInteger(value) ? { value } : { error: '改价金额过大' };
  }

  function saveSpec() {
    if (!draft || !chatItem || !['seller','buyer'].includes(chatRole) || !isPreOrder()) return;
    if (chatRole === 'seller' && chatState === 'pending_buyer') return;
    const sp = draftSpec(), sel = draft.sel;
    if (!ServiceSpec.quote(sp, sel).subtotal) { draft.err = '请完整选择规格和正整数数量'; renderDraft(); return; }
    const next = clone(chatSnapshot), beforeQuote = chatSnapshot.quote;
    const oldSpecItems = ServiceSpec.selectedItems(chatSnapshot);
    const rebuilt = ServiceSpec.snapshot({ t: next.serviceTitle, cat: next.category }, sp, sel);
    const nowItems = ServiceSpec.selectedItems(rebuilt);
    const changed = JSON.stringify(oldSpecItems) !== JSON.stringify(nowItems) || (next.effectiveQty !== rebuilt.effectiveQty && !ServiceSpec.fixedQty(sp));
    const base = changed ? rebuilt : next;
    next.base = base.base; next.dims = base.dims; next.infoDims = base.infoDims; next.addons = base.addons;
    next.specPricing = rebuilt.specPricing;
    next.minUnits = rebuilt.minUnits; next.date = sel.date;
    next.quote = changed || beforeQuote.overridden ? clone(ServiceSpec.quote(sp, sel)) : clone(beforeQuote);
    next.qty = next.quote.qty; next.effectiveQty = next.quote.effectiveQty;
    const parsed = draft.canReprice ? parseOverride(draft.priceText) : { value: null };
    if (parsed.error) { draft.err = parsed.error; renderDraft(); return; }
    let value = parsed.value;
    if (value === next.quote.subtotal) value = null;
    next.priceOverride = value;
    if (next.priceOverride != null) Object.assign(next, ServiceSpec.reprice(next, next.priceOverride));
    if (next.quote.overridden) next.priceOverride = next.quote.subtotal;
    const priceChanged = beforeQuote.subtotal !== next.quote.subtotal;
    chatSnapshot = next;
    chatSpec = clone(sel);
    if (chatRole === 'seller' && priceChanged && ['intent', 'agreed'].includes(chatState)) {
      chatState = 'pending_buyer';
      let reason = '';
      if (next.quote.overridden) reason += '发布者已将商品小计改为 ' + ServiceSpec.money(beforeQuote.subtotal) + ' → ' + ServiceSpec.money(next.quote.subtotal) + '；';
      if (changed) reason += '规格或附加项已变更；';
      else if (beforeQuote.effectiveQty !== next.quote.effectiveQty) reason += '数量已变更；';
      chatPush('sys', reason + '商品小计 ' + ServiceSpec.money(beforeQuote.subtotal) + ' → ' + ServiceSpec.money(next.quote.subtotal) + '，等待买家确认');
    }
    draft = null;
    renderChat();
    closeSheets();
    return true;
  }

  function confirmBuyerForm() {
    if (chatRole !== 'buyer' || chatState !== 'pending_buyer' || !chatSnapshot) return;
    chatState = 'agreed';
    chatPush('sys', '买家已确认表单，锁定商品小计 ' + ServiceSpec.money(chatSnapshot.quote.subtotal) + '，合计 ' + ServiceSpec.money(chatSnapshot.quote.total));
    renderChat();
  }

  function submitOrder() {
    if (chatRole !== 'buyer' || !['intent', 'agreed'].includes(chatState) || !chatSnapshot) return;
    const timeVal = ($('#ord-time') && $('#ord-time').value || '').trim();
    const addrVal = ($('#ord-addr') && $('#ord-addr').value || '').trim();
    const v = Rules.validateOrderInputs({ time: timeVal, addr: addrVal, contacts: ordSelContacts, contactVals: ordContactVals });
    const errEl = $('#ord-err');
    if (!v.ok) { if (errEl) errEl.textContent = v.message; return; }
    if (errEl) errEl.textContent = '';
    chatOrder = { time: timeVal, addr: addrVal, contacts: ordSelContacts.slice(), contactVals: v.values, snapshot: clone(chatSnapshot) };
    chatState = 'ordered';
    chatPush('sys', '已下单并支付 ' + ServiceSpec.money(chatOrder.snapshot.quote.total));
    chatPush('sys', '联系方式已发送给发布者');
    renderChat();
    closeSheets();
  }

  function handleClick(e) {
    if (!chatItem) return;
    if (e.target.closest('#chatrole span')) return;
    if (e.target.closest('#chat-send')) { sendMessage($('#chat-text') && $('#chat-text').value); if ($('#chat-text')) $('#chat-text').value = ''; return; }
    if (e.target.closest('#chat-edit')) { openSpecSheet(); return; }
    if (e.target.closest('#chat-intent')) { if (e.target === e.target.closest('.intent')) openSpecSheet(); return; }
    if (e.target.closest('#chat-cancel')) {
      if (!['intent', 'agreed'].includes(chatState)) return;
      pendingAction = 'cancel'; const t = $('#cf-title'), b = $('#cf-body');
      if (t) t.textContent = '取消预约'; if (b) b.textContent = '确认取消这个预约？';
      openSheet('sheet-confirm'); return;
    }
    if (e.target.closest('#chat-action')) {
      if (chatRole === 'buyer') {
        if (chatState === 'pending_buyer') confirmBuyerForm();
        else if (chatState === 'intent' || chatState === 'agreed') openOrderSheet();
        else if (chatState === 'ordered' || chatState === 'done') {
          pendingAction = 'finish'; const t = $('#cf-title'), b = $('#cf-body');
          if (t) t.textContent = '确认完工';
          if (b) b.textContent = '确认完工，酬劳 ' + ServiceSpec.money(chatOrder.snapshot.quote.total) + ' 将划拨到 ' + chatItem.seller + ' 的账户。';
          openSheet('sheet-confirm');
        } else if (chatState === 'confirmed') openSheet('sheet-eval');
      } else if (chatState === 'intent') {
        chatState = 'agreed'; chatPush('sys', '发布者已同意预约，等待买家下单'); renderChat();
      } else if (chatState === 'ordered') {
        chatState = 'done'; chatPush('sys', '发布者已完工，已通知客户'); renderChat();
      }
      return;
    }
    if (e.target.closest('#ord-pay')) { submitOrder(); return; }
    if (e.target.closest('#cf-ok')) {
      if (pendingAction === 'finish' && chatOrder && chatOrder.snapshot) {
        chatState = 'confirmed'; chatPush('sys', '已确认完工，酬劳已划拨给' + chatItem.seller); renderChat();
      } else if (pendingAction === 'cancel' && chatRole === 'buyer' && ['intent', 'agreed'].includes(chatState)) {
        const cp = $('#chatpage'); if (cp) cp.classList.remove('on');
        Store.deleteChat(chatItem.t); chatItem = null;
        if (typeof Home !== 'undefined' && Home.refreshLists) Home.refreshLists();
      }
      pendingAction = null; closeSheets(); return;
    }
    if (e.target.closest('#cf-cancel')) { pendingAction = null; closeSheets(); return; }
    if (e.target.closest('#eval-submit')) { if (chatRole === 'buyer' && chatState === 'confirmed') { chatState = 'reviewed'; chatPush('sys', '已提交评价，订单完成'); renderChat(); closeSheets(); } return; }
    const et = e.target.closest('#eval-tags .sh-chip'); if (et && chatRole === 'buyer' && chatState === 'confirmed') { et.classList.toggle('on'); return; }
    const oc = e.target.closest('#ord-contacts .sh-chip');
    if (oc && chatRole === 'buyer' && chatState !== 'pending_buyer') {
      const c = oc.dataset.c, ci = ordSelContacts.indexOf(c);
      if (ci >= 0) { ordSelContacts.splice(ci, 1); delete ordContactVals[c]; } else ordSelContacts.push(c);
      renderOrderContacts(); renderOrderContactInputs(); return;
    }
  }

  function specClick(target) {
    if (!draft || !chatItem || !['seller','buyer'].includes(chatRole) || !isPreOrder()) return;
    const chip = target.closest('.pubchip'), row = target.closest('.pubchips');
    if (chip && chip.dataset.specaddon) {
      const n = draft.sel.addons.findIndex(x => x.name === chip.dataset.specaddon);
      if (n >= 0) draft.sel.addons.splice(n, 1); else draft.sel.addons.push({ name: chip.dataset.specaddon, qty: 1 });
      draft.err = ''; renderDraft(); return;
    }
    if (chip && row && row.dataset.kind) {
      const kind = row.dataset.kind, name = row.dataset.name, key = chip.dataset.k;
      if (kind === 'base') draft.sel.base = key;
      else if (kind === 'dims') draft.sel.dims[name] = key;
      else draft.sel.info[name] = key;
      draft.err = ''; renderDraft(); return;
    }
    const aq = target.closest('[data-specaqty]');
    if (aq) {
      const entry = draft.sel.addons.find(x => x.name === draft.spec.addons[Number(aq.dataset.specaqty)].name);
      if (entry) { entry.qty += Number(aq.dataset.delta); if (entry.qty < 1) entry.qty = 1; renderDraft(); }
      return;
    }
    if (target.closest('#spec-qminus')) { if (draft.sel.qty > 1) draft.sel.qty--; renderDraft(); return; }
    if (target.closest('#spec-qplus')) { if (draft.sel.qty < 1000000) draft.sel.qty++; renderDraft(); return; }
    if (target.closest('#spec-save')) { saveSpec(); return; }
  }
  function onDocumentClick(e) {
    const target = e.target && e.target.closest ? e.target : null;
    if (!target) return;
    if (!chatItem || !$('#chatpage').classList.contains('on')) return;
    if (target.closest('#sheet-spec.on')) { specClick(target); return; }
    if (target.closest('#sheet-order.on, #sheet-confirm.on, #sheet-eval.on')) handleClick(e);
    // 聊天页按钮由 Home 转发，避免一次点击被处理两次。
  }
  function onDocumentKeydown(e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'chat-text') {
      if (chatItem && $('#chatpage').classList.contains('on')) { e.preventDefault(); const b = $('#chat-send'); if (b) b.click(); }
      return;
    }
    if (e.key !== ' ' && e.key !== 'Enter') return;
    const el = e.target && e.target.closest && e.target.closest('#spec-dims .pubchip, #chat-intent [role="button"]');
    if (el && chatItem && $('#chatpage').classList.contains('on')) { e.preventDefault(); el.click(); }
  }

  function onDocumentInput(e) {
    const target = e.target;
    if (!target || !target.dataset) return;
    if (target.dataset.ocv) ordContactVals[target.dataset.ocv] = target.value;
    if (!draft) return;
    if (target.id === 'spec-price') draft.priceText = target.value;
    if (target.id === 'spec-date') draft.sel.date = target.value.trim();
  }

  function init() {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
    document.addEventListener('input', onDocumentInput);
  }

  return { init, open: openChat, total: chatTotal, spec: () => chatSpec, order: () => chatOrder, snapshot: () => chatSnapshot,
    openOrder: openOrderSheet, submitOrder, getCurrent, handleClick, setRole, sendMessage };
})();
