"use strict";
const $ = (s) => document.querySelector(s),
  esc = (s) => ProductContent.escape(s),
  safe = (s) => ProductContent.safeUrl(s);
const PAGE_SIZE = 12;
// Sheet rules shared with /calendar/ live in catalog-core.js.
const { LEOFOO_PLANS, classify, normalize, countdownText, timedCampaign, isClosingSoon,
  leofooPlanFor, groupLeofooForDisplay, leofooGroupStatus } = CatalogCore;
const LEOFOO_FAMILY_ALIASES = new Set(["六福莊", "六福莊飯店"]);
const catalogueFallback = document.querySelector('[data-snapshot-card]') ? $("#products").innerHTML : "";
const emptyPermanentOfferRegistry = Object.freeze({ schema: "eaglish.permanent-offers/v1", offers: [] });
const SAVED_KEY = ["www.eaglish.store", "eaglish.store"].includes(location.hostname) ? "eaglish-saved-v2" : "eaglish-design-saved-v2";
let loadingPromise = null, refreshedAt = 0, verifiedDay = "", buying = false;
const track = (name, data = {}) => window.SiteAnalytics?.track(name, data);
let products = [],
  currentStatus = "all",
  category = "",
  country = "",
  query = "",
  limit = PAGE_SIZE,
  loaded = false,
  toastTimer;
