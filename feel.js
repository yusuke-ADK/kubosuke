/* くぼすけアプリ 操作感（押した時の動き・ブルッ）
   index.html と tatekae/index.html の両方で読み込む共通ファイル。
   - ボタンを押すと少し縮み、離すと「ぽよん」と戻る
   - 触った所から、ボタンの文字色でうすい波紋が広がる
   - スマホが軽くブルッとする（Android は振動、iPhone は iOS 18 以降のスイッチの振動を使う）
   どのテーマでも自然に見えるよう、色はボタン自身の文字色（currentColor）を使う。
   「視差効果を減らす」設定の端末では、動きを出さない。 */
(function () {
  if (window.__kbFeel) return; window.__kbFeel = 1;
  // 強さ：1 控えめ / 2 ほどよく / 3 しっかり
  var LEVEL = 2;
  var P = [null,
    { s: .975, rip: .10, buzz: 0 },
    { s: .955, rip: .16, buzz: 8 },
    { s: .93, rip: .22, buzz: 15 }][LEVEL];
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEL = 'button,summary,[role=button],a.go,a.tile,a.btn,a.lk,label.tg,.kb-press';
  // 自分で押した時の動きを持っているもの（二重にしない）
  var OWN = '.mbig,[data-feel=none]';

  var css = document.createElement('style');
  css.id = 'kbFeel';
  css.textContent =
    '.kb-p{transition:scale .32s cubic-bezier(.34,1.7,.5,1)}' +
    '.kb-p.kb-dn{scale:' + P.s + ';transition:scale .08s ease-out}' +
    '.kb-rip{position:fixed;pointer-events:none;overflow:hidden;z-index:2147483000;contain:strict}' +
    '.kb-rip i{position:absolute;border-radius:50%;background:currentColor;opacity:' + P.rip + ';scale:0;transition:scale .45s cubic-bezier(.2,.7,.3,1),opacity .35s ease-out}' +
    '.kb-rip.on i{scale:1}.kb-rip.out i{opacity:0}' +
    '@media (prefers-reduced-motion:reduce){.kb-p,.kb-p.kb-dn{scale:none!important}.kb-rip{display:none}}';
  (document.head || document.documentElement).appendChild(css);

  // iPhone 用のブルッ：スイッチ（checkbox switch）を押すと、iOS 18 以降は軽く振動する
  var sw = null;
  function iosTap() {
    try {
      if (!sw) {
        sw = document.createElement('label');
        sw.setAttribute('aria-hidden', 'true');
        sw.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
        var i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
        sw.appendChild(i); document.body.appendChild(sw);
      }
      sw.click();
    } catch (e) {}
  }
  var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function buzz() {
    if (!P.buzz) return;
    if (navigator.vibrate) { try { navigator.vibrate(P.buzz) } catch (e) {} return }
    // 文字を入力中はやらない（キーボードが閉じないように）
    var a = document.activeElement;
    if (isIOS && !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) iosTap();
  }
  window.kbBuzz = buzz;

  // 押している間の縮み。カードの中の大きいボタンは、カードごと縮める
  function target(el) {
    if (el.matches('.appc .go')) return el.closest('.appc');
    return el;
  }
  var cur = null, x0 = 0, y0 = 0, rip = null;
  function release() {
    if (cur) { cur.classList.remove('kb-dn'); cur = null }
    if (rip) { var r = rip; rip = null; r.classList.remove('kb-dn'); r.classList.add('out'); setTimeout(function () { r.remove() }, 380) }
  }
  function ripple(el, x, y) {
    var b = el.getBoundingClientRect();
    if (b.width < 8 || b.height < 8) return;
    var cs = getComputedStyle(el);
    var d = document.createElement('div');
    d.className = 'kb-rip';
    d.style.cssText = 'left:' + b.left + 'px;top:' + b.top + 'px;width:' + b.width + 'px;height:' + b.height + 'px;border-radius:' + cs.borderRadius + ';color:' + cs.color;
    var R = Math.hypot(Math.max(x - b.left, b.right - x), Math.max(y - b.top, b.bottom - y));
    var i = document.createElement('i');
    i.style.cssText = 'left:' + (x - b.left - R) + 'px;top:' + (y - b.top - R) + 'px;width:' + (2 * R) + 'px;height:' + (2 * R) + 'px';
    d.appendChild(i); document.body.appendChild(d);
    d.offsetWidth; d.classList.add('on');
    return d;
  }
  document.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || reduce) return;
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || el.disabled || el.matches(OWN) || el.closest('[data-feel=none]')) return;
    release();
    var t = target(el);
    // 立替メモは、もともと押すと縮むので、波紋とブルッだけ足す（<html data-feel="rip">）
    if (document.documentElement.dataset.feel !== 'rip' && !t.classList.contains('lift')) { t.classList.add('kb-p'); t.classList.add('kb-dn'); cur = t }
    x0 = e.clientX; y0 = e.clientY;
    // カードは丸みを持つ親（カード）に合わせて波紋を出す
    rip = ripple(el.matches('.appc .go') ? el.closest('.appc') : el, e.clientX, e.clientY);
    // 波紋もボタンと一緒に縮める（はみ出さないように）
    if (rip && cur) rip.classList.add('kb-p', 'kb-dn');
  }, { passive: true, capture: true });
  document.addEventListener('pointermove', function (e) {
    if (cur && Math.hypot(e.clientX - x0, e.clientY - y0) > 12) release();
  }, { passive: true, capture: true });
  ['pointerup', 'pointercancel', 'dragstart', 'scroll'].forEach(function (k) {
    document.addEventListener(k, release, { passive: true, capture: true });
  });
  // アプリから離れた時だけ（入力欄から外れた時の blur は関係ない）
  window.addEventListener('blur', function (e) { if (e.target === window) release() });
  // 長押しで並べ替えが始まったら、縮みをやめる
  document.addEventListener('contextmenu', release, { capture: true });
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest(SEL);
    if (!el || el.disabled || el.matches('label.tg') || el.closest('[data-feel=none]')) return;
    buzz();
  }, { capture: true });
})();
