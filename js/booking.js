/* 预约对话：chatStore 恢复 / 买家·发布者角色 / 消息 / 置顶意向单与订单 / 修改意向 / 下单 / 确认 / 评价 */
const Booking = (() => {
  'use strict';

  let chatItem = null, chatState = 'intent', chatRole = 'buyer';
  let chatSpec = { house: '', bed: '1', bath: '1', kitchen: '1', hours: '1', qty: 1, date: '', addons: {} };
  let chatPriceOverride = null;
  let chatOrder = { time: '', addr: '', contacts: [], contactVals: {} };
  let chatLog = [];
  let ordSelContacts = [], ordContactVals = {};
  let pendingAction = null;

  const STATE_LABEL = { intent: '预约中', agreed: '已同意', ordered: '进行中', done: '已完工·待确认', confirmed: '已完成', reviewed: '已评价' };

  function chatBaseHouse(it) {
    if (it && it.spec && it.spec.base) return Object.keys(it.spec.base)[0] || '';
    return '';
  }

  function chatTotal() {
    if (!chatItem) return 0;
    if (Rules.chatUsesHoursDim(chatItem)) chatSpec.qty = 1;
    return Rules.chatTotalFor(chatItem, chatSpec, chatPriceOverride);
  }

  function chatPush(role, text) { chatLog.push({ role: role, text: text }); }

  function renderChat() {
    const it = chatItem;
    if (!it) return;

    const nameEl = $('#chat-name');
    if (nameEl) nameEl.textContent = (it.seller || '服务者') + ' · ' + (it.t || '');
    $$('#chatrole span').forEach(e => e.classList.toggle('on', e.dataset.role === chatRole));

    const isOrder = ['ordered', 'done', 'confirmed', 'reviewed'].indexOf(chatState) >= 0;
    let h = '<div class="intent-h"><b>' + (isOrder ? '订单信息' : '服务意向单') + '</b><span class="st ' + (chatState === 'intent' ? 's0' : 's1') + '">' + esc(STATE_LABEL[chatState] || '') + '</span></div>';
    h += '<div class="ir"><span>服务</span><b>' + esc(it.t) + '</b></div>';
    const stxt = Rules.chatSpecText(it, chatSpec);
    if (stxt) h += '<div class="ir"><span>规格</span><b>' + esc(stxt) + '</b></div>';
    if (!Rules.chatUsesHoursDim(it)) h += '<div class="ir"><span>数量</span><b>' + esc(chatSpec.qty) + '</b></div>';
    if (chatSpec.date) h += '<div class="ir"><span>期望日期</span><b>' + esc(chatSpec.date) + '</b></div>';
    if (isOrder) {
      h += '<div class="ir"><span>约定时间</span><b>' + esc(chatOrder.time) + '</b></div>';
      h += '<div class="ir"><span>地址</span><b>' + esc(chatOrder.addr) + '</b></div>';
      const ctxt = (chatOrder.contacts || []).map(t => t + ((chatOrder.contactVals && chatOrder.contactVals[t]) ? '：' + chatOrder.contactVals[t] : '')).join(' / ');
      h += '<div class="ir"><span>联系方式</span><b>' + esc(ctxt) + '</b></div>';
    }
    h += '<div class="ir tot"><span>合计</span><b>A$' + esc(chatTotal()) + '</b></div>';

    const canCancel = (chatState === 'intent' || chatState === 'agreed');
    h += '<div class="intent-foot">' + (canCancel
      ? '<span id="chat-edit">修改</span><span id="chat-cancel">✕ 取消预约</span>'
      : '<span class="muted">已下单，走订单流程</span>') + '</div>';
    const intentEl = $('#chat-intent');
    if (intentEl) intentEl.innerHTML = h;

    const msgsEl = $('#chat-msgs');
    if (msgsEl) {
      msgsEl.innerHTML = chatLog.map(m => {
        if (m.role === 'sys') return '<div class="msg sys">' + esc(m.text) + '</div>';
        const nm = (m.role === 'buyer') ? '买家' : '发布者';
        return '<div class="msg ' + (m.role === 'buyer' ? 'me' : '') + '"><b class="mwho">' + nm + '</b><div>' + esc(m.text) + '</div></div>';
      }).join('');
    }

    const btn = $('#chat-action');
    let label = '', disabled = false;
    if (chatRole === 'buyer') {
      if (chatState === 'intent' || chatState === 'agreed') label = '下单';
      else if (chatState === 'ordered' || chatState === 'done') label = '确认完工';
      else if (chatState === 'confirmed') label = '评价';
      else { label = '已评价'; disabled = true; }
    } else {
      if (chatState === 'intent') label = '同意预约';
      else if (chatState === 'agreed') { label = '等待买家下单'; disabled = true; }
      else if (chatState === 'ordered') label = '完工';
      else if (chatState === 'done') { label = '已通知客户完工'; disabled = true; }
      else { label = '订单已完成'; disabled = true; }
    }
    if (btn) {
      btn.textContent = label;
      btn.disabled = disabled;
      btn.style.opacity = disabled ? '.5' : '1';
    }

    if (chatItem) {
      Store.saveChat(chatItem.t, {
        chatState: chatState,
        chatRole: chatRole,
        chatPriceOverride: chatPriceOverride,
        chatSpec: JSON.parse(JSON.stringify(chatSpec)),
        chatOrder: JSON.parse(JSON.stringify(chatOrder)),
        chatLog: chatLog.slice()
      });
    }
  }

  function openChat(it, preset) {
    const saved = Store.getChat(it.t);
    chatItem = it;
    if (saved) {
      chatState = saved.chatState;
      chatRole = saved.chatRole;
      chatPriceOverride = saved.chatPriceOverride;
      chatSpec = JSON.parse(JSON.stringify(saved.chatSpec || {}));
      chatOrder = JSON.parse(JSON.stringify(saved.chatOrder || { time: '', addr: '', contacts: [], contactVals: {} }));
      chatLog = (saved.chatLog || []).slice();
      if (!chatSpec.addons) chatSpec.addons = {};
      if (!chatOrder.contacts) chatOrder.contacts = [];
      if (!chatOrder.contactVals) chatOrder.contactVals = {};
    } else {
      chatState = 'intent';
      chatRole = 'buyer';
      chatPriceOverride = null;
      chatSpec = {
        house: (preset && preset.house !== undefined) ? preset.house : chatBaseHouse(it),
        bed: (preset && preset.bed) || '1',
        bath: (preset && preset.bath) || '1',
        kitchen: (preset && preset.kitchen) || '1',
        hours: (preset && preset.hours) || '1',
        qty: 1,
        date: '',
        addons: (preset && preset.addons) ? Object.assign({}, preset.addons) : {}
      };
      chatOrder = { time: '', addr: '', contacts: [], contactVals: {} };
      chatLog = [{ role: 'sys', text: '已发起预约，等待发布者同意' }];
    }
    closeSheets();
    renderChat();
    const cp = $('#chatpage');
    if (cp) cp.classList.add('on');
  }

  // ===== 下单弹层 =====
  function renderOrderContacts() {
    $$('#ord-contacts .sh-chip').forEach(e => e.classList.toggle('on', ordSelContacts.indexOf(e.dataset.c) >= 0));
  }

  function renderOrderContactInputs() {
    const box = $('#ord-contacts-inputs');
    if (!box) return;
    box.innerHTML = ordSelContacts.map(t => {
      const ph = { 电话: '输入手机号', 邮箱: '输入邮箱地址', 微信: '输入微信号', WhatsApp: '输入 WhatsApp 号码' }[t] || ('输入' + t);
      const v = ordContactVals[t] || '';
      return '<div class="of" style="margin-top:8px"><label>' + esc(t) + ' 具体号码 / 账号</label><input data-ocv="' + esc(t) + '" placeholder="' + esc(ph) + '" value="' + esc(v) + '"></div>';
    }).join('');
  }

  function openOrderSheet() {
    ordSelContacts = [];
    ordContactVals = {};
    renderOrderContacts();
    renderOrderContactInputs();
    const er = $('#ord-err'); if (er) er.textContent = '';
    const tot = $('#ord-total'); if (tot) tot.textContent = 'A$' + chatTotal();
    openSheet('sheet-order');
  }

  // ===== 修改意向弹层 =====
  function specChip(label, attrs, on, priceTxt) {
    return '<span class="pubchip' + (on ? ' on' : '') + '" ' + attrs + '>' + esc(label) + (priceTxt ? ' ' + esc(priceTxt) : '') + '</span>';
  }

  function openSpecSheet() {
    const it = chatItem, sp = it && it.spec;
    const box = $('#spec-dims');
    let h = '';
    if (box) {
      if (sp && sp.base) {
        const ks = Object.keys(sp.base), hourly = (ks.length === 1 && ks[0] === '1小时');
        if (hourly) {
          const keys = ['1'].concat(Object.keys(sp.hours || {}).filter(k => sp.hours[k] !== '' && sp.hours[k] != null));
          h += '<div class="of"><label>时长</label><div class="pubchips" data-specrow="hours">' + keys.map(k => {
            const v = (k === '1') ? '' : (sp.hours && sp.hours[k]);
            return specChip(k + '小时', 'data-k="' + esc(k) + '"', (chatSpec.hours || '1') === k, v ? ('+$' + v) : '');
          }).join('') + '</div></div>';
        } else {
          h += '<div class="of"><label>房屋类型</label><div class="pubchips" data-specrow="house">' + ks.map(k =>
            specChip(Rules.specBaseLabel(k), 'data-k="' + esc(k) + '"', chatSpec.house === k, sp.base[k] ? ('A$' + sp.base[k]) : '')
          ).join('') + '</div></div>';
          ['bed', 'bath', 'kitchen'].forEach(dim => {
            const unit = { bed: '室', bath: '卫', kitchen: '厨' }[dim];
            const label = { bed: '卧室', bath: '卫生间', kitchen: '厨房' }[dim];
            const keys = ['1'].concat(Object.keys(sp[dim] || {}).filter(k => sp[dim][k] !== '' && sp[dim][k] != null));
            h += '<div class="of"><label>' + label + '</label><div class="pubchips" data-specrow="' + dim + '">' + keys.map(k => {
              const v = (k === '1') ? '' : (sp[dim] && sp[dim][k]);
              return specChip(k + unit, 'data-k="' + esc(k) + '"', (chatSpec[dim] || '1') === k, v ? ('+$' + v) : '');
            }).join('') + '</div></div>';
          });
        }
        const aks = Object.keys(sp.addons || {}).filter(n => sp.addons[n] !== '' && sp.addons[n] != null);
        if (aks.length) {
          h += '<div class="of"><label>附加项（可多选）</label><div class="pubchips" data-specrow="addons" data-multi="1">' + aks.map(n =>
            specChip(n, 'data-specaddon="' + esc(n) + '"', !!(chatSpec.addons && chatSpec.addons[n]), '+$' + sp.addons[n])
          ).join('') + '</div></div>';
        }
      }
      box.innerHTML = h;
    }

    const qtyEl = $('#spec-qty'); if (qtyEl) qtyEl.textContent = chatSpec.qty;
    const dateEl = $('#spec-date'); if (dateEl) dateEl.value = chatSpec.date || '';
    const pricewrap = $('#spec-pricewrap'); if (pricewrap) pricewrap.style.display = chatRole === 'seller' ? 'block' : 'none';
    const priceEl = $('#spec-price'); if (priceEl) priceEl.value = (chatPriceOverride != null) ? chatPriceOverride : '';
    const qr = $('#spec-qtyrow'); if (qr) qr.style.display = Rules.chatUsesHoursDim(it) ? 'none' : '';
    openSheet('sheet-spec');
  }

  function onDocumentClick(e) {
    if (e.target.closest('#chatback')) {
      const cp = $('#chatpage'); if (cp) cp.classList.remove('on');
      return;
    }

    const rp = e.target.closest('#chatrole span');
    if (rp) { chatRole = rp.dataset.role; renderChat(); return; }

    if (e.target.closest('#chat-action')) {
      if (chatRole === 'buyer') {
        if (chatState === 'intent' || chatState === 'agreed') {
          openOrderSheet();
        } else if (chatState === 'ordered' || chatState === 'done') {
          pendingAction = 'finish';
          const t = $('#cf-title'), b = $('#cf-body');
          if (t) t.textContent = '确认完工';
          if (b) b.textContent = '确认完工，酬劳 A$' + chatTotal() + ' 将划拨到 ' + ((chatItem && chatItem.seller) || '服务者') + ' 的账户。';
          openSheet('sheet-confirm');
        } else if (chatState === 'confirmed') {
          openSheet('sheet-eval');
        }
      } else {
        if (chatState === 'intent') {
          chatState = 'agreed';
          chatPush('sys', '发布者已同意预约，等待买家下单');
          renderChat();
        } else if (chatState === 'ordered') {
          chatState = 'done';
          chatPush('sys', '发布者已完工，已通知客户');
          renderChat();
        }
      }
      return;
    }

    if (e.target.closest('#chat-send')) {
      const inp = $('#chat-text');
      const v = inp ? (inp.value || '').trim() : '';
      if (v) { chatPush(chatRole, v); if (inp) inp.value = ''; renderChat(); }
      return;
    }

    if (e.target.closest('#chat-edit')) { openSpecSheet(); return; }

    if (e.target.closest('#chat-cancel')) {
      pendingAction = 'cancel';
      const t = $('#cf-title'), b = $('#cf-body');
      if (t) t.textContent = '取消预约';
      if (b) b.textContent = '确认取消这个预约？';
      openSheet('sheet-confirm');
      return;
    }

    if (e.target.closest('#chat-intent')) {
      if (chatState === 'intent' || chatState === 'agreed') openSpecSheet();
      return;
    }

    const chip = e.target.closest('#spec-dims .pubchip');
    if (chip) {
      const row = chip.closest('.pubchips');
      if (row.dataset.multi === '1') chip.classList.toggle('on');
      else {
        row.querySelectorAll('.pubchip').forEach(x => x.classList.remove('on'));
        chip.classList.add('on');
      }
      return;
    }

    if (e.target.closest('#spec-qminus')) {
      const el = $('#spec-qty'); const q = +(el ? el.textContent : 1);
      if (q > 1 && el) el.textContent = q - 1;
      return;
    }
    if (e.target.closest('#spec-qplus')) {
      const el = $('#spec-qty'); const q = +(el ? el.textContent : 1);
      if (el) el.textContent = q + 1;
      return;
    }

    if (e.target.closest('#spec-save')) {
      $$('#spec-dims [data-specrow]').forEach(row => {
        const dim = row.dataset.specrow;
        if (dim === 'addons') {
          chatSpec.addons = {};
          row.querySelectorAll('.pubchip.on').forEach(c => { chatSpec.addons[c.dataset.specaddon] = true; });
        } else {
          const on = row.querySelector('.pubchip.on');
          if (on) chatSpec[dim] = on.dataset.k;
        }
      });
      const qtyEl = $('#spec-qty');
      chatSpec.qty = Rules.chatUsesHoursDim(chatItem) ? 1 : (+(qtyEl ? qtyEl.textContent : 1) || 1);
      const dateEl = $('#spec-date');
      chatSpec.date = dateEl ? dateEl.value.trim() : '';
      const priceEl = $('#spec-price');
      const pv = priceEl ? priceEl.value.trim() : '';
      if (chatRole === 'seller') chatPriceOverride = (pv !== '') ? +pv : null;
      renderChat();
      closeSheets();
      return;
    }

    const oc = e.target.closest('#ord-contacts .sh-chip');
    if (oc) {
      const c = oc.dataset.c;
      const ci = ordSelContacts.indexOf(c);
      if (ci >= 0) { ordSelContacts.splice(ci, 1); delete ordContactVals[c]; }
      else ordSelContacts.push(c);
      renderOrderContacts();
      renderOrderContactInputs();
      return;
    }

    if (e.target.closest('#ord-pay')) {
      const timeEl = $('#ord-time'), addrEl = $('#ord-addr');
      const timeVal = timeEl ? timeEl.value.trim() : '';
      const addrVal = addrEl ? addrEl.value.trim() : '';
      const v = Rules.validateOrderInputs({ time: timeVal, addr: addrVal, contacts: ordSelContacts, contactVals: ordContactVals });
      const errEl = $('#ord-err');
      if (!v.ok) { if (errEl) errEl.textContent = v.message; return; }
      if (errEl) errEl.textContent = '';
      chatOrder = { time: timeVal, addr: addrVal, contacts: ordSelContacts.slice(), contactVals: v.values };
      chatState = 'ordered';
      chatPush('sys', '已下单并支付 A$' + chatTotal());
      chatPush('sys', '联系方式已发送给发布者');
      renderChat();
      closeSheets();
      return;
    }

    if (e.target.closest('#cf-ok')) {
      if (pendingAction === 'finish') {
        chatState = 'confirmed';
        chatPush('sys', '已确认完工，酬劳已划拨给' + ((chatItem && chatItem.seller) || '服务者'));
        renderChat();
      } else if (pendingAction === 'cancel') {
        const cp = $('#chatpage'); if (cp) cp.classList.remove('on');
        if (chatItem) Store.deleteChat(chatItem.t);
        chatItem = null;
      }
      pendingAction = null;
      closeSheets();
      return;
    }

    if (e.target.closest('#cf-cancel')) { pendingAction = null; closeSheets(); return; }

    const et = e.target.closest('#eval-tags .sh-chip');
    if (et) { et.classList.toggle('on'); return; }

    if (e.target.closest('#eval-submit')) {
      chatState = 'reviewed';
      chatPush('sys', '已提交评价，订单完成');
      renderChat();
      closeSheets();
      return;
    }
  }

  function onDocumentKeydown(e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'chat-text') {
      const b = $('#chat-send'); if (b) b.click();
    }
  }

  function onDocumentInput(e) {
    if (e.target && e.target.dataset && e.target.dataset.ocv) {
      ordContactVals[e.target.dataset.ocv] = e.target.value;
    }
  }

  function init() {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
    document.addEventListener('input', onDocumentInput);
  }

  return {
    init,
    open: openChat,
    total: chatTotal,
    spec: () => chatSpec,
    order: () => chatOrder
  };
})();
