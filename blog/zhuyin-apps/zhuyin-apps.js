// 文末下載區的兩顆商店鈕，捲動時浮在畫面下方（共用 articles/floating-offer.js）。
(function () {
  var group = document.querySelector('#download .app-download');
  if (group && window.ArticleFloatingOffer) window.ArticleFloatingOffer.mount(group);
})();
