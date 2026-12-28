/* ==========================================================================
   語文闖關｜最高安全雲端一次性通行碼防護罩 ＋ 平板防側滑返回保護（portal-guard.js）
   - 防止直接貼網址、存書籤、開新分頁或換裝置繞過《語文闖關遊樂園》密碼
   - 僅在 Google Apps Script 驗票通過（並立刻作廢通行碼）後，才載入遊戲主程式
   - 遊戲載入後自動啟用平板防側滑返回保護，避免闖關中誤觸退出重輸密碼
   - 全程不寫入 localStorage / sessionStorage / cookie，密碼與通行碼零留存
   ========================================================================== */
(function () {
  "use strict";

  var AUTH_API = "https://script.google.com/macros/s/AKfycbzTvCQ_44IlMgfk820PydRlZWvnCCoj0_QFDpyyVAJc5Ba0hrtYz8RsF6IXixAtk20V/exec";
  var scriptEl = document.currentScript;
  if (!scriptEl) return;

  var gameId = scriptEl.getAttribute("data-game-id") || "";
  var portalUrl = scriptEl.getAttribute("data-portal-url") || "https://genikid-ai.github.io/zhuyin-game-portal/";
  var appSrc = scriptEl.getAttribute("data-app-src") || "app.js";

  function enableBackSwipeGuard() {
    if (window.__GAME_BACK_SWIPE_GUARD_ACTIVE__) return;
    window.__GAME_BACK_SWIPE_GUARD_ACTIVE__ = true;

    var leavingIntentionally = false;
    var toastTimer = null;
    var toastEl = null;

    function showGuardToast(message) {
      if (!document.body) return;
      if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.id = "back-swipe-guard-toast";
        toastEl.setAttribute("role", "status");
        toastEl.setAttribute("aria-live", "polite");
        toastEl.style.cssText =
          "position:fixed;top:16px;left:50%;transform:translateX(-50%) translateY(-16px);z-index:100000;" +
          "padding:10px 20px;border-radius:999px;background:rgba(36,64,48,0.92);color:#fffef6;" +
          "border:2px solid rgba(255,232,163,0.75);box-shadow:0 8px 22px rgba(0,0,0,0.24);" +
          "font-family:'Chiron GoRound TC','Noto Sans TC','Microsoft JhengHei',sans-serif;" +
          "font-size:clamp(0.86rem,1.25vw,1.02rem);font-weight:800;letter-spacing:0.03em;" +
          "white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;" +
          "pointer-events:none;opacity:0;transition:opacity 0.2s ease,transform 0.2s ease;";
        document.body.appendChild(toastEl);
      }
      toastEl.textContent = message;
      requestAnimationFrame(function () {
        toastEl.style.opacity = "1";
        toastEl.style.transform = "translateX(-50%) translateY(0)";
      });
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        if (toastEl) {
          toastEl.style.opacity = "0";
          toastEl.style.transform = "translateX(-50%) translateY(-16px)";
        }
      }, 2300);
    }

    function pushSentinel() {
      if (!window.history || typeof window.history.pushState !== "function") return;
      try {
        window.history.pushState({ gameBackGuard: Date.now() }, "", window.location.href);
      } catch (_err) {}
    }

    try {
      window.history.replaceState({ gameBackGuardBase: true }, "", window.location.href);
      pushSentinel();
      pushSentinel();
    } catch (_err) {}

    var needsUserRearm = true;
    var rearmOnInteraction = function (ev) {
      if (leavingIntentionally || !needsUserRearm) return;
      var link = ev && ev.target && ev.target.closest ? ev.target.closest(".portal-home-link, .home-portal-link") : null;
      if (link) {
        leavingIntentionally = true;
        return;
      }
      needsUserRearm = false;
      pushSentinel();
    };
    document.addEventListener("pointerdown", rearmOnInteraction, { capture: true, passive: true });
    document.addEventListener("touchstart", rearmOnInteraction, { capture: true, passive: true });

    document.addEventListener("click", function (ev) {
      var link = ev.target && ev.target.closest ? ev.target.closest(".portal-home-link, .home-portal-link") : null;
      if (link) leavingIntentionally = true;
    }, true);

    window.addEventListener("popstate", function () {
      if (leavingIntentionally) return;
      needsUserRearm = true;
      pushSentinel();
      showGuardToast("🔒 闖關防誤觸保護中：請點畫面繼續遊戲（回大廳請點左上角）");
    });
  }

  function loadGameScript(onDone) {
    enableBackSwipeGuard();
    var s = document.createElement("script");
    s.src = appSrc;
    s.onload = function () {
      if (typeof onDone === "function") onDone();
    };
    s.onerror = function () {
      showStatus("遊戲程式載入失敗，正在返回語文闖關遊樂園…");
      setTimeout(redirectToPortal, 1200);
    };
    document.body.appendChild(s);
  }

  function redirectToPortal() {
    window.location.replace(portalUrl);
  }

  // 本機雙擊檔案（file:///）保留開發預覽便利；線上 HTTP/HTTPS 全面強制驗票
  if (window.location.protocol === "file:") {
    loadGameScript();
    return;
  }

  // 建立遮罩層（驗證完成前不顯示任何遊戲或班級資料）
  var overlay = document.createElement("div");
  overlay.id = "portal-guard-overlay";
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-live", "polite");
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;" +
    "background:linear-gradient(180deg,#fffdf4 0%,#f0faf2 100%);color:#2a4534;font-family:'Chiron GoRound TC','Noto Sans TC','Microsoft JhengHei',sans-serif;";

  var card = document.createElement("div");
  card.style.cssText =
    "padding:26px 32px;border-radius:26px;background:rgba(255,254,248,0.96);border:3px solid #c5e3cd;" +
    "box-shadow:0 12px 28px rgba(36,78,52,0.14);max-width:min(420px,92vw);";

  var iconEl = document.createElement("div");
  iconEl.textContent = "🔐";
  iconEl.style.cssText = "font-size:2.4rem;line-height:1;margin-bottom:10px;";

  var msgEl = document.createElement("div");
  msgEl.textContent = "正在驗證語文闖關通行權限…";
  msgEl.style.cssText = "font-size:1.12rem;font-weight:800;letter-spacing:0.04em;";

  var subEl = document.createElement("div");
  subEl.textContent = "請稍候，驗證完成將自動進入遊戲";
  subEl.style.cssText = "font-size:0.88rem;font-weight:700;color:#5a7564;margin-top:6px;";

  card.appendChild(iconEl);
  card.appendChild(msgEl);
  card.appendChild(subEl);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  function showStatus(title, sub) {
    msgEl.textContent = title;
    if (typeof sub === "string") subEl.textContent = sub;
  }

  function removeOverlay() {
    if (overlay && overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  }

  function extractAndScrubTicket() {
    var rawHash = String(window.location.hash || "");
    if (window.history && typeof window.history.replaceState === "function") {
      try {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (_err) {}
    }
    var match = rawHash.match(/(?:^#|&)pass=([^&]+)/);
    if (!match || !match[1]) return "";
    try {
      return decodeURIComponent(match[1]).trim();
    } catch (_err) {
      return "";
    }
  }

  var ticket = extractAndScrubTicket();
  if (!ticket || !gameId) {
    showStatus("請先從「語文闖關遊樂園」首頁輸入密碼", "正在為您返回首頁…");
    redirectToPortal();
    return;
  }

  var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  var timer = controller ? setTimeout(function () { controller.abort(); }, 12000) : null;

  fetch(AUTH_API, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      action: "consumeTicket",
      gameId: gameId,
      ticket: ticket
    }),
    credentials: "omit",
    cache: "no-store",
    signal: controller ? controller.signal : undefined
  })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP_" + res.status);
      return res.json();
    })
    .then(function (data) {
      if (timer) clearTimeout(timer);
      if (data && data.ok === true) {
        showStatus("驗證通過！正在載入遊戲…", "本次通行碼已作廢，不會留存於瀏覽器");
        loadGameScript(removeOverlay);
      } else {
        iconEl.textContent = "🛡️";
        showStatus((data && data.message) || "通行驗證無效或已過期", "正在返回語文闖關遊樂園首頁…");
        setTimeout(redirectToPortal, 950);
      }
    })
    .catch(function () {
      if (timer) clearTimeout(timer);
      iconEl.textContent = "⚠️";
      showStatus("無法完成雲端通行驗證", "正在返回語文闖關遊樂園首頁…");
      setTimeout(redirectToPortal, 1100);
    });
})();
/* 禁止平板長按圖片／連結跳出下載與複製功能列，以及圖片拖曳 */
(function () {
  "use strict";
  if (window.__ANTI_LONGPRESS_MENU_ACTIVE__) return;
  window.__ANTI_LONGPRESS_MENU_ACTIVE__ = true;
  document.addEventListener("contextmenu", function (ev) {
    var tag = ev.target && ev.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    ev.preventDefault();
  }, true);
  document.addEventListener("dragstart", function (ev) {
    if (ev.target && (ev.target.tagName === "IMG" || ev.target.tagName === "A")) {
      ev.preventDefault();
    }
  }, true);
})();