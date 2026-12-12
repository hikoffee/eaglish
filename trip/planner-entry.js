(() => {
  const entry = document.querySelector('[data-plan-entry]');
  const plan = document.getElementById('plan');
  if (!entry || !plan) return;
  const heading = plan.querySelector('h2');
  const footer = document.querySelector('footer');
  const nav = document.querySelector('.reading-nav');
  // Only this guide opts in: its stacked topic links and inline chapter list
  // already offer navigation, so the floating launcher must not cover them.
  const inlineGuideNav = [...document.querySelectorAll('body.cb-guide :is(.cb-topic-entries,.cb-toc)')];
  let queued = false;
  const visible = el => {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  };
  function update() {
    queued = false;
    const focus = document.activeElement;
    const rect = focus && focus !== document.body && focus !== entry ? focus.getBoundingClientRect() : null;
    // Reserve the launcher's whole touch area, including its focus ring and safe area.
    const obscuresFocus = rect && rect.right > window.innerWidth - 90 && rect.bottom > window.innerHeight - 110 && rect.top < window.innerHeight;
    const inlineNavigationShown = inlineGuideNav.some(el => visible(el) && (!el.classList.contains('cb-toc') || window.innerWidth < 1200));
    entry.hidden = visible(plan) || visible(footer) || inlineNavigationShown || Boolean(nav?.classList.contains('is-open')) || Boolean(obscuresFocus);
  }
  function schedule() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  // Reading navigation is inserted by its defer script before this script runs.
  if (nav) new MutationObserver(schedule).observe(nav, {attributes: true, attributeFilter: ['class']});
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  // LINKMAP 第 4 支：有景點面板（#trip-places，伺服器輸出）的頁面，按鈕改成打開彈窗；
  // 只有讀者點按鈕才打開，Esc、關閉鈕、點背景都能關，打開時鎖住頁面捲動，關掉後焦點回到按鈕。
  const places = entry.matches?.('[data-places-open]') ? document.getElementById('trip-places') : null;
  const closeButton = places?.querySelector('[data-trip-places-close]');
  if (places && closeButton && typeof HTMLDialogElement === 'function') {
    const dialog = document.createElement('dialog');
    dialog.className = 'trip-places-dialog';
    dialog.setAttribute('aria-labelledby', 'trip-places-title');
    places.before(dialog);
    dialog.append(places);
    closeButton.hidden = false;
    entry.setAttribute('aria-haspopup', 'dialog');
    entry.setAttribute('aria-expanded', 'false');
    let returnFocus = true;
    entry.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      returnFocus = true;
      document.documentElement.classList.add('trip-places-open');
      dialog.showModal();
      entry.setAttribute('aria-expanded', 'true');
      closeButton.focus();
    });
    closeButton.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) { dialog.close(); return; }
      // 面板裡連到本頁段落的連結：先關彈窗，再照常跳到那一段，焦點交給那一段的標題。
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const target = document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1)));
      if (!target) return;
      event.preventDefault();
      returnFocus = false;
      dialog.close();
      history.pushState(null, '', link.getAttribute('href'));
      const title = target.querySelector('h2') || target;
      title.setAttribute('tabindex', '-1');
      title.focus({preventScroll: true});
      target.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('trip-places-open');
      entry.setAttribute('aria-expanded', 'false');
      if (returnFocus) entry.focus();
      schedule();
    });
  }
  entry.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (entry.getAttribute?.('aria-haspopup') === 'dialog') return;
    event.preventDefault();
    if (location.hash !== '#plan') history.pushState(null, '', '#plan');
    if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({preventScroll: true}); }
    plan.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    schedule();
  });
  update();
})();
