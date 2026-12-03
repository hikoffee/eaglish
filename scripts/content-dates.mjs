// 內容日期共用小工具：generate-sitemap.mjs（lastmod）與 build-guides.mjs（modified 校驗）共用。
// 合法日曆日 YYYY-MM-DD（擋掉 2026-02-30、2026-1-5 這類）。
export const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
// 台北日曆日；sitemap lastmod、文章 modified 都不得晚於這天（Leo SEO P2 #10, 2026-12-02）。
export const taipeiToday = (now = new Date()) => new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit'}).format(now);
