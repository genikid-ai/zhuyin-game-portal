/* ==========================================================================
   語文闖關遊樂園｜輕量 PWA Service Worker
   - 讓 Android Chrome 可安裝為完整全螢幕應用程式（不顯示網址列）
   - 所有網路請求一律即時連線（絕不快取 Google 試算表密碼驗證與成績寫入）
   ========================================================================== */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  // POST 與 Google Apps Script 請求直接交由瀏覽器原生處理
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.includes("script.google.com") || url.hostname.includes("googleusercontent.com")) {
    return;
  }
  event.respondWith(fetch(req));
});
