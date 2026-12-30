/* 小红圈网页原型 · 共享 UI 小工具：选择器、弹层开关、HTML 转义 */
const $ = (s, root) => (root || document).querySelector(s);
const $$ = (s, root) => Array.from((root || document).querySelectorAll(s));

// 所有用户输入拼进 innerHTML 前都必须过这里（聊天、订单信息、发布标题/描述等）
function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function closeSheets() {
  $$('.sheet.on, .overlay.on').forEach(e => e.classList.remove('on'));
}

function openSheet(id) {
  closeSheets();
  const sh = document.getElementById(id);
  const ov = document.getElementById('overlay');
  if (sh) sh.classList.add('on');
  if (ov) ov.classList.add('on');
}

// 调试/外部访问入口（页面模块仍直接使用上面的函数）
window.UI = { $, $$, esc, openSheet, closeSheets };