let saved = new Set();
try {
  saved = new Set(
    JSON.parse(localStorage.getItem(SAVED_KEY) || "[]"),
  );
} catch {}
const bookmark =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
function linkedText(text) {
  return String(text || "")
    .split(/(https?:\/\/[^\s<>]+)/g)
    .map((part) =>
      safe(part)
        ? `<a href="${esc(safe(part))}" target="_blank" rel="noopener noreferrer">${esc(part)}</a>`
        : esc(part),
    )
    .join("");
}
function notify(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 2200);
}
async function permanentOfferRegistry() {
  try {
    return await PermanentOffers.load("/config/permanent-offers.json");
  } catch (error) {
    console.error("Permanent offer registry ignored:", error);
    return emptyPermanentOfferRegistry;
  }
}
function updateSaved() {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]));
  } catch {}
  $("#saved-count").textContent = saved.size;
}
function countdownMarkup(p) {
  return timedCampaign(p) ? `<span class="closing-countdown${isClosingSoon(p.end) ? " is-urgent" : ""}" data-closing-date="${esc(p.end)}">${countdownText(p.end)}</span>` : "";
}
let todayClosingSignature = "";
function updateTodayClosing() {
  const region = $("#today-closing");
  if (!region) return;
  const today = ProductContent.today();
  const closing = products.filter(p => timedCampaign(p) && p.end === today);
  region.hidden = closing.length === 0;
  const signature = JSON.stringify(closing.map(p => [p.key, products.indexOf(p)]));
  if (signature !== todayClosingSignature) {
    $("#today-closing-products").innerHTML = closing.map(p => `<button data-detail="${products.indexOf(p)}">${esc(p.displayName || p.brand)} <span aria-hidden="true">↗</span></button>`).join("");
    todayClosingSignature = signature;
  }
  if (!closing.length) return;
  const seconds = Math.max(0, Math.ceil((Date.parse(today + "T00:00:00+08:00") + 86400000 - Date.now()) / 1000));
  const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
  const clock = $("#today-closing-clock");
  clock.textContent = [h, m, s].map(n => String(n).padStart(2, "0")).join(" : ");
  clock.dateTime = `PT${h}H${m}M${s}S`;
}
function updateCountdowns() {
  if (document.hidden) return;
  const expired = products.some(p => timedCampaign(p) && ProductContent.today() > p.end);
  if (expired) {
    products.forEach(p => { if (timedCampaign(p) && ProductContent.today() > p.end) p.status = classify(p.source); });
    render();
    if ($("#product-dialog").open && $("#detail [data-closing-date]")?.dataset.closingDate < ProductContent.today()) {
      $("#detail [data-buy-key]")?.remove();
      const label = $("#detail .status.timed");
      if (label) { label.textContent = "請重新查看當期團購"; label.classList.remove("timed"); }
    }
  }
  document.querySelectorAll("[data-closing-date]").forEach(el => {
    const text = countdownText(el.dataset.closingDate);
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle("is-urgent", isClosingSoon(el.dataset.closingDate));
  });
  updateTodayClosing();
}
function leofooCard(p, plans, matchedPlans) {
  const idx = products.indexOf(p);
  const saveProduct = currentStatus === "saved"
    ? plans.find(plan => plan && saved.has(plan.key)) || p
    : p;
  const saveIndex = products.indexOf(saveProduct);
  const calendarProduct = matchedPlans.find(plan => plan.status.key === "open") || matchedPlans[0] || p;
  const calendarIndex = products.indexOf(calendarProduct);
  const activeTimedPlan = matchedPlans.find(timedCampaign);
  const groupStatus = leofooGroupStatus(matchedPlans);
  const firstImage = p.images[0] || "";
  const backupImage = p.fallbackImage || p.images[1] || "";
  const cardImage = /^https:\/\/lh3\.googleusercontent\.com\/d\/[^\s]+\=w\d+$/.test(firstImage)
    ? firstImage.replace(/=w\d+$/, '=w480') : firstImage;
  const imageWidth = window.EntryImageWidths?.[firstImage] || 0;
  const responsive = /^\/assets\/[a-z0-9\/_-]+\.webp$/i.test(firstImage) && imageWidth > 480
    ? ` srcset="${esc(firstImage.replace(/\.webp$/, '-480.webp'))} 480w${imageWidth > 960 ? `, ${esc(firstImage.replace(/\.webp$/, '-960.webp'))} 960w` : ''}, ${esc(firstImage)} ${imageWidth}w" sizes="(max-width:700px) 90vw, (max-width:1100px) 45vw, 30vw"` : '';
  const planButtons = LEOFOO_PLANS.map((plan, planIndex) => {
    const product = plans[planIndex];
    return product
      ? `<button class="leofoo-plan-title" data-plan-code="${plan.code}" data-detail="${products.indexOf(product)}" aria-label="查看${esc(plan.label)}方案詳情">${esc(plan.label)}</button>`
      : `<button class="leofoo-plan-title" data-plan-code="${plan.code}" disabled aria-label="${esc(plan.label)}，方案資料待確認"><span>${esc(plan.label)}</span><small>資料待確認</small></button>`;
  }).join("");
  return `<article class="product-card leofoo-card" id="product-leofoo" data-product-key="${esc(p.key)}">
    <div class="product-picture"><button class="image-open" data-detail="${idx}" aria-label="查看 ${esc(p.displayName || p.brand)} 詳情">${firstImage ? `<img src="${esc(cardImage)}"${responsive}${backupImage ? ` data-fallback-src="${esc(backupImage)}"` : ''} alt="六福莊住宿三種方案" loading="lazy" decoding="async" fetchpriority="low" width="1000" height="750">` : "<span>六福莊住宿方案</span>"}</button><button class="save" data-save="${saveIndex}" aria-label="收藏 ${esc(saveProduct.brand)}" aria-pressed="${saved.has(saveProduct.key)}">${bookmark}</button></div>
    <div class="product-body"><div class="product-meta"><span class="status ${groupStatus.key}">${esc(groupStatus.label)}</span><span>${esc(p.category.split(/[,，]/)[0])}${p.country ? " / " + esc(p.country) : ""}</span></div>
    <h3>六福莊住宿｜三種方案</h3><div class="leofoo-plan-titles" aria-label="選擇六福莊住宿方案">${planButtons}</div><p class="product-description">${esc(p.description)}</p>
    <div class="product-bottom">${activeTimedPlan ? `<p class="date-line">${countdownMarkup(activeTimedPlan)}</p>` : ""}
    <a class="card-reading" href="/blog/leofoo/">閱讀選房指南</a>
    ${calendarProduct.start || calendarProduct.end ? `<button class="card-calendar" data-calendar-product="${calendarIndex}">加入行事曆</button>` : ""}
    <div class="card-primary-action"><a class="button primary" href="/blog/leofoo/#plans">比較三種方案</a></div>
    </div></div></article>`;
}
// 商品卡圖上的狀態標籤：限時團顯示倒數（剩 N 天，會自動更新），其他顯示狀態。書、教育資源不顯示。
function cardBadge(p) {
  if (p.kind === "book" || p.kind === "edu") return "";
  if (timedCampaign(p)) return `<span class="card-badge timed${isClosingSoon(p.end) ? " is-urgent" : ""}">${countdownMarkup(p)}</span>`;
  const text = p.kind === "coupon" && p.status.key === "open" ? "折扣碼" : p.status.long && p.status.key === "open" ? "常駐開團" : p.status.label;
  return `<span class="card-badge ${esc(p.status.key)}">${esc(text)}</span>`;
}
function card(p, leofooPlans = [], matchedLeofooPlans = []) {
  if (leofooPlans.length === LEOFOO_PLANS.length) return leofooCard(p, leofooPlans, matchedLeofooPlans);
  const idx = products.indexOf(p);
  const label =
    p.kind === "book"
      ? "康先生的作品"
      : p.kind === "edu"
        ? "教育・公益"
        : p.kind === "coupon" && p.status.key === "open"
          ? "折扣優惠"
          : p.status.label;
  const cta =
    p.kind === "edu"
      ? "查看資源"
      : p.kind === "book"
        ? "前往購書"
        : p.kind === "coupon"
          ? "前往優惠"
          : "前往團購";
  const retailerLinks = p.retailers
    .map(
      (r) =>
        `<a class="retailer-link" href="${esc(ProductContent.withUTM(r.url, p.brand))}" target="_blank" rel="sponsored nofollow noopener noreferrer" data-outbound-product-id="${esc(p.key)}" data-outbound-product-name="${esc(p.brand)}" data-outbound-group-type="book" data-outbound-source-surface="homepage_product_card" data-outbound-campaign-key="book" data-outbound-retailer="${esc(r.name)}" data-outbound-legacy-event="click_book">${esc(r.name)}</a>`,
    )
    .join("");
  const firstImage = p.images[0] || "";
  const backupImage = p.fallbackImage || p.images[1] || "";
  const cardImage = /^https:\/\/lh3\.googleusercontent\.com\/d\/[^\s]+\=w\d+$/.test(firstImage)
    ? firstImage.replace(/=w\d+$/, '=w480') : firstImage;
  const imageWidth = window.EntryImageWidths?.[firstImage] || 0;
  const responsive = /^\/assets\/[a-z0-9/_-]+\.webp$/i.test(firstImage) && imageWidth > 480
    ? ` srcset="${esc(firstImage.replace(/\.webp$/, '-480.webp'))} 480w${imageWidth > 960 ? `, ${esc(firstImage.replace(/\.webp$/, '-960.webp'))} 960w` : ''}, ${esc(firstImage)} ${imageWidth}w" sizes="(max-width:700px) 90vw, (max-width:1100px) 45vw, 30vw"` : '';
  // 即將開團：主按鈕先讓人看內容，LINE 提醒退到次要（Hiram 2026-11-25：「有人就是要看即將開團，不是只是要被提醒」）。
  const upcomingContent = p.status.key === "upcoming" && !p.kind;
  const contentUrl = p.article?.article || p.article?.contentUrl || "";
  const cardId = p.permanentOfferId
    ? `product-offer-${p.permanentOfferId}`
    : p.article?.id ? `product-${p.article.id}` : "";
  return `<article class="product-card" ${cardId ? `id="${esc(cardId)}"` : ""} data-product-key="${esc(p.key)}">
    <div class="product-picture"><button class="image-open" data-detail="${idx}" aria-label="查看 ${esc(p.displayName || p.brand)} 詳情">${firstImage ? `<img src="${esc(cardImage)}"${responsive}${backupImage ? ` data-fallback-src="${esc(backupImage)}"` : ''} alt="${esc(p.displayName || p.brand)}" loading="lazy" decoding="async" fetchpriority="low" width="1000" height="750">` : "<span>商品資訊</span>"}</button><button class="save" data-save="${idx}" aria-label="收藏 ${esc(p.displayName || p.brand)}" aria-pressed="${saved.has(p.key)}">${bookmark}</button>${cardBadge(p)}</div>
    <div class="product-body"><div class="product-meta"><span class="status ${p.status.key}${timedCampaign(p) ? " timed" : ""}">${label}</span><span>${esc(p.category.split(/[,，]/)[0])}${p.country ? " / " + esc(p.country) : ""}</span></div>
    <h3><button data-detail="${idx}" style="font:inherit;text-align:left;padding:0">${esc(p.displayName || p.brand)}</button></h3><p class="product-description">${esc(p.description)}</p>
    <div class="product-bottom">
    ${p.coupon && p.status.key === "open" ? `<div class="coupon-inline"><small>專屬折扣碼</small><code>${esc(p.coupon)}</code><button type="button" data-copy-code="${esc(p.coupon)}">複製折扣碼</button></div>` : ""}
    ${p.disclosure ? `<p class="small permanent-offer-disclosure">${esc(p.disclosure)}</p>` : ""}
    ${p.kind === "book" && retailerLinks ? `<div class="retailer-links">${retailerLinks}</div>` : `<div class="card-primary-action">${p.status.key === "open" ? `<a class="button primary" href="${esc(p.url)}" data-buy-key="${esc(p.key)}" target="_blank" rel="sponsored nofollow noopener noreferrer">${cta}</a>` : upcomingContent ? (contentUrl ? `<a class="button primary" href="${esc(contentUrl)}">看開團內容<span aria-hidden="true">→</span></a>` : `<button type="button" class="button primary" data-detail="${idx}">看開團內容</button>`) : p.status.key === "closed" && !p.kind ? (ProductContent.lineNotifyLink || (() => ""))({ surface: "homepage_product_card", product: p.brand, label: "開團通知我・LINE", className: "button primary line-notify" }) : `<button class="button secondary" data-save="${idx}">${saved.has(p.key) ? "已收藏 ✓" : "先收藏"}</button>`}</div>`}
    <div class="card-links">${upcomingContent ? (ProductContent.lineNotifyLink || (() => ""))({ surface: "homepage_product_card", product: p.brand, label: "LINE 提醒我", className: "card-reading card-line" }) : p.article?.article ? `<a class="card-reading" href="${esc(p.article.article)}">看選購筆記<span aria-hidden="true">↗</span></a>` : ""}<button type="button" class="card-more" data-detail="${idx}">${p.videos.length ? "詳情・影片" : "商品詳情"}</button></div>
    </div></div></article>`;
}
function render() {
  if (!refreshedAt && document.querySelector('[data-snapshot-card]')) return;
  updateTodayClosing();
  let list = products.filter(
    (p) =>
      (!country || p.country === country) &&
      (!category ||
        p.category
          .split(/[,，]/)
          .map((s) => s.trim())
          .includes(category)) &&
      (!query ||
        (p.brand + " " + p.description + " " + p.category)
          .toLowerCase()
          .includes(query)) &&
      (currentStatus === "all" || currentStatus === "saved"
        ? currentStatus === "all" ? !p.kind && p.status.key === "open" : saved.has(p.key)
        : currentStatus === "long"
          ? !p.kind && p.status.long && p.status.key === "open"
          : p.status.key === currentStatus && !p.kind && (currentStatus !== "open" || !p.status.long)),
  );
  const order = $("#sort").value;
  list = sortCatalog(list, currentStatus, order);
  const displayList = groupLeofooForDisplay(list, products);
  $("#result-count").textContent =
    `${displayList.length} 件選物${category ? "・" + category : ""}`;
  $("#products").innerHTML = list.length
    ? displayList.slice(0, limit).map(item => card(item.product, item.leofooPlans, item.matchedLeofooPlans)).join("")
    : `<div class="loading">${currentStatus === "saved" ? "還沒有符合條件的收藏。點商品右上角的書籤，就能留在這裡。" : currentStatus === "upcoming" && !query && !category ? `目前沒有已公布的即將開團商品。先逛逛開團中的好物，或加入 LINE 社群，新的團一公布就通知你。<br>${(ProductContent.lineNotifyLink || (() => ""))({ surface: "homepage_upcoming_empty", label: "加入 LINE 社群", className: "button primary line-notify" })}` : "沒有符合條件的商品，試試其他關鍵字或分類。"}<br><button class="filter-clear" id="reset-filters">✕ 清除篩選，看全部商品</button></div>`;
  $("#products").setAttribute("aria-busy", "false");
  $("#load-more").hidden = displayList.length <= limit;
  const remaining = Math.max(0, displayList.length - limit);
  $("#load-more").textContent =
    `再看 ${Math.min(PAGE_SIZE, remaining)} 件好物 ＋`;
  $("#show-all-products").hidden = remaining === 0;
  $("#show-all-products").textContent = `一次看全部 ${displayList.length} 件`;
  $("#browse-progress").textContent = displayList.length
    ? `已展示 ${Math.min(limit, displayList.length)}／${displayList.length} 件${remaining ? `，還有 ${remaining} 件等你逛` : "，已全部展示"}`
    : "";
  document.querySelectorAll("[data-category]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.category === category));
  });
  // Orange「清除篩選」bar whenever anything narrows the list (Hiram 2026-11-11).
  const activeBar = $("#active-filters");
  if (activeBar) {
    const statusLabel = currentStatus === "all" ? "" : (document.querySelector(`.status-tabs [data-status="${currentStatus}"]`)?.textContent || "").trim();
    const typed = $("#search").value.trim();
    const active = [statusLabel, category, country, typed && `「${typed}」`].filter(Boolean);
    activeBar.hidden = !active.length;
    $("#active-filters-label").textContent = active.join("・");
  }
  document
    .querySelectorAll("[data-status]")
    .forEach((b) =>
      b.setAttribute(
        "aria-pressed",
        b.dataset.status === currentStatus ? "true" : "false",
      ),
    );
  window.dispatchEvent(new Event("catalog-rendered"));
}
// Filter first, order the full result, then paginate. Never mutate Sheet order.
function sortCatalog(list, status, order, now = Date.now()) {
  const closing = (a, b) => (a.end || "9999").localeCompare(b.end || "9999");
  // A timed campaign that still has time left but ends within a week.
  const endingSoon = p => {
    const remaining = p.end ? Date.parse(p.end + "T00:00:00+08:00") + 86400000 - now : 0;
    return !p.status.long && remaining > 0 && remaining <= 7 * 86400000;
  };
  if (order === "closing") return [...list].sort(closing);
  if (order === "new") return [...list].sort((a, b) => (b.start || "").localeCompare(a.start || ""));
  if (status === "open") return [...list].sort(closing);
  if (status === "long") return [...list];
  if (status === "all") {
    // Campaigns ending within a week come first, soonest first; the rest alternate as before.
    const soon = list.filter(endingSoon).sort(closing);
    const timed = list.filter(p => !p.status.long && !soon.includes(p)).sort(closing);
    const evergreen = list.filter(p => p.status.long);
    const mixed = [...soon];
    for (let i = 0; i < Math.max(timed.length, evergreen.length); i++) {
      if (timed[i]) mixed.push(timed[i]);
      if (evergreen[i]) mixed.push(evergreen[i]);
    }
    return mixed;
  }
  return [...list].sort((a, b) =>
    ({ open: 0, upcoming: 1, unknown: 2, closed: 3 }[a.status.key] -
     { open: 0, upcoming: 1, unknown: 2, closed: 3 }[b.status.key]) || Number(b.featured) - Number(a.featured));
}
function setStatus(value) {
  currentStatus = value;
  $("#sort").value = value === "open" ? "closing" : "recommended";
  limit = PAGE_SIZE;
  render();
}
function showSaved() {
  category = "";
  country = "";
  if ($("#country")) $("#country").value = "";
  $("#category").value = "";
  query = "";
  $("#search").value = "";
  setStatus("saved");
  $("#catalog").scrollIntoView();
}
function openDetail(index, refreshing = false) {
  const p = products[index];
  if (!p) return;
  if (!refreshing) track("open_details_modal", { group_name: p.brand, event_category: "engagement" });
  $("#product-dialog").dataset.productKey = p.key;
  const upcomingUrl = p.article?.article || p.article?.contentUrl || "";
  const photo = p.images.length
    ? `<div class="detail-photo"><img id="detail-image" src="${esc(p.images[0])}"${p.fallbackImage || p.images[1] ? ` data-fallback-src="${esc(p.fallbackImage || p.images[1])}"` : ""} alt="${esc(p.displayName || p.brand)}"><div class="gallery-controls" ${p.images.length < 2 ? "hidden" : ""}><button id="photo-prev" aria-label="上一張商品圖片">←</button><span id="photo-count">1 / ${p.images.length}</span><button id="photo-next" aria-label="下一張商品圖片">→</button></div></div>`
    : "";
  $("#detail").innerHTML =
    `<div class="detail-layout">${photo}<div class="detail-copy"><span class="status ${p.status.key}${timedCampaign(p) ? " timed" : ""}">${p.status.label}</span><h2 id="detail-title">${esc(p.displayName || p.brand)}</h2><p>${esc(p.description)}</p>${timedCampaign(p) ? `<p class="date-line">${countdownMarkup(p)}</p>` : ""}${p.coupon && p.status.key === "open" ? `<p>折扣碼：<strong>${esc(p.coupon)}</strong> <button type="button" class="text-link" id="copy-coupon">複製</button></p>` : ""}${p.disclosure ? `<p class="small permanent-offer-disclosure">${esc(p.disclosure)}</p>` : ""}${p.status.key === "open" ? `<a class="button primary" href="${esc(p.url)}" data-buy-key="${esc(p.key)}" target="_blank" rel="sponsored nofollow noopener noreferrer">前往團購</a>` : !p.kind && p.status.key === "upcoming" ? `<p>還沒開團，內容可以先看；想在開團當天收到通知，加入 LINE 社群。</p>${upcomingUrl ? `<a class="button primary" href="${esc(upcomingUrl)}">看開團內容 →</a> ` : ""}${(ProductContent.lineNotifyLink || (() => ""))({ surface: "homepage_product_detail", product: p.brand, label: "開團提醒我・LINE", className: upcomingUrl ? "button line-notify" : "button primary line-notify" })}` : !p.kind && p.status.key === "closed" ? `<p>這一檔已結團。加入 LINE 社群，下次開團、補貨第一時間通知你。</p>${(ProductContent.lineNotifyLink || (() => ""))({ surface: "homepage_product_detail", product: p.brand, label: "加入 LINE 社群", className: "button primary line-notify" })}` : "<p>目前暫不提供訂購入口。</p>"}${p.article?.article && !(p.status.key === "upcoming" && !p.kind) ? `<p><a class="text-link" href="${esc(p.article.article)}">閱讀完整生活筆記 ↗</a></p>` : ""}<p class="small">商品、配送與售後由廠商提供，詳情以當期賣場為準。</p></div></div><div class="detail-sections">${[
      ["貼心說明", p.note],
      ["方案詳情", p.details],
      ["常見問題", p.qa],
      ["客服與售後", p.contacts],
    ]
      .filter((x) => x[1])
      .map(
        ([name, content]) => {
          const initiallyOpen = p.article?.id === "leofoo"
            ? name === "方案詳情"
            : name === "貼心說明";
          return `<details ${initiallyOpen ? "open" : ""}><summary>${name}</summary><p>${linkedText(content)}</p></details>`;
        },
      )
      .join(
        "",
      )}${p.videos.length ? '<details open><summary>使用影片</summary><div id="detail-videos"></div></details>' : ""}${
      p.blogUrl || p.googleDoc
        ? `<details><summary>延伸閱讀與介紹</summary>${[p.blogUrl, p.googleDoc]
            .filter(Boolean)
            .map(
              (u, i) =>
                `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${i === 0 ? "閱讀商品介紹" : "查看補充資料"} ↗</a>`,
            )
            .join("")}</details>`
        : ""
    }</div>`;
  let frame = 0;
  function change(n) {
    frame = (frame + n + p.images.length) % p.images.length;
    const image = $("#detail-image");
    image.dataset.fallbackSrc = p.fallbackImage || p.images[(frame + 1) % p.images.length] || "";
    delete image.dataset.fallbackAttempted;
    image.src = p.images[frame];
    $("#photo-count").textContent = `${frame + 1} / ${p.images.length}`;
  }
  if (p.images.length > 1) {
    $("#photo-prev").onclick = () => change(-1);
    $("#photo-next").onclick = () => change(1);
  }
  if (p.videos.length)
    ProductContent.mountVideos($("#detail-videos"), p.videos);
  if (p.coupon && p.status.key === "open")
    $("#copy-coupon").onclick = async () => {
      await PermanentOffers.copyCode(p.coupon, {
        onSuccess: () => {
          notify("折扣碼已複製");
          track("copy_coupon", { group_name: p.brand, coupon_code: p.coupon });
        },
        onFailure: () => notify("請長按選取折扣碼複製"),
      });
    };
  $("#product-dialog").showModal();
  window.dispatchEvent(new CustomEvent("product-detail-ready", { detail: p }));
}
document.addEventListener("error", (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.dataset.fallbackSrc || image.dataset.fallbackAttempted) return;
  image.dataset.fallbackAttempted = "true";
  image.removeAttribute("srcset");
  image.src = image.dataset.fallbackSrc;
}, true);
document.addEventListener("click", (e) => {
  const detail = e.target.closest("[data-detail]"),
    save = e.target.closest("[data-save]"),
    status = e.target.closest("[data-status]"),
    cat = e.target.closest("[data-category]");
  if (detail) openDetail(Number(detail.dataset.detail));
  if (save) {
    const p = products[Number(save.dataset.save)];
    if (saved.has(p.key)) {
      track("wishlist_remove", { group_name: p.brand });
      saved.delete(p.key);
      notify("已移出收藏");
    } else {
      track("wishlist_add", { group_name: p.brand });
      saved.add(p.key);
      notify("已加入收藏，留著慢慢選");
    }
    updateSaved();
    render();
  }
  if (status) setStatus(status.dataset.status);
  if (cat) {
    category = cat.dataset.category;
    // Scenario shortcuts start a fresh browse, not a hidden combination of old filters.
    country = query = "";
    $("#country").value = "";
    $("#search").value = "";
    $("#category").value = category;
    currentStatus = "all";
    $("#sort").value = "recommended";
    limit = PAGE_SIZE;
    render();
    $("#catalog").scrollIntoView();
  }
  if (e.target.closest("#reset-filters, [data-reset-filters]")) {
    category = "";
    country = "";
    if ($("#country")) $("#country").value = "";
    query = "";
    $("#category").value = "";
    $("#search").value = "";
    setStatus("all");
  }
});
$("#search").addEventListener("input", (e) => {
  query = e.target.value.trim().toLowerCase();
  limit = PAGE_SIZE;
  render();
});
$("#category").onchange = (e) => {
  category = e.target.value;
  limit = PAGE_SIZE;
  render();
};
$("#sort").onchange = () => render();
$("#load-more").onclick = () => {
  limit += PAGE_SIZE;
  render();
};
$("#show-all-products").onclick = () => {
  limit = products.length;
  render();
};
$("#saved-open").onclick = showSaved;
$("#search-open").onclick = () => {
  $("#catalog").scrollIntoView();
  $("#search").focus({ preventScroll: true });
};
$("#dialog-close").onclick = () => $("#product-dialog").close();
$("#product-dialog").addEventListener("click", (e) => {
  if (e.target === $("#product-dialog")) {
    const r = e.target.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      e.target.close();
  }
});
$("#product-dialog").addEventListener("close", () => {
  $("#detail").replaceChildren();
});
async function performLoad() {
  const permanentRegistry = await permanentOfferRegistry();
  try {
    const rows = await CatalogCore.fetchRows("現正開團");
    products = CatalogCore.buildCatalog(rows, permanentRegistry);
    // Migrate brand-only favourites once; retain original storage for rollback.
    try {
      if (!localStorage.getItem(SAVED_KEY + "-migrated")) {
        const names = new Set(["eg_wishlist", "eaglish-design-saved"].flatMap(k => {
          try { const a = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(a) ? a : []; } catch { return []; }
        }));
        products.forEach(p => { if (names.has(p.brand)) saved.add(p.key); });
        updateSaved();
        localStorage.setItem(SAVED_KEY + "-migrated", "1");
      }
    } catch {}
    refreshedAt = Date.now();
    verifiedDay = ProductContent.today();
    loaded = true;
    const cats = [
      ...new Set(
        products
          .flatMap((p) => p.category.split(/[,，]/).map((x) => x.trim()))
          .filter(Boolean),
      ),
    ];
    $("#category").innerHTML =
      '<option value="">全部分類</option>' +
      cats.map((c) => `<option>${esc(c)}</option>`).join("");
    $("#category").value = category;
    $("#source-status").textContent = "";
    render();
    window.dispatchEvent(new Event("catalog-ready"));
    updateSaved();
    if ($("#product-dialog").open) {
      const key = $("#product-dialog").dataset.productKey;
      const index = products.findIndex(p => p.key === key);
      if (index >= 0) {
        const scroll = $("#product-dialog").scrollTop;
        openDetail(index, true);
        $("#product-dialog").scrollTop = scroll;
      } else $("#product-dialog").close();
    }
    return true;
  } catch (e) {
    products = PermanentOffers.unavailableProducts(products, permanentRegistry);
    const ordinary = products.filter((p) => !p.kind);
    const displayOrdinary = groupLeofooForDisplay(ordinary, products);
    $("#source-status").innerHTML =
      '目前無法取得最新團購資料。<button id="retry" class="text-link">重新讀取</button>';
    $("#products").innerHTML = displayOrdinary.length
      ? displayOrdinary.map((item) => card(item.product, item.leofooPlans, item.matchedLeofooPlans)).join("")
      : catalogueFallback ||
      '<div class="loading"><a href="/guides/">先看選購方向</a>，或<a href="/blog/">閱讀生活筆記</a>。</div>';
    $("#products").setAttribute("aria-busy", "false");
    $("#result-count").textContent = displayOrdinary.length
      ? `${displayOrdinary.length} 件選物・即時狀態待確認`
      : "商品介紹目錄・即時狀態待確認";
    $("#load-more").hidden = true;
    $("#show-all-products").hidden = true;
    $("#browse-progress").textContent = "";
    $("#retry").onclick = load;
    refreshedAt = 0;
    loaded = true;
    updateTodayClosing();
    window.dispatchEvent(new Event("catalog-ready"));
    if ($("#product-dialog").open) {
      $("#detail [data-buy-key]")?.remove();
      $("#detail #copy-coupon")?.closest("p")?.remove();
      const label = $("#detail .status");
      if (label) label.textContent = "團購狀態待確認";
    }
    return false;
  }
}
function load() {
  if (loadingPromise) return loadingPromise;
  loadingPromise = performLoad().finally(() => { loadingPromise = null; });
  return loadingPromise;
}
function returnRefresh() {
  if (!document.hidden && (ProductContent.today() !== verifiedDay || Date.now() - refreshedAt > 30000)) load();
}
window.addEventListener("focus", returnRefresh);
window.addEventListener("focus", updateCountdowns);
document.addEventListener("visibilitychange", updateCountdowns);
setInterval(updateCountdowns, 1000);
document.addEventListener("visibilitychange", returnRefresh);
setInterval(() => {
  if (!document.hidden && (ProductContent.today() !== verifiedDay || Date.now() - refreshedAt > 300000)) load();
}, 60000);
document.addEventListener("click", async e => {
  const a = e.target.closest("[data-buy-key]");
  if (!a) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (buying) return;
  buying = true;
  const key = a.dataset.buyKey;
  const sourceSurface = a.closest("#product-dialog") ? "homepage_details_modal" : "homepage_product_card";
  const pending = window.open("about:blank", "_blank");
  if (pending) { pending.opener = null; pending.document.title = "正在確認當期團購"; }
  const exactMatches = products.filter(p => p.key === key && p.exactDestination && p.status.key === "open");
  if (exactMatches.length === 1) {
    const p = exactMatches[0];
    try {
      trackPermanentOffer(p, sourceSurface, a.textContent);
      if (pending && !pending.closed) pending.location.replace(p.url);
      else window.location.assign(p.url);
    } finally { buying = false; }
    return;
  }
  notify("正在確認最新團購入口…");
  try {
    const ok = await load();
    const matches = products.filter(p => p.key === key);
    const p = matches.length === 1 ? matches[0] : null;
    if (!ok || !p || p.status.key !== "open") {
      pending?.close();
      notify("目前無法確認可訂購，請稍後再試。");
      return;
    }
    const destination = ProductContent.withUTM(p.url, p.brand);
    window.SiteAnalytics?.outboundGroupbuy({
      productId: p.article?.id || p.key,
      productName: p.brand,
      groupType: p.kind === "coupon" ? "coupon" : p.status.long ? "evergreen" : "limited",
      sourceSurface,
      articleSlug: p.article ? new URL(p.article.article, location.href).pathname.split('/').filter(Boolean).at(-1) : '',
      destinationUrl: destination,
      ctaLabel: a.textContent,
      campaignKey: p.end || "evergreen",
      legacyEvent: p.kind === "coupon" ? "click_coupon" : "click_group",
      legacyData: { group_category: p.category },
    });
    if (pending && !pending.closed) pending.location.replace(destination);
    else window.location.assign(destination);
  } finally { buying = false; }
}, true);
function trackPermanentOffer(p, sourceSurface, ctaLabel) {
  window.SiteAnalytics?.outboundGroupbuy({
    productId: p.permanentOfferId,
    productName: p.brand,
    groupType: "coupon",
    sourceSurface,
    articleSlug: new URL(p.article.article, location.href).pathname.split("/").filter(Boolean).at(-1),
    destinationUrl: p.url,
    ctaLabel,
    campaignKey: p.permanentOfferId,
    legacyEvent: "click_coupon",
    legacyData: { group_category: p.category },
  });
}
let sharedLinkHandled = false;
function positionSharedOffer(offerId) {
  if (sharedLinkHandled) return false;
  const matches = products.filter(p => p.permanentOfferId === offerId && p.status.key === "open");
  const target = document.getElementById(`product-offer-${offerId}`);
  if (matches.length !== 1 || !target) return false;
  sharedLinkHandled = true;
  let frame = 0;
  let observer;
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    observer?.disconnect();
    document.removeEventListener("load", queueAlign, true);
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown"])
      window.removeEventListener(event, stop, true);
    window.removeEventListener("hashchange", stop);
  };
  const align = () => {
    frame = 0;
    if (stopped) return;
    if (!target.isConnected || location.hash !== `#product-offer-${offerId}`) return stop();
    target.scrollIntoView({ block: "center" });
  };
  const queueAlign = () => {
    if (stopped || frame) return;
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(align); });
  };
  // Resource cards and their real images can change the page height after the
  // first render. Follow only actual layout changes and stop at user intent.
  observer = new ResizeObserver(queueAlign);
  observer.observe(document.body);
  for (const element of [document.querySelector("main"), $("#products"), $("#coupon-products")])
    if (element) observer.observe(element);
  document.addEventListener("load", queueAlign, true);
  document.fonts?.ready.then(queueAlign);
  for (const event of ["wheel", "touchstart", "pointerdown", "keydown"])
    window.addEventListener(event, stop, { capture: true, once: true, passive: true });
  window.addEventListener("hashchange", stop, { once: true });
  queueAlign();
  return true;
}
function handleSharedLink() {
  if (sharedLinkHandled || !refreshedAt) return;
  const offerId = location.hash.match(/^#product-offer-([a-z0-9-]+)$/)?.[1];
  if (offerId) {
    queueMicrotask(() => positionSharedOffer(offerId));
    return;
  }
  sharedLinkHandled = true;
  const articleId = location.hash.match(/^#product-([a-z0-9-]+)$/)?.[1];
  if (articleId) {
    const matches = products.filter(p => p.article?.id === articleId);
    if (matches.length === 1) return openDetail(products.indexOf(matches[0]));
    if (articleId === "leofoo" && matches.some(leofooPlanFor)) {
      query = "六福莊"; $("#search").value = query; setStatus("all");
      $("#catalog").scrollIntoView();
      return;
    }
    // Missing or ambiguous campaigns do not inherit a checkout from another product.
    if (matches.length > 1) { query=matches[0].brand.toLowerCase(); $("#search").value=query; setStatus("all"); }
    $("#catalog").scrollIntoView();
    return;
  }
  const key = new URLSearchParams(location.search).get("p");
  if (!key) return;
  const exact = products.findIndex(p => p.key === key);
  if (exact >= 0) return openDetail(exact);
  const matches = products.filter(p => p.brand === key);
  if (matches.length === 1) openDetail(products.indexOf(matches[0]));
  else if (LEOFOO_FAMILY_ALIASES.has(key) && products.some(leofooPlanFor)) {
    query = "六福莊"; $("#search").value = query; setStatus("all");
    $("#catalog").scrollIntoView();
  }
  else if (matches.length > 1) {
    query = key.toLowerCase(); $("#search").value = key; setStatus("all");
    $("#catalog").scrollIntoView();
  }
}
window.addEventListener("catalog-rendered", handleSharedLink);
window.addEventListener("catalog-ready", handleSharedLink);
updateSaved();
const loadCatalogueAfterPaint = () => {
  setTimeout(() => {
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 2000 });
    else load();
  }, 1500);
};
document.querySelector('.hero-entry-actions a[href="#catalog"]')?.addEventListener('click', load);
if (location.hash.startsWith("#product-") || location.hash === '#catalog' || new URLSearchParams(location.search).has("p")) load();
else if (document.readyState === "complete") loadCatalogueAfterPaint();
else window.addEventListener("load", loadCatalogueAfterPaint, { once: true });
