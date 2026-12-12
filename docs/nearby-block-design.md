# 周邊推薦區塊設計

## 目的

- Hiram 12/11 11:54 的原話：「那些找不到的點也可以去研究，或者是做一個周邊行程推薦，你可以再新增按鈕……每一個都要有 Call to Action，想辦法讓它賺錢」。
- 目標一：每篇文章至少一個 CTA（行動按鈕）。
- 目標二：旅遊文新增「周邊推薦」區塊，含周邊景點、住宿、交通，每項各帶一顆按鈕。
- 通路只用現有聯盟：Klook aid=43858、KKday cid=22159、Agoda cid=1957330。
- 所有外部連結的 rel 一律是 `sponsored nofollow noopener`。
- 範圍數字：
  - 全站 189 頁（另有 5 個跳轉頁不算）。
  - 套用 v2 之後有聯盟連結的頁面 123 頁。
  - 74 頁得到周邊推薦，共 219 項。
  - 已經至少有一種 CTA 的頁面 185 頁，剩 4 頁小改。
  - 改完後 189 頁全部至少有一個 CTA。

## 資料結構

新增 `config/nearby-picks.json`，schema 為 `"eaglish.nearby-picks/v1"`。

- `pages` 以頁面路徑為鍵，例如 `/blog/…`、`/trip/…`。
- 每頁 `picks` 1～4 項。
- 每項欄位：
  - `kind`：lodging、ticket、tour、transport 其中之一。
  - `label`：名稱。
  - `text`：一行說明，不放價格。
  - `platform`：klook、kkday、agoda 其中之一。
  - `url`
  - `rel`
  - `status`：active、paused、ended 其中之一。
  - `image`：`{src, alt}`，`alt` 必填。

示範（/blog/leofoo/ 的兩項；尖括號是待填內容，不是實際值）：

```json
{
  "schema": "eaglish.nearby-picks/v1",
  "pages": {
    "/blog/leofoo/": {
      "picks": [
        {
          "kind": "lodging",
          "label": "<文中提到的飯店名稱>",
          "text": "<一行說明，不放價格>",
          "platform": "agoda",
          "url": "https://www.agoda.com/partners/partnersearch.aspx?pcs=1&cid=1957330&hl=zh-tw&hid=237243",
          "rel": "sponsored nofollow noopener",
          "status": "active",
          "image": { "src": "<該文該節已有的圖>", "alt": "<圖片說明>" }
        },
        {
          "kind": "ticket",
          "label": "六福村主題遊樂園門票",
          "text": "<一行說明，不放價格>",
          "platform": "kkday",
          "url": "https://www.kkday.com/zh-tw/product/6370-taiwan-leofoo-village-theme-park-ticket?cid=22159",
          "rel": "sponsored nofollow noopener",
          "status": "active",
          "image": { "src": "<該文該節已有的圖>", "alt": "<圖片說明>" }
        }
      ]
    }
  }
}
```

住宿項目有兩種寫法：

- 文中已有的飯店連結（如上例的 hid）。
- 「Agoda 城市搜尋」：`https://www.agoda.com/partners/partnersearch.aspx?pcs=1&cid=1957330&hl=zh-tw&city=<城市編號>`，已用轉址核對可用。
- Okinawa 北部親子攻略沒有可用的城市編號，該頁只放景點與交通，不放住宿。
- 「Agoda 城市搜尋」這類項目沒有對應的文中小節，縮圖用該文封面或該文任一張風景圖，alt 照圖寫。

## 程式與 CI 改動

### scripts/link-buttons.mjs

- 新增 `nearbyFor(pagePath, ctx)`。
- `article` 多一個 `path` 欄位。
- `buttonFor` 多第三種狀態，優先順序固定為：開團中 > 周邊推薦（旅遊頁）> 常用商品連結。
- 開團中：沿用 kind `'groupbuy'`，字用「正在開團」，連到站內文章 `#offer`。
- 周邊推薦：
  - 字沿用 travel 分類預設「這趟怎麼訂」，點了捲到 `#nearby`。
  - 新 kind 的名稱由 Grace 在第 0 批決定，與 `'groupbuy'`、`'buy-links'` 並列。
  - topics 為空、但有 nearby picks 的頁面也要出按鈕。
- 常用商品連結：沿用 kind `'buy-links'`，規則不變。
- 三種都沒有就回 null，不放按鈕。
- 頁面上的按鈕與彈窗是部署時重算，每天 00:07 排程部署也會換日，不需另外處理。

### validateRegistries 新增規則

- url 必須是 https，網域在 klook.com、kkday.com、agoda.com，且帶對應的 aid／cid。
- rel 含 sponsored 與 nofollow。
- 每頁 1～4 項，同頁 url 不重複。
- kind 在列舉內，status 在 active／paused／ended 內。
- text 過 BANNED（實測|實拍|實訪|聯盟行銷）與 PRICE（禁價格字樣）。
- 每項 `image.alt` 必填。
- 不可出現 gbf.tw。
- 頁面檔案要存在：`articleExists` 從只認 `/blog/<slug>/` 擴充到 `/trip/` 與 `/guides/` 路徑。
- 該頁要有一行揭露：「本文含聯盟連結，透過連結購買我們可能獲得分潤，價格不變。」或頁面現有的等義寫法。

