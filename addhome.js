/* ホーム画面に置くための案内（「?add=1」付きで開いたときだけ出す） */
(function () {
  var bip = null, done = false, box = null;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); bip = e; upd() });
  addEventListener('appinstalled', function () { done = true; upd() });
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  if (!/[?&]add=1/.test(location.search) || standalone) return;
  var ua = navigator.userAgent, ios = /iPhone|iPad/.test(ua), android = /Android/.test(ua);
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstChild }
  function upd() {
    if (!box) return;
    var b = box.querySelector('#ahGo'), m = box.querySelector('#ahMsg');
    if (done) { b.hidden = true; m.innerHTML = '置きました。ホーム画面の新しいアイコンから開いてください。このページは閉じて大丈夫です。'; return }
    if (bip) { b.hidden = false; m.textContent = '' }
  }
  function show() {
    var ic = document.querySelector('link[rel="apple-touch-icon"]'), name = (document.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content || document.title;
    box = el('<div style="position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:20px;font-family:inherit">' +
      '<div style="background:#fffaf3;color:#3b2a20;border-radius:22px;padding:22px 18px;max-width:380px;width:100%;text-align:center;display:grid;gap:12px;justify-items:center">' +
      '<img src="' + (ic ? ic.href : '') + '" style="width:84px;height:84px;border-radius:20px" alt="">' +
      '<b style="font-size:20px">「' + name + '」をホーム画面に置く</b>' +
      (ios ? '<p style="margin:0;font-size:15px;line-height:1.7;text-align:left">1. 画面の下（または上）の<b>共有ボタン</b>（四角から上向きの矢印）を押します<br>2.「<b>ホーム画面に追加</b>」を押します<br>3. 右上の「<b>追加</b>」を押します<br><small style="color:#8a6f5c">新しいアイコンを最初に開いたときだけ、Googleでのログインがいります。</small></p>'
        : '<button id="ahGo" hidden style="border:0;background:#a0613a;color:#fff;border-radius:14px;min-height:52px;padding:0 22px;font-size:17px;font-weight:700;width:100%">ホーム画面に置く</button>' +
          '<p id="ahMsg" style="margin:0;font-size:14px;line-height:1.7;text-align:left">準備しています…</p>') +
      '<button id="ahX" style="border:1px solid #e6d6c3;background:#fff;border-radius:12px;min-height:44px;padding:0 18px;font-weight:700">閉じてこのまま使う</button></div></div>');
    document.body.appendChild(box);
    box.querySelector('#ahX').onclick = function () { box.remove(); box = null; history.replaceState(history.state, '', location.pathname + location.hash) };
    var go = box.querySelector('#ahGo');
    if (go) go.onclick = function () { if (!bip) return; bip.prompt(); bip.userChoice.then(function (c) { if (c.outcome === 'accepted') { done = true; upd() } bip = null }) };
    setTimeout(function () { if (box && !bip && !done && !ios) box.querySelector('#ahMsg').innerHTML = 'ボタンが出ないときは、Chromeの右上の「<b>︙</b>」→「<b>ホーム画面に追加</b>」→「<b>インストール</b>」を押してください。' + (android ? '' : '') }, 3500);
    upd();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', show); else show();
})();
