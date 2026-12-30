/* 发布：清洁服务 4 类型全流程 / 其它服务类目通用表单 / 房屋租赁独立表单 / 二手物品发布 */
const Publish = (() => {
  'use strict';

  let svcStep = 'cats';
  let svcDraft = null;
  let svcDim = '';
  let svcEdit = null;
  let svcCat = '';
  let gDraft = null;
  let pubPhotos = 0;
  let pubDelivery = '自提';

  const SVC_TYPES = ['日常清洁', '退租清洁', '民宿清洁', '小时清洁'];
  const SVC_ADDONS = {
    '日常清洁': ['地毯蒸汽', '楼梯', '墙壁特殊污渍', '车库', '阳台', '玻璃门/窗', '百叶窗', '吊扇', '冰箱内部', '烤箱内部', '橱柜内部', '清理垃圾'],
    '退租清洁': ['地毯蒸汽', '楼梯', '墙壁特殊污渍', '车库', '阳台', '玻璃门/窗', '百叶窗', '吊扇', '冰箱内部', '烤箱内部', '橱柜内部', '清理垃圾'],
    '民宿清洁': ['更换床单', '更换被套枕套', '更换毛巾', '补充洗漱用品', '清洗厨房用品', '清洗烤箱/冰箱', '拍摄清洁完成照片', '紧急加急服务'],
    '小时清洁': []
  };
  const SVC_CAT_SPECS = {
    '家具搬运': [
      { k: 'vehicle', label: '车辆/工具', chips: ['无', '小车', 'SUV', '厢货', '拖车'] },
      { k: 'crew', label: '可带几人', chips: ['1人', '2人', '3人+'] },
      { k: 'floor', label: '楼层加价', chips: ['无', '一层 +20', '多层 +50'] }
    ],
    '机场接送': [
      { k: 'airport', label: '机场', chips: ['悉尼机场', '墨尔本机场', '布里斯班机场', '珀斯机场'] },
      { k: 'car', label: '车型', chips: ['轿车', 'SUV', '7座', '厢车'] },
      { k: 'capacity', label: '人数/行李', chips: ['1人', '2人', '3人', '4人+'] }
    ],
    '作业辅导': [
      { k: 'subject', label: '科目', chips: ['数学', '英语', '物理', '化学', '中文', '编程', '其它'] },
      { k: 'grade', label: '年级段', chips: ['小学', '初中', '高中', '大学'] },
      { k: 'mode', label: '方式', chips: ['线上', '线下'] }
    ],
    '生活管家': [
      { k: 'tasks', label: '可做清单', chips: ['跑腿', '代买', '接送', '取送', '排队', '照看', '遛狗', '做饭'] }
    ],
    '租房服务': [
      { k: 'services', label: '服务项目', chips: ['找房', '带看', '代办退租', '协助签约'] }
    ],
    '物品存储': [
      { k: 'stype', label: '存储类型', chips: ['家里', '仓库'] },
      { k: 'size', label: '可存大小', chips: ['1㎡以下', '1-3㎡', '3-10㎡', '10㎡+'] },
      { k: 'minterm', label: '最短存放期', chips: ['1周', '1个月', '3个月'] },
      { k: 'pickup', label: '上门取送', chips: ['是', '否'] }
    ],
    '其它': [
      { k: 'note', label: '服务说明', chips: ['自定义', '其它'] }
    ]
  };
  const SVC_RENT_SPECS = [
    { k: 'rtype', label: '房型', chips: ['整租', '单间', 'Studio', '转租'] },
    { k: 'rooms', label: '几房几卫', chips: ['1房1卫', '2房1卫', '2房2卫', '3房2卫'] }
  ];

  // ===== 发布二手物品 =====
  function renderPubPhotos() {
    const a = $('#pubphotoarea');
    if (!a) return;
    a.innerHTML = Array.from({ length: pubPhotos }).map((_, i) => '<div class="pubphoto">照片' + (i + 1) + '</div>').join('') +
      '<div class="pubadd" id="pubadd">＋<br>添加照片</div>';
  }

  function openItem() {
    closeSheets();
    pubPhotos = 0;
    pubDelivery = '自提';
    const body = $('#pubbody');
    if (body) {
      body.innerHTML = [
        '<div class="pubblock">',
        '<textarea id="pd-desc" class="pubdesc" rows="4" placeholder="描述一下宝贝：品牌、成色、尺寸、转手原因…"></textarea>',
        '<div class="pubphotos" id="pubphotoarea"></div>',
        '<div class="pubdivider"></div>',
        '<input id="pd-title" class="pubtitle" placeholder="标题（写描述后 AI 自动带出，可改）">',
        '</div>',
        '<div class="pubpricewrap"><input id="pd-price" class="pubprice" type="text" inputmode="decimal" placeholder="价格"><span class="aud">AUD</span></div>',
        '<div class="pubchips" style="margin-top:10px"><span class="pubchip on" data-del="自提">自提</span><span class="pubchip" data-del="邮寄">邮寄</span></div>',
        '<div class="pubhint">自提地点：' + esc(Store.myA) + '</div>'
      ].join('');
    }
    renderPubPhotos();
    const pp = $('#pubpage');
    if (pp) pp.classList.add('on');
  }

  function pubSubmit() {
    const titleEl = $('#pd-title'), descEl = $('#pd-desc'), priceEl = $('#pd-price');
    const title = titleEl ? (titleEl.value || '').trim() : '';
    const desc = descEl ? (descEl.value || '').trim() : '';
    const price = priceEl ? (priceEl.value || '').trim() : '';
    if (!title) { alert('请先填标题'); return; }
    if (!price) { alert('请先填价格'); return; }
    const tx = title + ' ' + desc;
    const cat = /桌|椅|沙发|床|柜|家具/.test(tx) ? '家具'
      : (/手机|电脑|冰箱|洗衣|电器|空调/.test(tx) ? '电器'
        : (/自行|车/.test(tx) ? '出行' : '其他'));
    const newItem = {
      h: 130, c: '#EADFD3', img: '二手', t: title, p: '$' + price, v: Store.myA + ' · 刚刚',
      num: String(price), unit: '', seller: '我', av: '我', loc: Store.myA, sub: '二手', cat: cat
    };
    Store.addItem(newItem);
    const pp = $('#pubpage'); if (pp) pp.classList.remove('on');
    Store.curK = 'item'; Store.catSel = cat; Store.tabCat.item = cat;
    Store.rSub = ''; Store.distSel = ''; Store.sortSel = ''; Store.KW[Store.curK] = '';
    Home.renderFeed();
    const sc = $('#scroll'); if (sc) sc.scrollTop = 0;
  }

  // ===== 清洁服务草稿 =====
  function svcBaseRows() { return svcDraft.type === '小时清洁' ? ['1小时'] : ['Apartment', 'House', 'Unit']; }

  function svcBaseLabel(k) {
    return k === 'Apartment' ? 'Apartment 公寓' : k === 'House' ? 'House 独立住宅'
      : k === 'Unit' ? 'Unit（无电梯）' : k === '1小时' ? '基础价（1小时）' : k;
  }

  function svcDraftNew(type) {
    const add = {};
    (SVC_ADDONS[type] || []).forEach(n => { add[n] = ''; });
    const base = type === '小时清洁' ? { '1小时': '' } : { 'Apartment': '', 'House': '', 'Unit': '' };
    return {
      type: type, title: '', desc: '', photos: 0, areaMode: 'radius', center: Store.myA, radius: '10km',
      city: '悉尼', subs: [], base: base, bed: { '2': '', '3': '', '4': '' }, bath: { '2': '', '3': '' },
      kitchen: { '2': '' }, hours: { '2': '', '3': '' }, addons: add
    };
  }

  function svcCapture() {
    if (!svcDraft) return;
    const ti = $('#svc-title'); if (ti) svcDraft.title = ti.value;
    const de = $('#svc-desc'); if (de) svcDraft.desc = de.value;
  }

  function svcSetType(type) {
    svcCapture();
    const old = svcDraft;
    const nd = svcDraftNew(type);
    if (old) {
      nd.title = old.title; nd.desc = old.desc; nd.photos = old.photos;
      nd.areaMode = old.areaMode; nd.center = old.center; nd.radius = old.radius;
      nd.city = old.city; nd.subs = old.subs;
    }
    svcDraft = nd;
  }

  function svcDimTitle(dim) {
    return { base: '基础价格', bed: '卧室数量加价', bath: '卫生间数量加价', kitchen: '厨房数量加价', addons: '附加项', hours: '时长加价' }[dim] || dim;
  }

  function svcDimRows(dim) {
    if (dim === 'base') return svcBaseRows().map(k => ({ k: k, label: k }));
    if (dim === 'bed') return ['2', '3', '4'].map(k => ({ k: k, label: k + '室' }));
    if (dim === 'bath') return ['2', '3'].map(k => ({ k: k, label: k + '卫' }));
    if (dim === 'kitchen') return ['2'].map(k => ({ k: k, label: k + '厨' }));
    if (dim === 'hours') return ['2', '3'].map(k => ({ k: k, label: k + '小时' }));
    if (dim === 'addons') return Object.keys(svcDraft.addons).map(k => ({ k: k, label: k }));
    return [];
  }

  function svcDimVal(dim, key) {
    if (!svcDraft) return '';
    if (dim === 'addons') return svcDraft.addons[key] || '';
    return (svcDraft[dim] && svcDraft[dim][key]) || '';
  }

  function svcDimSet(dim, key, val) {
    if (!svcDraft) return;
    if (dim === 'addons') svcDraft.addons[key] = val;
    else if (svcDraft[dim]) svcDraft[dim][key] = val;
  }

  function openService() {
    closeSheets();
    svcStep = 'cats';
    svcDraft = null;
    svcCat = '';
    gDraft = null;
    svcDim = '';
    svcEdit = null;
    renderSvc();
    const sp = $('#svcpage');
    if (sp) sp.classList.add('on');
  }

  function renderSvc() {
    const b = $('#svcbody'), t = $('#svctitle'), go = $('#svcgo');
    if (!b || !t || !go) return;
    go.style.display = (svcStep === 'form' && (svcDraft || gDraft)) ? 'inline-block' : 'none';

    if (svcStep === 'cats') {
      t.textContent = '发布服务';
      b.innerHTML = '<div class="pubhint" style="margin-bottom:10px">选一个类目，发布你的服务</div>' +
        CATSBY.service.map(c => '<div class="svccatrow"><b>' + esc(c) + '</b><span class="svcpubbtn" data-svccat="' + esc(c) + '">发布</span></div>').join('');
      return;
    }
    if (svcStep === 'type') {
      t.textContent = '清洁服务';
      b.innerHTML = '<div class="pubhint" style="margin-bottom:8px">选择清洁类型（4 种 = 4 个独立商品）</div>' +
        SVC_TYPES.map(x => '<div class="svccatrow"><b>' + esc(x) + '</b><span class="svcpubbtn" data-svctypepick="' + esc(x) + '">选这个 ›</span></div>').join('');
      return;
    }
    if (!svcDraft && !gDraft) { svcStep = 'cats'; renderSvc(); return; }

    if (svcStep === 'form') {
      if (svcCat && svcCat !== '清洁服务') { renderOtherForm(); return; }
      t.textContent = '发布服务 · ' + svcDraft.type;
      const d = svcDraft;
      let h = '';
      h += '<div class="svcblock"><div class="svcblocktitle">详情及图片</div>';
      h += '<div class="pubphotos">' + Array.from({ length: d.photos }).map((_, i) => '<div class="pubphoto">照片' + (i + 1) + '</div>').join('') + '<div class="pubadd" id="svcadd">＋<br>添加照片</div></div>';
      h += '<textarea id="svc-desc" class="pubdesc" rows="4" placeholder="服务流程、服务时长、计费方式、个人优势…">' + esc(d.desc) + '</textarea>';
      h += '<div class="pubdivider"></div><input id="svc-title" class="pubtitle" placeholder="标题（写完描述，AI 自动带出，可改）" value="' + esc(d.title) + '"><div class="pubhint">AI 帮我写</div></div>';
      h += '<div class="svcblock"><div class="svcblocktitle">清洁类型</div><div class="pubchips">' + SVC_TYPES.map(x => '<span class="pubchip' + (d.type === x ? ' on' : '') + '" data-svctype="' + esc(x) + '">' + esc(x) + '</span>').join('') + '</div></div>';

      h += '<div class="svcblock"><div class="svcblocktitle">设置价格</div>';
      svcBaseRows().forEach(k => {
        const v = svcDimVal('base', k);
        h += '<div class="svcrow" data-svcpriceedit="base|' + esc(k) + '"><span>' + esc(svcBaseLabel(k)) + '</span><em>' + (v !== '' ? 'A$' + esc(v) + ' ›' : '去设置 ›') + '</em></div>';
      });
      if (d.type !== '小时清洁') {
        h += '<div class="svcrow" data-svcdim="bed"><span>卧室数量加价</span><em>›</em></div><div class="svcrow" data-svcdim="bath"><span>卫生间数量加价</span><em>›</em></div><div class="svcrow" data-svcdim="kitchen"><span>厨房数量加价</span><em>›</em></div>';
      } else {
        h += '<div class="svcrow" data-svcdim="hours"><span>时长加价</span><em>›</em></div>';
      }
      h += '<div class="svcrow" data-svcdim="addons"><span>附加项</span><em>›</em></div></div>';

      h += '<div class="svcblock"><div class="svcblocktitle">服务区域</div><div class="pubchips" style="margin-bottom:8px"><span class="pubchip' + (d.areaMode === 'radius' ? ' on' : '') + '" data-svcareamode="radius">按服务半径</span><span class="pubchip' + (d.areaMode === 'city' ? ' on' : '') + '" data-svcareamode="city">按市区</span></div>';
      if (d.areaMode === 'radius') {
        h += '<div style="font-size:13px;font-weight:700;margin:4px 0">' + esc(d.center) + '</div><div class="pubchips">' +
          ['5km', '10km', '20km', '50km', '不限'].map(x => '<span class="pubchip' + (d.radius === x ? ' on' : '') + '" data-svcradius="' + x + '">' + x + '</span>').join('') + '</div>';
      } else {
        h += '<div class="cityrow">' + ['悉尼', '墨尔本', '布里斯班', '珀斯', '阿德莱德'].map(c => '<span class="citypick' + (d.city === c ? ' on' : '') + '" data-svccity="' + c + '">' + c + '</span>').join('') + '</div>';
        h += '<div class="hotchips" style="margin-top:8px">' + (APP_CONFIG.hotSuburbsByCity[d.city] || []).slice(0, 10).map(s => '<span class="hchip' + ((d.subs || []).indexOf(s) >= 0 ? ' on' : '') + '" data-svcsub="' + esc(s) + '">' + esc(s) + '</span>').join('') + '</div>';
      }
      h += '</div>';
      h += '<div class="svcblock"><div class="svcblocktitle">预约表单-预览</div><div class="svcrow" data-svcform><span>预览买家看到的预约表单</span><em>点一下预览 ›</em></div></div>';
      b.innerHTML = h;
      return;
    }

    if (svcStep === 'dim') {
      t.textContent = svcDimTitle(svcDim);
      const rows = svcDimRows(svcDim);
      let h = '<div class="pubhint">' + esc(svcDimTitle(svcDim)) + '</div>';
      if (svcDim === 'bed') h += '<div class="pubhint">1室 = 0（固定）</div>';
      if (svcDim === 'bath') h += '<div class="pubhint">1卫 = 0（固定）</div>';
      if (svcDim === 'kitchen') h += '<div class="pubhint">1厨 = 0（固定）</div>';
      if (svcDim === 'hours') h += '<div class="pubhint">1小时 = 0（固定）</div>';
      h += rows.map(r => {
        const v = svcDimVal(svcDim, r.k);
        return '<div class="svcrow" data-svcpriceedit="' + esc(svcDim) + '|' + esc(r.k) + '"><span>' + esc(r.label) + '</span><em>' + (v !== '' ? ('+$' + esc(v) + ' ›') : '去设置 ›') + '</em></div>';
      }).join('');
      h += '<button class="sh-btn" id="svcbackprice" style="margin-top:16px">返回</button>';
      b.innerHTML = h;
      return;
    }

    if (svcStep === 'price_edit') {
      t.textContent = '输入价格';
      const cur = svcEdit ? svcDimVal(svcEdit.dim, svcEdit.key) : '';
      b.innerHTML = '<div class="pubhint">' + esc(svcEdit ? svcDimTitle(svcEdit.dim) : '') + ' · ' + esc(svcEdit ? svcEdit.key : '') + '</div>' +
        '<input id="svc-price-input" class="pubinput" inputmode="decimal" value="' + esc(cur || '') + '" style="font-size:22px;font-weight:900">' +
        '<div class="pubchips" style="margin-top:10px">' + [0, 10, 20, 30, 50, 100].map(v => '<span class="pubchip" data-svcquick="' + v + '">$' + v + '</span>').join('') + '</div>' +
        '<button class="sh-btn" id="svc-price-save" style="margin-top:14px">保存</button>';
      return;
    }
  }

  function svcPublish() {
    if (!svcDraft) return;
    svcCapture();
    const d = svcDraft;
    const price = d.base.Apartment || d.base['1小时'] || Object.values(d.base).find(v => v !== '') || '0';
    Store.addService({
      h: 120, c: '#EADFD3', img: d.type, t: d.title || ('专业' + d.type), p: '$' + price + '/次', v: '我 · 刚刚',
      num: String(price), unit: '/次', seller: '我', av: '我', loc: Store.myA, sub: d.type, cat: '清洁服务', desc: d.desc,
      spec: { base: d.base, bed: d.bed, bath: d.bath, kitchen: d.kitchen, hours: d.hours, addons: d.addons }
    });
    const sp = $('#svcpage'); if (sp) sp.classList.remove('on');
    Store.curK = 'service'; Store.catSel = '清洁服务'; Store.tabCat.service = '清洁服务';
    Home.renderFeed();
    const sc = $('#scroll'); if (sc) sc.scrollTop = 0;
  }

  // ===== 其它类目 / 房屋租赁 =====
  function gDraftNew(cat) {
    if (cat === '房屋租赁') {
      return { cat: cat, title: '', desc: '', photos: 0, rtype: '整租', rooms: '1房1卫', rent: '', unit: '周', deposit: '', date: '', minterm: '', bills: '' };
    }
    return { cat: cat, title: '', desc: '', photos: 0, priceMode: '次', base: '', spec: {}, addons: [], areaMode: 'radius', center: Store.myA, radius: '10km' };
  }

  function openGeneralDraft(cat) { svcCat = cat; gDraft = gDraftNew(cat); }

  function renderAddons(d) {
    return (d.addons || []).map(a =>
      '<div class="gaddon pubpricewrap" style="margin-top:6px"><input class="gaddon-name" placeholder="名称" value="' + esc(a.name) + '"><input class="gaddon-price" inputmode="decimal" placeholder="加价" value="' + esc(a.price) + '"><span class="gaddon-del" style="cursor:pointer;color:#D8473A;padding:0 4px">✕</span></div>'
    ).join('');
  }

  function renderGeneralForm(d) {
    let h = '';
    h += '<div class="svcblock"><div class="svcblocktitle">计价方式与基础价</div><div class="pubchips">' + ['小时', '次', '总价'].map(m =>
      '<span class="pubchip' + (d.priceMode === m ? ' on' : '') + '" data-gmode data-v="' + esc(m) + '">' + esc(m) + '</span>'
    ).join('') + '</div><div class="pubpricewrap" style="margin-top:8px"><input id="g-base" class="pubprice" inputmode="decimal" placeholder="基础价" value="' + esc(d.base) + '"><span class="aud">AUD</span></div></div>';

    const specs = SVC_CAT_SPECS[d.cat] || [];
    if (specs.length) {
      h += '<div class="svcblock"><div class="svcblocktitle">补充服务信息</div>';
      specs.forEach(f => {
        h += '<div class="pubhint" style="margin-top:10px">' + esc(f.label) + '</div><div class="pubchips">' + f.chips.map(c =>
          '<span class="pubchip' + (d.spec[f.k] === c ? ' on' : '') + '" data-gspec="' + esc(f.k) + '" data-v="' + esc(c) + '">' + esc(c) + '</span>'
        ).join('') + '</div>';
      });
      h += '</div>';
    }

    h += '<div class="svcblock"><div class="svcblocktitle">加价项（≤6）</div><div id="gaddons">' + renderAddons(d) + '</div><div class="pubhint" style="cursor:pointer;color:#D8473A" id="gaddon-add">＋ 添加加价项</div></div>';
    h += '<div class="svcblock"><div class="svcblocktitle">服务区域</div><div class="pubchips" style="margin-bottom:8px"><span class="pubchip' + (d.areaMode === 'radius' ? ' on' : '') + '" data-garea data-v="radius">按服务半径</span><span class="pubchip' + (d.areaMode === 'city' ? ' on' : '') + '" data-garea data-v="city">按市区</span></div><div style="font-size:13px;font-weight:700;margin:4px 0">' + esc(d.center) + '</div><div class="pubchips">' + ['5km', '10km', '20km', '50km', '不限'].map(r =>
      '<span class="pubchip' + (d.radius === r ? ' on' : '') + '" data-gradius data-v="' + esc(r) + '">' + esc(r) + '</span>'
    ).join('') + '</div></div>';
    h += '<div class="svcblock"><div class="svcblocktitle">预约表单-预览</div><div class="svcrow" data-svcform><span>预览买家看到的预约表单</span><em>点一下预览 ›</em></div></div>';
    return h;
  }

  function renderRentForm(d) {
    let h = '<div class="svcblock"><div class="svcblocktitle">房源信息</div>';
    SVC_RENT_SPECS.forEach(f => {
      h += '<div class="pubhint" style="margin-top:10px">' + esc(f.label) + '</div><div class="pubchips">' + f.chips.map(c =>
        '<span class="pubchip' + (d[f.k] === c ? ' on' : '') + '" data-rent="' + esc(f.k) + '" data-v="' + esc(c) + '">' + esc(c) + '</span>'
      ).join('') + '</div>';
    });
    h += '<div class="pubhint" style="margin-top:10px">租金</div><div class="pubpricewrap"><input id="g-rent" class="pubprice" inputmode="decimal" placeholder="金额" value="' + esc(d.rent) + '"><span class="aud">AUD</span></div><div class="pubchips" style="margin-top:8px">' + ['周', '月'].map(u =>
      '<span class="pubchip' + (d.unit === u ? ' on' : '') + '" data-gunit data-v="' + u + '">' + u + '</span>'
    ).join('') + '</div>';
    h += '<div class="pubhint" style="margin-top:10px">押金（仅展示）</div><input id="g-deposit" class="pubinput" inputmode="decimal" placeholder="金额" value="' + esc(d.deposit) + '">';
    h += '<div class="pubhint" style="margin-top:10px">可入住日期</div><input id="g-date" class="pubinput" placeholder="例：2027-01-15" value="' + esc(d.date) + '">';
    h += '<div class="pubhint" style="margin-top:10px">最短租期</div><input id="g-minterm" class="pubinput" placeholder="例：6个月" value="' + esc(d.minterm) + '">';
    h += '<div class="pubhint" style="margin-top:10px">是否包水电网</div><div class="pubchips">' + ['包', '不包'].map(x =>
      '<span class="pubchip' + (d.bills === x ? ' on' : '') + '" data-gbills data-v="' + x + '">' + x + '</span>'
    ).join('') + '</div>';
    h += '</div>';
    return h;
  }

  function renderOtherForm() {
    const b = $('#svcbody'), t = $('#svctitle');
    if (!b || !t || !gDraft) return;
    t.textContent = '发布服务 · ' + svcCat;
    const d = gDraft;
    let h = '<div class="svcblock"><div class="svcblocktitle">详情及图片</div>';
    h += '<div class="pubphotos">' + Array.from({ length: d.photos }).map((_, i) => '<div class="pubphoto">照片' + (i + 1) + '</div>').join('') + '<div class="pubadd" id="gadd">＋<br>添加照片</div></div>';
    h += '<textarea id="svc-desc" class="pubdesc" rows="4" placeholder="服务流程、服务时长、计费方式、个人优势…">' + esc(d.desc) + '</textarea>';
    h += '<div class="pubdivider"></div><input id="svc-title" class="pubtitle" placeholder="标题（写完描述，AI 自动带出，可改）" value="' + esc(d.title) + '"></div>';
    if (d.cat === '房屋租赁') h += renderRentForm(d); else h += renderGeneralForm(d);
    b.innerHTML = h;
  }

  function gCapture() {
    if (!gDraft) return;
    const scope = $('#svcpage') || document;
    const ti = $('#svc-title'); if (ti) gDraft.title = ti.value;
    const de = $('#svc-desc'); if (de) gDraft.desc = de.value;

    if (gDraft.cat === '房屋租赁') {
      const rt = scope.querySelector('[data-rent="rtype"].pubchip.on'); if (rt) gDraft.rtype = rt.dataset.v;
      const rm = scope.querySelector('[data-rent="rooms"].pubchip.on'); if (rm) gDraft.rooms = rm.dataset.v;
      const rr = $('#g-rent'); if (rr) gDraft.rent = rr.value.trim();
      const ru = scope.querySelector('[data-gunit].pubchip.on'); if (ru) gDraft.unit = ru.dataset.v;
      const rd = $('#g-deposit'); if (rd) gDraft.deposit = rd.value.trim();
      const rdt = $('#g-date'); if (rdt) gDraft.date = rdt.value.trim();
      const rmt = $('#g-minterm'); if (rmt) gDraft.minterm = rmt.value.trim();
      const rb = scope.querySelector('[data-gbills].pubchip.on');
      gDraft.bills = rb ? rb.dataset.v : '';
      return;
    }

    const pm = scope.querySelector('[data-gmode].pubchip.on'); if (pm) gDraft.priceMode = pm.dataset.v;
    const gb = $('#g-base'); if (gb) gDraft.base = gb.value.trim();
    (SVC_CAT_SPECS[gDraft.cat] || []).forEach(f => {
      const el = scope.querySelector('[data-gspec="' + f.k + '"].pubchip.on');
      gDraft.spec[f.k] = el ? el.dataset.v : '';
    });
    gDraft.addons = [];
    scope.querySelectorAll('.gaddon').forEach(row => {
      const n = row.querySelector('.gaddon-name').value.trim();
      const pr = row.querySelector('.gaddon-price').value.trim();
      if (n && pr) gDraft.addons.push({ name: n, price: pr });
    });
    const ga = scope.querySelector('[data-garea].pubchip.on'); if (ga) gDraft.areaMode = ga.dataset.v;
    const gr = scope.querySelector('[data-gradius].pubchip.on'); if (gr) gDraft.radius = gr.dataset.v;
  }

  function gPublish() {
    if (!gDraft) return;
    gCapture();
    const d = gDraft;
    let price, title, unit;
    if (d.cat === '房屋租赁') {
      price = d.rent || '0';
      title = d.title || ('出租 ' + d.rtype + ' ' + d.rooms);
      unit = '/' + (d.unit || '周');
    } else {
      price = d.base || '0';
      title = d.title || ('专业' + d.cat);
      unit = (d.priceMode === '小时' ? '/小时' : '/次');
    }
    Store.addService({
      h: 120, c: '#EADFD3', img: d.cat, t: title, p: '$' + price + unit, v: '我 · 刚刚', num: price, unit: unit,
      seller: '我', av: '我', loc: Store.myA, sub: (d.cat === '房屋租赁' ? d.rtype : d.cat), cat: d.cat, desc: d.desc
    });
    const sp = $('#svcpage'); if (sp) sp.classList.remove('on');
    Store.curK = 'service'; Store.catSel = d.cat; Store.tabCat.service = d.cat;
    Home.renderFeed();
    const sc = $('#scroll'); if (sc) sc.scrollTop = 0;
  }

  // ===== 视图点击 =====
  function onPubClick(e) {
    const pc = e.target.closest('.pubchip[data-del]');
    if (pc) {
      pubDelivery = pc.dataset.del;
      $$('#pubpage .pubchip[data-del]').forEach(x => x.classList.toggle('on', x === pc));
      return;
    }
    if (e.target.closest('#pubadd')) {
      if (pubPhotos < 9) { pubPhotos++; renderPubPhotos(); }
    }
  }

  function onSvcClick(e) {
    const ssc = e.target.closest('[data-svccat]');
    if (ssc) {
      svcCat = ssc.dataset.svccat;
      if (svcCat === '清洁服务') { svcStep = 'type'; renderSvc(); }
      else { openGeneralDraft(svcCat); svcStep = 'form'; renderSvc(); }
      return;
    }

    const stp = e.target.closest('[data-svctypepick]');
    if (stp) { svcDraft = svcDraftNew(stp.dataset.svctypepick); svcStep = 'form'; renderSvc(); return; }

    const sty = e.target.closest('[data-svctype]');
    if (sty) { svcSetType(sty.dataset.svctype); renderSvc(); return; }

    if (e.target.closest('#svcback')) {
      if (svcStep === 'cats') { const sp = $('#svcpage'); if (sp) sp.classList.remove('on'); return; }
      if (svcCat && svcCat !== '清洁服务') { svcCat = ''; gDraft = null; svcStep = 'cats'; renderSvc(); return; }
      svcCapture();
      const prev = { cats: 'cats', form: 'type', dim: 'form', price_edit: 'dim' };
      svcStep = prev[svcStep] || 'cats';
      renderSvc();
      return;
    }

    const am = e.target.closest('[data-svcareamode]');
    if (am) { svcCapture(); if (svcDraft) svcDraft.areaMode = am.dataset.svcareamode; renderSvc(); return; }

    const sr = e.target.closest('[data-svcradius]');
    if (sr) { svcCapture(); if (svcDraft) svcDraft.radius = sr.dataset.svcradius; renderSvc(); return; }

    const sc = e.target.closest('[data-svccity]');
    if (sc) { svcCapture(); if (svcDraft) svcDraft.city = sc.dataset.svccity; renderSvc(); return; }

    const ss = e.target.closest('[data-svcsub]');
    if (ss) {
      svcCapture();
      if (svcDraft) {
        const v = ss.dataset.svcsub;
        const i = svcDraft.subs.indexOf(v);
        if (i >= 0) svcDraft.subs.splice(i, 1); else svcDraft.subs.push(v);
      }
      renderSvc();
      return;
    }

    if (e.target.closest('#svcadd')) {
      svcCapture();
      if (svcDraft && svcDraft.photos < 3) { svcDraft.photos++; renderSvc(); }
      return;
    }

    const sd = e.target.closest('[data-svcdim]');
    if (sd) { svcCapture(); svcDim = sd.dataset.svcdim; svcStep = 'dim'; renderSvc(); return; }

    const pe = e.target.closest('[data-svcpriceedit]');
    if (pe) {
      svcCapture();
      const p = pe.dataset.svcpriceedit.split('|');
      svcEdit = { dim: p[0], key: p[1], from: svcStep };
      svcStep = 'price_edit';
      renderSvc();
      return;
    }

    const sq = e.target.closest('[data-svcquick]');
    if (sq) { const inp = $('#svc-price-input'); if (inp) inp.value = sq.dataset.svcquick; return; }

    if (e.target.closest('#svc-price-save')) {
      if (!svcEdit) return;
      const inp = $('#svc-price-input');
      const v = (inp ? inp.value : '').trim();
      svcDimSet(svcEdit.dim, svcEdit.key, v);
      svcStep = (svcEdit.from === 'dim') ? 'dim' : 'form';
      renderSvc();
      return;
    }

    if (e.target.closest('#svcbackprice')) { svcStep = 'form'; renderSvc(); return; }

    if (e.target.closest('[data-svcform]')) {
      const mt = $('#menu-title'), mb = $('#menu-body');
      if (mt) mt.textContent = '预约表单-预览';
      if (mb) mb.textContent = '这是买家会看到的预约表单预览（下一步做）。';
      openSheet('sheet-menu');
      return;
    }

    if (e.target.closest('#svcgo')) {
      if (svcCat && svcCat !== '清洁服务') gPublish(); else svcPublish();
      return;
    }

    // ---- 通用服务 / 房屋租赁表单 ----
    if (e.target.closest('#gadd')) {
      gCapture();
      if (gDraft && gDraft.photos < 3) { gDraft.photos++; renderOtherForm(); }
      return;
    }

    const mc = e.target.closest('[data-gmode]');
    if (mc) {
      $$('#svcpage [data-gmode]').forEach(x => x.classList.remove('on'));
      mc.classList.add('on');
      return;
    }

    const spc = e.target.closest('[data-gspec]');
    if (spc) {
      const k = spc.dataset.gspec;
      $$('#svcpage [data-gspec]').forEach(x => { if (x.dataset.gspec === k) x.classList.remove('on'); });
      spc.classList.add('on');
      return;
    }

    if (e.target.closest('#gaddon-add')) {
      const box = $('#gaddons');
      if (box && box.querySelectorAll('.gaddon').length < 6) {
        box.insertAdjacentHTML('beforeend', '<div class="gaddon pubpricewrap" style="margin-top:6px"><input class="gaddon-name" placeholder="名称"><input class="gaddon-price" inputmode="decimal" placeholder="加价"><span class="gaddon-del" style="cursor:pointer;color:#D8473A;padding:0 4px">✕</span></div>');
      }
      return;
    }

    if (e.target.closest('.gaddon-del')) { e.target.closest('.gaddon').remove(); return; }

    const ga = e.target.closest('[data-garea]');
    if (ga) { $$('#svcpage [data-garea]').forEach(x => x.classList.remove('on')); ga.classList.add('on'); return; }

    const gr = e.target.closest('[data-gradius]');
    if (gr) { $$('#svcpage [data-gradius]').forEach(x => x.classList.remove('on')); gr.classList.add('on'); return; }

    const rt = e.target.closest('[data-rent]');
    if (rt) {
      const rk = rt.dataset.rent;
      $$('#svcpage [data-rent]').forEach(x => { if (x.dataset.rent === rk) x.classList.remove('on'); });
      rt.classList.add('on');
      return;
    }

    const gu = e.target.closest('[data-gunit]');
    if (gu) { $$('#svcpage [data-gunit]').forEach(x => x.classList.remove('on')); gu.classList.add('on'); return; }

    const gb = e.target.closest('[data-gbills]');
    if (gb) { $$('#svcpage [data-gbills]').forEach(x => x.classList.remove('on')); gb.classList.add('on'); return; }
  }

  function init() {
    const pp = $('#pubpage'); if (pp) pp.addEventListener('click', onPubClick);
    const sp = $('#svcpage'); if (sp) sp.addEventListener('click', onSvcClick);
    const pubgo = $('#pubgo'); if (pubgo) pubgo.addEventListener('click', pubSubmit);
    const pubback = $('#pubback'); if (pubback) pubback.addEventListener('click', () => { const p = $('#pubpage'); if (p) p.classList.remove('on'); });
  }

  return { init, openItem, openService };
})();
