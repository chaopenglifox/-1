(() => {
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = "css/preview.css";
  document.head.append(sheet);

  const bar = document.createElement("nav");
  bar.id = "preview";
  bar.setAttribute("aria-label", "开发预览");
  const themes = { base: "原版", film: "暖光动画", monet: "莫奈草垛", ink: "水墨江湖" };
  const url = new URL(location.href);
  function select(theme) {
    document.documentElement.dataset.art = theme;
    for (const button of bar.children) {
      button.setAttribute("aria-pressed", String(button.value === theme));
    }
    // file 协议下只改锚点，避免切换时重新加载页面。
    if (location.hash !== "#" + theme) history.replaceState(null, "", "#" + theme);
  }
  for (const [key, label] of Object.entries(themes)) {
    const button = document.createElement("button");
    button.textContent = label;
    button.value = key;
    button.onclick = () => select(key);
    bar.append(button);
  }
  document.body.prepend(bar);
  const initial = url.hash.slice(1) || url.searchParams.get("preview");
  select(Object.hasOwn(themes, initial) ? initial : "film");
})();
