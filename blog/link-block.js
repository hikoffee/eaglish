// 相關按鈕的彈窗（LINKMAP 第 3 支，Hiram 2026-12-11）。面板 HTML 在伺服器輸出裡（沒有 JS 也讀得到）；
// 這裡把它收進原生 <dialog>：只有讀者點按鈕才打開，Esc、關閉鈕、點背景都能關，打開時鎖住頁面捲動，關掉後焦點回到按鈕。
(() => {
  const block = document.querySelector('[data-link-block]');
  if (!block || typeof HTMLDialogElement !== 'function') return;
  const button = block.querySelector('[data-link-open]');
  const panel = block.querySelector('.link-panel');
  const close = panel?.querySelector('[data-link-close]');
  if (!button || !panel || !close) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'link-dialog';
  dialog.setAttribute('aria-labelledby', 'link-panel-title');
  block.append(dialog);
  dialog.append(panel);
  close.hidden = false;
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  block.classList.add('is-ready');
  button.addEventListener('click', event => {
    event.preventDefault();
    document.documentElement.classList.add('link-dialog-open');
    dialog.showModal();
    button.setAttribute('aria-expanded', 'true');
    close.focus();
  });
  close.addEventListener('click', () => dialog.close());
  // 點到面板外面（背景）就關；面板本身沒有留白，點在 dialog 上就是點在背景。
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('link-dialog-open');
    button.setAttribute('aria-expanded', 'false');
    button.focus();
  });
})();