### 測試

- 加進 `tests/link-buttons.test.mjs`。
- 涵蓋優先順序、topics 為空但有 picks、各條 CI 規則的通過與失敗案例。

## 版面（手機優先）

- 位置：文末「接著讀」之前。
- 結構：`<section id="nearby">`，H2「周邊推薦」加一句導語。
- 項目單欄直排。每項左邊 88px 縮圖，右邊是名稱與一行說明，下面是整列寬的按鈕。
- 按鈕高度 ≥48px，字依 kind 決定：
  - lodging：看住宿
  - ticket：看門票
  - tour：看行程
  - transport：看交通
- 名稱不用 H3，避免和「每個 H2/H3 要有 1～4 張圖」的規則衝突。
- 不排價格或規格卡片，不做橫向捲動，不做浮動遮罩。
- 揭露一行沿用頁面現有那一句，不重複放第二句。
- 按鈕文字不寫價格，也不寫「聯盟行銷」。

## 圖片規則

- 縮圖取自該文本身該節的圖，不用圖庫。
- 區塊內共 1～4 張圖，與 picks 數量一致。
- 每張圖都要有 alt。
- 每個 PR 要附各 H2／H3 的圖片張數，每個都要落在 1～4 張。

## 內容規則

- 只有旅遊文放周邊推薦。商品文、知識文不放，它們的 CTA 走現有 `buttonFor`：團購 registry 的 `#offer`，以及依主題的 buy-links。要補主題的頁面另列在 cta-plan 裡。
- 文字不寫「實測／實拍／實訪」，不寫「聯盟行銷」，不放價格。
- 不寫孩子的學校名稱與即時行蹤。
- 不放 gbf.tw。
- 團購項目一律指向站內 `#offer`，不帶 url。
- 說明文字一行，講「這項能解決什麼」，不誇大。

## 批次與驗收清單

### 批次

- 第 0 批：程式與設定 PR。內容是 `nearby-picks.json` 結構、`nearbyFor`、CI、測試，附一頁範例 /blog/leofoo/。
- 第 1～8 批：各頁資料與區塊。依 GSC 近 3 個月點擊由高到低，每批 10 篇，第 8 批 4 篇，共 74 頁、219 項。
- 第 1 批最前面三頁：
  - /blog/leofoo/（649）
  - /blog/caesar-kenting/（95）
  - /trip/guides/chiang-mai-with-kids/（25）
- 後面大多數頁面 GSC 點擊是 0，依網址字母排。

### 剩 4 頁小改

- /blog/fushan-gifts/：補一段和其他選物誌一樣的「開團提醒」，並請 Bingo 確認團購狀態。
- /blog/kids-english-apps/ 與 /blog/kids-learning-apps/：在 `article-topics.json` 補 english-books／english 主題，讓現有 buy-links 的 momo 英文繪本與博客來英文童書出現。
- /guides/ 目錄頁：顯示目前開團中的項目。

### 其他數字（供對照）

- 117 頁頁內已有「開團提醒」（#offer，LINE 通知）。
- 34 頁屬於團購按鈕，需 Bingo 把開團中項目登記進 `config/groupbuy-registry.json`。
- 15 頁頁內已有官網推薦連結。
- /trip/flights/ 有自家機票系統按鈕。

### 資料檔

位置在 mykingdom `library/brands/eaglish-aff-scan-2026-12-11/`：

- `nearby-picks-2026-12-11.csv`：每篇每項的連結、說明文字建議稿、基礎或新增。
- `nearby-picks-2026-12-11.md`：依批次整理。
- `cta-plan-2026-12-11.csv`：189 頁每頁的 CTA 類型。
- `aff-scan-2026-12-11-v2.csv`
- `aff-scan-2026-12-11-v2-summary.md`
- `aff-scan-2026-12-11-apply-list-v2-addendum.md`

### 每個 PR 的驗收

- [ ] CI（`validateRegistries`）與 `tests/link-buttons.test.mjs` 全過。
- [ ] Hallmark 手機版檢查結果附在 PR。
- [ ] UI UX Pro Max 手機版檢查結果附在 PR。
- [ ] 各 H2／H3 圖片張數附在 PR，且都在 1～4 張。
- [ ] 區塊內 1～4 張圖，每張有 alt。
- [ ] 沒有價格字樣、沒有 gbf.tw、沒有「實測／實拍／實訪」與「聯盟行銷」。
- [ ] 沒有孩子的學校名稱與即時行蹤。
- [ ] 每頁只有一行揭露。
- [ ] 按鈕高度 ≥48px，無橫向捲動，無浮動遮罩。
- [ ] 按鈕點了會捲到 `#nearby`。
