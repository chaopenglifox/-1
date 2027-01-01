/* 人物主页：公开主页 #userpage（任何人都看） / 私有主页 #mepage（只从底部「我的」进入）
   公开页只读取 publicView 的白名单字段；私有页关闭或打开公开页时立即清空 #mepage 内容。
   所有动态文本拼入 innerHTML 前都经过 esc()。 */
const People = (() => {
  'use strict';

  let publicReturn = null;                 // 公开页关闭后回到哪里：detail / task / taskchat / me

  function publicView(name) {
    const key = name == null ? '' : String(name);
    const profile = key === '我' ? ME : (Object.prototype.hasOwnProperty.call(USERS, key) ? USERS[key] : null);
    const src = (profile && profile.public) ? profile.public : {};
    const nm = String(src.name || key.trim() || '小红圈用户');
    const tags = Array.isArray(src.goodTags) ? src.goodTags.map(x => ({
      t: x && x.t ? String(x.t) : '',
      n: Math.max(0, Number(x && x.n) || 0)
    })).filter(x => x.t) : [];
    // 只复制公开白名单字段，绝不把 private 对象带进公开页
    return {
      name: nm,
      av: String(src.av || Array.from(nm)[0] || '友'),
      role: String(src.role || '小红圈用户'),
      bio: String(src.bio || '这位用户还没有填写简介。'),
      city: String(src.city || '悉尼'),
      joined: String(src.joined || '2026年'),
      doneCount: Math.max(0, Number(src.doneCount) || 0),
      goodTags: tags,
      badge: String(src.badge || '')
    };
  }

  function money(v) {
    const n = Number(v);
    return 'A$' + (isFinite(n) ? String(Math.round(n * 100) / 100) : '0');
  }

  function notifySummary(n) {
    if (!n) return '未设置';
    const on = [];
    if (n.orders) on.push('订单进度');
    if (n.messages) on.push('聊天消息');
    if (n.promotions) on.push('活动优惠');
    return on.length ? on.join('、') + ' 已开启' : '已全部关闭';
  }

  function postsOf(name) {
    const pick = kind => (DATA[kind] || []).filter(x => x.seller === name);
    return { service: pick('service'), task: pick('task'), item: pick('item') };
  }

  function tagListHTML(tags) {
    return tags.map(x => '<span class="up-tag">' + esc(x.t) + '<b>' + esc(x.n) + '</b></span>').join('');
  }

  function miniCardHTML(x, kind) {
    return '<button type="button" class="up-mini" data-up-open="1" data-kind="' + esc(kind) +
      '" data-title="' + esc(x.t) + '" data-seller="' + esc(x.seller) + '">' +
      '<span class="up-mini-name">' + esc(x.t) + '</span>' +
      '<span class="up-mini-price">A$' + esc(x.num) + esc(x.unit || '') + '</span></button>';
  }

  function groupHTML(label, list, kind) {
    const shown = list.slice(0, 3);
    return '<div class="up-group">' +
      '<div class="up-group-h"><b>' + esc(label) + '</b><span>共 ' + esc(list.length) + ' 条</span></div>' +
      (shown.length
        ? '<div class="up-minis">' + shown.map(x => miniCardHTML(x, kind)).join('') + '</div>'
        : '<div class="up-empty">暂无发布</div>') +
    '</div>';
  }

  // ===== 公开主页（仅公开字段） =====
  function renderPublic(name) {
    const p = publicView(name);
    const page = $('#userpage');
    if (!page) return;
    const posts = postsOf(p.name);

    let h = '<div class="up-head">' +
      '<button type="button" class="up-back" id="up-back" aria-label="返回上一页">←</button>' +
      '<b>主页</b></div>';
    h += '<div class="up-body" id="up-body">';

    h += '<section class="up-card up-hero">' +
      '<div class="up-id">' +
        '<div class="up-avatar" aria-hidden="true">' + esc(p.av) + '</div>' +
        '<div class="up-idtext"><div class="up-namerow">' +
          '<h1 class="up-name">' + esc(p.name) + '</h1>' +
          '<span class="up-role">' + esc(p.role) + '</span>' +
          (p.badge ? '<span class="up-badge">✓ ' + esc(p.badge) + '</span>' : '') +
        '</div></div>' +
      '</div>' +
      '<p class="up-bio">' + esc(p.bio) + '</p>' +
      '<div class="up-meta"><span aria-hidden="true">📍</span><span>' + esc(p.city) + '</span>' +
        '<span class="up-dot">·</span><span>' + esc(p.joined) + '加入</span></div>' +
    '</section>';

    h += '<section class="up-card up-stats">' +
      '<div class="up-done"><span class="up-done-label">已完成交易</span>' +
        '<div class="up-done-num"><strong>' + esc(p.doneCount) + '</strong><span>笔</span></div></div>' +
      '<div class="up-praise"><div class="up-subh">常见好评</div>' +
        '<div class="up-tags">' + (p.goodTags.length ? tagListHTML(p.goodTags) : '<span class="up-no-tags">还没有收到好评标签</span>') + '</div></div>' +
    '</section>';

    h += '<section class="up-posts" aria-label="TA 发布的帖子">' +
      '<div class="up-sec-title">TA 发布的服务 / 任务 / 二手</div>' +
      groupHTML('服务', posts.service, 'service') +
      groupHTML('任务', posts.task, 'task') +
      groupHTML('二手', posts.item, 'item') +
    '</section>';
    h += '</div>';
    page.innerHTML = h;
  }

  // ===== 私有主页（只从「我的」进入） =====
  function rowHTML(label, value, cls) {
    return '<div class="um-row"><span class="um-k">' + esc(label) + '</span>' +
      '<span class="um-v' + (cls ? ' ' + esc(cls) : '') + '">' + esc(value == null || value === '' ? '未填写' : value) + '</span></div>';
  }

  function renderMe() {
    const page = $('#mepage');
    if (!page) return;
    const p = publicView('我');
    const v = ME.private || {};
    const posts = postsOf('我');
    const total = posts.service.length + posts.task.length + posts.item.length;

    let h = '<div class="up-head um-head">' +
      '<button type="button" class="up-back" id="um-back" aria-label="返回首页">←</button>' +
      '<b>我的</b></div>';
    h += '<div class="up-body um-body" id="um-body">';

    h += '<section class="um-hero">' +
      '<div class="up-avatar um-avatar" aria-hidden="true">' + esc(p.av) + '</div>' +
      '<div class="um-heroname"><h1 class="up-name">' + esc(p.name) + '</h1>' +
        (v.idVerified ? '<span class="um-verify">已实名 ✓</span>' : '<span class="um-verify off">未实名</span>') +
      '</div>' +
    '</section>';

    h += '<div class="um-banner"><span class="um-lock">🔒 仅自己可见</span>' +
      '<span>以下账户资料只在你的私有主页展示，不会出现在公开主页。</span></div>';

    h += '<section class="um-sec"><div class="up-sec-title">私有资料</div>' +
      '<div class="um-card um-private">' +
        rowHTML('邮箱', v.email) +
        rowHTML('手机号', v.phone) +
        rowHTML('余额', money(v.balance), 'um-money') +
        rowHTML('待验证收入', money(v.pendingIncome), 'um-money') +
        rowHTML('绑定银行卡', v.bankTail) +
        rowHTML('常用地址', v.address) +
        rowHTML('通知设置', notifySummary(v.notifySettings)) +
      '</div></section>';

    h += '<section class="um-sec"><div class="up-sec-title">我的发布</div>';
    if (!total) {
      h += '<div class="um-card um-none">暂无发布</div>';
    } else {
      if (posts.service.length) h += groupHTML('服务', posts.service, 'service');
      if (posts.task.length) h += groupHTML('任务', posts.task, 'task');
      if (posts.item.length) h += groupHTML('二手', posts.item, 'item');
    }
    h += '</section>';

    h += '<section class="um-sec"><div class="up-sec-title">更多</div>' +
      '<div class="um-card um-menu">' +
        '<button type="button" class="um-item" data-people-action="reviews"><span>我的评价</span><span class="um-chev" aria-hidden="true">›</span></button>' +
        '<button type="button" class="um-item" data-people-action="settings"><span>账号设置</span><span class="um-chev" aria-hidden="true">›</span></button>' +
      '</div></section>';

    h += '<button type="button" class="um-logout" id="um-logout">退出登录</button>';
    h += '</div>';
    page.innerHTML = h;
  }

  // ===== 页面切换 =====
  function clearMe() {
    const me = $('#mepage');
    if (!me) return;
    me.classList.remove('on');
    me.innerHTML = '';                  // 离开私有页就移除私有资料节点
  }

  function detectReturn() {
    const on = id => { const el = document.getElementById(id); return !!(el && el.classList.contains('on')); };
    if (on('sheet-detail')) return { kind: 'detail' };
    if (on('taskchat')) return { kind: 'taskchat' };
    if (on('taskpage')) return { kind: 'task' };
    if (on('orderspage')) return { kind: 'orders' };
    if (on('messagespage')) return { kind: 'messages' };
    if (on('mepage')) return { kind: 'me' };
    return null;
  }

  function hideHigherPages() {
    ['taskchat', 'taskpage', 'orderspage', 'messagespage'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('on'); });
  }

  function openPublic(name) {
    const up = $('#userpage');
    if (!up) return;
    const ret = detectReturn();
    if (ret) publicReturn = ret;
    closeSheets();
    // #userpage z-index 83 低于任务整页 84 / 对话 85，所以打开人物页时先收起高层页面，返回时再恢复
    hideHigherPages();
    clearMe();
    up.classList.add('on');
    renderPublic(name);
    const body = $('#up-body');
    if (body) body.scrollTop = 0;
  }

  function backFromPublic() {
    const up = $('#userpage');
    if (!up) return;
    up.classList.remove('on');
    const ret = publicReturn;
    publicReturn = null;
    if (!ret) return;
    if (ret.kind === 'detail') {
      if (typeof Detail !== 'undefined' && Detail.openCurrent) Detail.openCurrent();
    } else if (ret.kind === 'task') {
      const tp = $('#taskpage'); if (tp) tp.classList.add('on');
    } else if (ret.kind === 'taskchat') {
      const tc = $('#taskchat'); if (tc) tc.classList.add('on');
    } else if (ret.kind === 'me') {
      openMe();
    } else if (ret.kind === 'orders') {
      if (typeof Home !== 'undefined' && Home.openOrders) Home.openOrders();
    } else if (ret.kind === 'messages') {
      if (typeof Home !== 'undefined' && Home.openMessages) Home.openMessages();
    }
  }

  function openMe() {
    const me = $('#mepage');
    if (!me) return;
    const up = $('#userpage');
    if (up) up.classList.remove('on');
    closeSheets();
    hideHigherPages();
    publicReturn = null;
    renderMe();
    me.classList.add('on');
    const body = $('#um-body');
    if (body) body.scrollTop = 0;
  }

  function closeMe() {
    clearMe();
    publicReturn = null;
    // 私有页从「我的」进入；返回首页时底栏回到「首页」高亮
    $$('.tab[data-page]').forEach(x => x.classList.toggle('on', x.dataset.page === 'home'));
  }

  function openPost(kind, title, seller) {
    if (!title) return;
    if (kind === 'task') { TaskFlow.openByTitle(title); return; }
    const it = [].concat(DATA.service || [], DATA.item || []).find(x =>
      x.t === title && (!seller || x.seller === seller));
    if (it) Detail.openSheet({ dataset: { t: it.t, seller: it.seller || '' } });
  }

  function openInfo(title, body) {
    const t = $('#people-sheet-title'), b = $('#people-sheet-body');
    if (t) t.textContent = title;
    if (b) b.textContent = body;
    openSheet('sheet-people');
  }

  // ===== 事件委托 =====
  function onDocumentClick(e) {
    const el = e.target;
    if (!el || !el.closest) return;

    // 先判断发布者 / 服务者入口，避免与卡片、弹层按钮的点击逻辑冲突
    const who = el.closest('[data-user]');
    if (who) { openPublic(who.dataset.user || ''); return; }

    if (el.closest('#up-back')) { backFromPublic(); return; }
    if (el.closest('#um-back')) { closeMe(); return; }

    const post = el.closest('[data-up-open]');
    if (post) { openPost(post.dataset.kind, post.dataset.title, post.dataset.seller); return; }

    if (el.closest('#um-logout')) { openInfo('退出登录', '原型演示：这里不处理真实登录，暂不退出账号。'); return; }

    const act = el.closest('[data-people-action]');
    if (act) {
      if (act.dataset.peopleAction === 'reviews') openInfo('我的评价', '原型演示：我的评价列表还没接入，下一步补齐。');
      else if (act.dataset.peopleAction === 'settings') openInfo('账号设置', '原型演示：账号设置还没接入，下一步补齐。');
      return;
    }
  }

  function onDocumentKeydown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target;
    if (!el || !el.closest) return;
    const who = el.closest('[data-user]');
    if (!who) return;
    e.preventDefault();
    openPublic(who.dataset.user || '');
  }

  function init() {
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeydown);
  }

  return { init, openPublic, openMe, publicView };
})();
