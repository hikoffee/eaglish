/* Homepage travel rail (Hiram 2026-12-02 ADH): a new starting country each day, and destinations this
   phone has already seen move to the back. Stored only in this browser (localStorage), never sent anywhere. */
(() => {
  "use strict";
  const rail = document.querySelector("[data-travel-rail]");
  if (!rail) return;
  const KEY = "eaglish.travelEntry.seen";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
  const write = (seen) => { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* private mode: rotation still works */ } };
  const cards = [...rail.querySelectorAll("[data-country]")];
  const day = Math.floor((Date.now() + 8 * 3600e3) / 86400e3); // Taipei calendar day
  const seen = read();
  const rotated = cards.map((card, i) => ({ card, order: (i - (day % cards.length) + cards.length) % cards.length }));
  // Least recently seen first (never seen = 0), then today's rotation.
  rotated.sort((a, b) => (seen[a.card.dataset.country] || 0) - (seen[b.card.dataset.country] || 0) || a.order - b.order);
  rotated.forEach(({ card }) => rail.append(card));
  rail.scrollLeft = 0;

  const mark = (id) => { const s = read(); s[id] = Date.now(); write(s); };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { mark(e.target.dataset.country); io.unobserve(e.target); }
    }, { threshold: 0.6 }); // viewport root: a card counts only when the section itself is on screen
    // Only cards the visitor actually scrolls to count as seen, after a short look.
    setTimeout(() => cards.forEach((c) => io.observe(c)), 1500);
  }
  rail.addEventListener("click", (e) => { const c = e.target.closest("[data-country]"); if (c) mark(c.dataset.country); });

  const controls = rail.parentElement.querySelector(".travel-entry-rail-controls");
  if (controls) {
    controls.hidden = false;
    const step = () => (cards[0].getBoundingClientRect().width || 260) + 16;
    controls.querySelector("[data-rail-prev]").addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: "smooth" }));
    controls.querySelector("[data-rail-next]").addEventListener("click", () => rail.scrollBy({ left: step(), behavior: "smooth" }));
  }
})();
