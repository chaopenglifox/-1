/* 小红圈网页原型 · 全局状态与数据访问。
   所有跨模块共享的状态（页签、关键词、筛选、地区、chatStore）只在这里声明；
   页面模块通过 Store 的 getter/setter 和读写函数访问，不再各自散落全局变量。 */
const Store = (() => {
  'use strict';

  let curK = 'service';
  const KW = { service: '', task: '', item: '' };
  let catSel = '', rSub = '', distSel = '', sortSel = '';
  const tabCat = { service: '', item: '' };
  let myA = 'Zetland';
  let rCity = '悉尼';
  let citySel = '悉尼';
  let allOpen = false;
  let chatStore = {};

  // 原脚本里的自动归类：service / task / item 的 cat 兜底，item.loc 从 v 的首段改写
  function initData() {
    DATA.service.forEach(x => {
      if (x.cat) return;
      x.cat = /清洁/.test(x.img + x.t) ? '清洁服务'
        : /搬家|搬运/.test(x.img + x.t) ? '家具搬运'
        : /机场/.test(x.img + x.t) ? '机场接送'
        : /作业|辅导/.test(x.img + x.t) ? '作业辅导'
        : /管家|跑腿/.test(x.img + x.t) ? '生活管家'
        : '其它';
    });
    DATA.task.forEach(x => {
      if (x.cat) return;
      x.cat = /清洁/.test(x.img + x.t) ? '清洁'
        : /搬家|组装|搬运/.test(x.img + x.t) ? '搬运'
        : /管家|跑腿/.test(x.img + x.t) ? '跑腿'
        : /设计/.test(x.img + x.t) ? '设计'
        : /寄存/.test(x.img + x.t) ? '寄存'
        : '其他';
    });
    DATA.item.forEach(x => {
      if (x.cat) return;
      x.cat = /沙发|书桌|办公椅|椅|桌|家具/.test(x.img + x.t) ? '家具'
        : /自行|车/.test(x.img + x.t) ? '出行'
        : /电饭煲|空调|电器/.test(x.img + x.t) ? '电器'
        : '其他';
    });
    DATA.item.forEach(x => { x.loc = x.v.split('·')[0].trim(); });
  }

  // 预约对话的持久化（按服务标题 it.t 存取）
  function getChat(key) { return chatStore[key]; }
  function saveChat(key, state) { chatStore[key] = state; }
  function deleteChat(key) { delete chatStore[key]; }

  // 发布写回
  function addService(svc) { DATA.service.unshift(svc); }
  function addItem(item) { DATA.item.unshift(item); }

  // 需要 myA / rSub / rCity 的规则薄封装：纯公式仍在 Rules 里
  function kmFromA(loc) { return Rules.kmFromA(loc, myA); }
  function regionText() { return Rules.regionText(rSub, rCity); }

  return {
    get curK() { return curK; }, set curK(v) { curK = v; },
    KW,
    get catSel() { return catSel; }, set catSel(v) { catSel = v; },
    get rSub() { return rSub; }, set rSub(v) { rSub = v; },
    get distSel() { return distSel; }, set distSel(v) { distSel = v; },
    get sortSel() { return sortSel; }, set sortSel(v) { sortSel = v; },
    tabCat,
    get myA() { return myA; }, set myA(v) { myA = v; },
    get rCity() { return rCity; }, set rCity(v) { rCity = v; },
    get citySel() { return citySel; }, set citySel(v) { citySel = v; },
    get allOpen() { return allOpen; }, set allOpen(v) { allOpen = v; },
    get chatStore() { return chatStore; },

    initData, getChat, saveChat, deleteChat, addService, addItem, kmFromA, regionText
  };
})();
