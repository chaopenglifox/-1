/* 启动：数据初始化 → 各页面模块绑定 → 首页渲染 → 全局 [data-close] */
(function () {
  'use strict';

  Store.initData();

  TaskFlow.init();
  Detail.init();
  Booking.init();
  Publish.init();
  People.init();
  Home.init();
  Home.render();

  // 全局关闭：遮罩、各弹层右上角 ✕ 都带 data-close
  document.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) closeSheets();
  });
})();
