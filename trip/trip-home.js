/* /trip/ home progressive enhancement. Without it every destination stays visible
   and the page is complete. No network or third-party code: it filters the
   server-rendered cards by continent, and shows the Taiwan places this browser
   saved earlier (same local key the previous travel atlas used). */
(() => {
  'use strict';
  const chips = document.querySelector('[data-continent-chips]');
  const grid = document.querySelector('[data-home-guides]');
  if (chips && grid) {
    const buttons = [...chips.querySelectorAll('[data-continent]')];
    const cards = [...grid.querySelectorAll('.dest-card')];
    const status = document.getElementById('destinations-status');
    chips.hidden = false;
    chips.addEventListener('click', event => {
      const button = event.target.closest('[data-continent]');
      if (!button) return;
      const value = button.dataset.continent;
      let shown = 0;
      for (const card of cards) {
        card.hidden = value !== 'all' && card.dataset.region !== value;
        if (!card.hidden) shown++;
      }
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      if (status) status.textContent = `${button.textContent} ${shown} 個國家`;
    });
  }

  const list = document.querySelector('[data-trip-list]');
  const source = document.getElementById('trip-list-places');
  if (!list || !source) return;
  // 清單存在這個瀏覽器；?list=a,b,c 是家人分享來的清單（先顯示，按「存成我的清單」才寫入）。
  let places, key = source.dataset.storageKey, ids = [], shared = null;
  const valid = arr => [...new Set(arr.filter(id => typeof id === 'string' && places[id]))].slice(0, 200);
  try { places = JSON.parse(source.textContent); } catch { return; }
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) || 'null');
    if (saved && saved.version === 1 && Array.isArray(saved.ids)) ids = valid(saved.ids);
  } catch { /* storage blocked or corrupt: start empty */ }
  try {
    const param = new URLSearchParams(window.location.search).get('list');
    if (param) { const fromLink = valid(param.split(',')); if (fromLink.length) shared = fromLink; }
  } catch { /* ignore a malformed link */ }
  const items = list.querySelector('[data-trip-list-items]');
  const count = list.querySelector('[data-trip-list-count]');
  const feedback = document.getElementById('trip-list-feedback');
  const actions = list.querySelector('[data-trip-list-actions]');
  const statusLine = list.querySelector('[data-trip-list-status]');
  const sharedLine = list.querySelector('[data-trip-list-shared]');
  const mapsSearch = source.dataset.mapsSearch || '', mapsDir = source.dataset.mapsDir || '';
  const current = () => shared || ids;
  const persist = () => { if (shared) return; try { window.localStorage.setItem(key, JSON.stringify({ version: 1, ids })); } catch { /* keep the page usable */ } };
  const setCurrent = next => { if (shared) shared = next; else { ids = next; persist(); } };
  const mapUrl = id => mapsSearch && places[id][2] ? mapsSearch + encodeURIComponent(places[id][2]) : '';
  const listUrl = () => window.location.origin + '/trip/?list=' + current().map(encodeURIComponent).join(',') + '#atlas-planning';
  // Google 地圖路線最多串 10 站（起點、終點和 8 個中途點）。
  const routeUrl = () => {
    const stops = current().map(id => places[id][2]).filter(Boolean).slice(0, 10);
    if (!mapsDir || stops.length < 2) return stops.length === 1 && mapsSearch ? mapsSearch + encodeURIComponent(stops[0]) : '';
    let url = mapsDir + '&origin=' + encodeURIComponent(stops[0]) + '&destination=' + encodeURIComponent(stops[stops.length - 1]);
    if (stops.length > 2) url += '&waypoints=' + encodeURIComponent(stops.slice(1, -1).join('|'));
    return url;
  };
  const listText = () => {
    const lines = [`台灣旅程清單（${current().length} 個地點）`];
    current().forEach((id, i) => {
      const [name, href, , category, county] = places[id];
      lines.push(`${i + 1}. ${name}${[category, county].filter(Boolean).length ? '｜' + [category, county].filter(Boolean).join('・') : ''}`);
      const map = mapUrl(id); if (map) lines.push(`   地圖 ${map}`);
      if (href && href.charAt(0) === '/') lines.push(`   介紹 ${window.location.origin}${href}`);
    });
    const route = routeUrl();
    if (route && current().length > 1) lines.push('', `Google 地圖路線：${route}${current().length > 10 ? '（前 10 站）' : ''}`);
    lines.push('', `清單連結：${listUrl()}`, '鷹家遠行所 www.eaglish.store/trip/');
    return lines.join('\n');
  };
  async function copy(text, done) {
    try { await navigator.clipboard.writeText(text); statusLine.textContent = done; return true; }
    catch {
      statusLine.textContent = '';
      const label = document.createElement('label'); label.textContent = '按住全選後複製';
      const area = document.createElement('textarea'); area.readOnly = true; area.rows = 6; area.value = text;
      label.append(area); statusLine.append(label); area.focus(); area.select(); return false;
    }
  }
  // 複製成功：按鈕文字短暫換成「已複製」。
  let doneTimer = 0;
  const flash = (button, text) => {
    const label = button.querySelector('span'); if (!label) return;
    const original = label.dataset.label || label.textContent; label.dataset.label = original;
    button.classList.add('is-done'); label.textContent = text;
    clearTimeout(doneTimer); doneTimer = setTimeout(() => { button.classList.remove('is-done'); label.textContent = original; }, 2400);
  };
  function move(id, delta) {
    const arr = [...current()], i = arr.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setCurrent(arr);
    if (feedback) feedback.textContent = `${places[id][0]} 移到第 ${j + 1} 個`;
    render();
    items.querySelector(`[data-move="${delta < 0 ? 'up' : 'down'}"][data-id="${CSS.escape(id)}"]`)?.focus();
  }

  // 線條圖示（裝飾用，按鈕都有 aria-label）。
  const ICON = { up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', remove: '<path d="M6 6l12 12M18 6 6 18"/>' };
  const iconButton = (kind, label) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'plan-icon-button'; b.setAttribute('aria-label', label); b.title = label;
    b.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">${ICON[kind]}</svg>`;
    return b;
  };

  function render() {
    items.textContent = '';
    const arr = current();
    arr.forEach((id, index) => {
      const [name, href, , category, county] = places[id];
      const li = document.createElement('li');
      const num = document.createElement('span');
      num.className = 'plan-stop-number'; num.setAttribute('aria-hidden', 'true'); num.textContent = String(index + 1);
      const body = document.createElement('span');
      body.className = 'plan-stop-body';
      const a = document.createElement('a');
      a.href = href;
      a.textContent = name;
      if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      body.append(a);
      if (county || category) {
        const meta = document.createElement('span');
        meta.className = 'plan-stop-meta';
        meta.textContent = [county, category].filter(Boolean).join('　');
        body.append(meta);
      }
      const tools = document.createElement('span');
      tools.className = 'plan-saved-tools';
      for (const [dir, delta] of [['up', -1], ['down', 1]]) {
        const b = iconButton(dir, `${name} ${dir === 'up' ? '往前移' : '往後移'}`);
        b.dataset.move = dir; b.dataset.id = id;
        b.disabled = dir === 'up' ? index === 0 : index === arr.length - 1;
        b.addEventListener('click', () => move(id, delta));
        tools.append(b);
      }
      const remove = iconButton('remove', `從清單移除 ${name}`);
      remove.dataset.remove = id;
      remove.addEventListener('click', () => {
        setCurrent(current().filter(other => other !== id));
        if (feedback) feedback.textContent = `已移除 ${name}`;
        render();
        (items.querySelector('button') || list.querySelector('.plan-link'))?.focus();
      });
      tools.append(remove);
      li.append(num, body, tools);
      items.append(li);
    });
    count.textContent = arr.length ? (shared ? `這份清單有 ${arr.length} 個台灣地點。` : `存在這個瀏覽器的 ${arr.length} 個台灣地點，可以調整順序。`) : '清單已清空。';
    if (actions) {
      actions.hidden = !arr.length;
      const route = actions.querySelector('[data-list-action="route"]'), url = routeUrl();
      route.hidden = !url; if (url) route.href = url;
      actions.querySelector('[data-list-action="save"]').hidden = !shared;
      // 分享來的清單：主動作是「存成我的清單」，路線退成文字動作；自己的清單：主動作是路線。
      route.classList.toggle('is-primary', !shared);
    }
    if (sharedLine) {
      sharedLine.hidden = !shared;
      sharedLine.textContent = shared ? `這是分享給你的清單。按「存成我的清單」就能在這個瀏覽器繼續編輯${ids.length ? `（會取代目前存的 ${ids.length} 個地點）` : ''}。` : '';
    }
  }
  actions?.addEventListener('click', async event => {
    const target = event.target.closest('button[data-list-action]'); if (!target) return;
    const kind = target.dataset.listAction;
    if (kind === 'copy' && await copy(listText(), '已複製，可以直接貼到 LINE、備忘錄或 Google 文件。')) flash(target, '已複製');
    if (kind === 'share') {
      if (navigator.share) { try { await navigator.share({ title: '台灣旅程清單', text: listText() }); statusLine.textContent = ''; } catch (e) { if (e && e.name !== 'AbortError') await copy(listUrl(), '已複製清單連結，家人打開就看到同一份清單。'); } }
      else if (await copy(listUrl(), '已複製清單連結，家人打開就看到同一份清單。')) flash(target, '已複製連結');
    }
    if (kind === 'save' && shared) {
      ids = shared; shared = null; persist();
      statusLine.textContent = '已存成你的清單，之後打開遠行所首頁就看得到。';
      try { const u = new URL(window.location.href); u.searchParams.delete('list'); window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash); } catch { /* keep going */ }
      render();
    }
  });
  if (!current().length) return;
  list.hidden = false;
  render();
})();
