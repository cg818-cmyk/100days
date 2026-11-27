/**
 * install-tip.js —— 首次打开时的「添加到主屏幕」引导
 *
 * iOS 不允许网页自动创建桌面图标（系统限制，无任何 API 可绕过），
 * 因此这里做的是：判断她用什么打开，给出对应的三步操作指引。
 *
 *  - 微信 / QQ 内置浏览器 → 引导切到 Safari
 *  - iOS Safari            → 引导分享按钮 → 添加到主屏幕
 *  - Android 浏览器        → 引导 ⋮ → 添加到主屏幕
 *  - 已是主屏幕独立应用    → 不显示
 *  - 桌面浏览器            → 不显示（方便自己调试）
 */
(function () {
  "use strict";

  var ua = navigator.userAgent || "";

  var isStandalone =
    window.navigator.standalone === true ||
    (window.matchMedia &&
      (window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches));

  if (isStandalone) return;

  var isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isWeChat = /MicroMessenger/i.test(ua);
  var isQQ = /QQ\/|QQBrowser|MQQBrowser/i.test(ua);
  var isAndroid = /Android|HarmonyOS/i.test(ua);

  if (!isIOS && !isAndroid) return; // 桌面端不打扰

  var mode = isWeChat || isQQ ? "wechat" : isIOS ? "ios" : "android";

  var STORE_KEY = "hd-install-tip";
  try {
    var seen = parseInt(localStorage.getItem(STORE_KEY) || "0", 10);
    if (seen && Date.now() - seen < 6 * 60 * 60 * 1000) return; // 6 小时内不重复弹
  } catch (e) {}

  var COPY = {
    wechat: {
      title: "用 Safari 打开效果最好",
      sub: "现在是微信内置浏览器，没法放到桌面",
      steps: ["点右上角「···」", "选「在 Safari 中打开」", "再点下方分享 → 添加到主屏幕"],
      arrow: "top"
    },
    ios: {
      title: "把它放到桌面",
      sub: "放好之后点开就是全屏，没有地址栏",
      steps: ["点屏幕底部中间的「分享」按钮", "往下滑，找到「添加到主屏幕」", "点右上角「添加」"],
      arrow: "bottom"
    },
    android: {
      title: "把它放到桌面",
      sub: "放好之后点开就是全屏，没有地址栏",
      steps: ["点右上角的「⋮」", "选「添加到主屏幕」", "确认「添加」"],
      arrow: "top"
    }
  };

  var copy = COPY[mode];

  var css =
    "#hd-tip{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;justify-content:flex-end;" +
    "background:rgba(77,49,87,.34);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);" +
    "opacity:0;transition:opacity .32s ease;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}" +
    "#hd-tip.on{opacity:1}" +
    "#hd-tip .card{position:relative;margin:0 14px calc(16px + env(safe-area-inset-bottom));padding:22px 20px 16px;" +
    "border-radius:24px;background:rgba(255,255,255,.97);box-shadow:0 18px 48px rgba(90,40,70,.28);" +
    "transform:translateY(26px) scale(.98);transition:transform .38s cubic-bezier(.2,.8,.25,1);color:#704a4e}" +
    "#hd-tip.mode-ios .card{margin-bottom:calc(104px + env(safe-area-inset-bottom))}" +
    "#hd-tip.on .card{transform:translateY(0) scale(1)}" +
    "#hd-tip h2{margin:0 0 4px;font-size:20px;line-height:1.3;color:#b62c6e;font-weight:600}" +
    "#hd-tip p.sub{margin:0 0 16px;font-size:13px;line-height:1.5;opacity:.66}" +
    "#hd-tip ol{margin:0;padding:0;list-style:none;counter-reset:s}" +
    "#hd-tip li{position:relative;padding:9px 0 9px 34px;font-size:15px;line-height:1.45;border-top:1px solid rgba(112,74,78,.1)}" +
    "#hd-tip li:first-child{border-top:0}" +
    "#hd-tip li:before{counter-increment:s;content:counter(s);position:absolute;left:0;top:9px;width:23px;height:23px;" +
    "border-radius:50%;background:linear-gradient(150deg,#ffb8d5,#f58db9);color:#fff;font-size:13px;font-weight:600;" +
    "display:flex;align-items:center;justify-content:center}" +
    "#hd-tip button{margin-top:14px;width:100%;padding:13px 0;border:0;border-radius:16px;font:inherit;font-size:16px;" +
    "font-weight:500;color:#fff;background:linear-gradient(150deg,#f77fae,#e04a86);box-shadow:0 8px 20px rgba(214,64,122,.3)}" +
    "#hd-tip button:active{transform:scale(.98)}" +
    "#hd-tip .arrow{position:absolute;font-size:28px;line-height:1;color:#fff;opacity:.95;" +
    "text-shadow:0 2px 12px rgba(90,40,70,.55)}" +
    "#hd-tip .arrow.top{top:-50px;right:26px;animation:hd-bob-y 1.5s ease-in-out infinite}" +
    "#hd-tip .arrow.bottom{bottom:-52px;left:50%;margin-left:-14px;animation:hd-bob-y 1.5s ease-in-out infinite}" +
    "@keyframes hd-bob-y{0%,100%{transform:translateY(0)}50%{transform:translateY(8px)}}" +
    "@media (prefers-reduced-motion: reduce){#hd-tip .arrow{animation:none}#hd-tip .card{transition:none}}";

  function build() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    var wrap = document.createElement("div");
    wrap.id = "hd-tip";
    wrap.className = "mode-" + mode;
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", copy.title);

    var arrow = copy.arrow
      ? '<div class="arrow ' + copy.arrow + '" aria-hidden="true">' + (copy.arrow === "top" ? "↑" : "↓") + "</div>"
      : "";

    var items = copy.steps
      .map(function (s) {
        return "<li>" + s + "</li>";
      })
      .join("");

    wrap.innerHTML =
      '<div class="card">' +
      arrow +
      "<h2>" +
      copy.title +
      "</h2>" +
      '<p class="sub">' +
      copy.sub +
      "</p>" +
      "<ol>" +
      items +
      "</ol>" +
      '<button type="button">知道了</button>' +
      "</div>";

    document.body.appendChild(wrap);

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        wrap.classList.add("on");
      });
    });

    function close() {
      wrap.classList.remove("on");
      try {
        localStorage.setItem(STORE_KEY, String(Date.now()));
      } catch (e) {}
      setTimeout(function () {
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }, 340);
    }

    wrap.querySelector("button").addEventListener("click", close);
    wrap.addEventListener("click", function (e) {
      if (e.target === wrap) close();
    });
  }

  // 等首屏动画走完再弹，别和标题入场打架
  if (document.readyState === "complete") {
    setTimeout(build, 1600);
  } else {
    window.addEventListener("load", function () {
      setTimeout(build, 1600);
    });
  }
})();
