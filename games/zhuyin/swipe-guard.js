/* ==========================================================================
   平板防誤觸保護模組（swipe-guard.js）
   - 攔截 Android 側邊手勢返回（Back）避免遊戲中斷跳出
   - 搭配 CSS overscroll-behavior: none 禁止下拉重新整理
   - 點擊「🎡 遊樂園首頁」仍可正常返回大廳，不影響底部上滑退出 App
   ========================================================================== */
(function () {
  "use strict";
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
    } catch (_err) {
      // file:/// 或受限環境忽略
    }
  }

  function armGuard() {
    if (!window.history || typeof window.history.replaceState !== "function") return;
    try {
      window.history.replaceState({ gameBackGuardBase: true }, "", window.location.href);
      pushSentinel();
      pushSentinel();
    } catch (_err) {
      // 忽略
    }
  }

  armGuard();

  // 每次觸控畫面（例如點圖卡）後若尚未補鎖，便在使用者互動內重新壓入一層有效紀錄，
  // 避免 Chrome 在第一次攔截後將後續紀錄視為無互動而跳過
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

  // 允許點擊「🎡 遊樂園首頁」正常跳轉
  document.addEventListener("click", function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest(".portal-home-link, .home-portal-link") : null;
    if (link) {
      leavingIntentionally = true;
    }
  }, true);

  window.addEventListener("popstate", function () {
    if (leavingIntentionally) return;
    needsUserRearm = true;
    pushSentinel();
    showGuardToast("🔒 防誤觸保護中：請點畫面繼續遊戲（回大廳請點左上角）");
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