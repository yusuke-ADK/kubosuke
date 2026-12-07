/* くぼすけアプリ 割り勘ルーレットの演出（見た目・音・ブルッ）
   結果の決め方は tatekae/index.html の spinRoulette() のまま（7つから同じ確率で1つ）。
   このファイルは「決まった結果に向かって、円盤をそれらしく回して見せる」だけ。
   色はテーマの色（--ac・--st など）を使うので、どの着せかえでも自然に見える。
   「視差効果を減らす」設定の端末では、短く・紙吹雪なしにする。 */
(function () {
  if (window.KBRoulette) return;
  // ルーレットは自分で押して始める遊びなので、スマホの「動きを減らす」設定に関係なく、いつも同じ演出にする
  //（iPhone で「視差効果を減らす」がオンだと、演出がほとんど出なかったため）
  var reduce = false;
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- 見た目（CSS） ---------- */
  var css = document.createElement('style');
  css.id = 'kbRoulette';
  css.textContent = [
    // 円盤
    '.rl-stage{position:relative;width:min(280px,74vw,40vh);margin:4px auto 12px;aspect-ratio:1}',
    '.rl-stage svg{width:100%;height:100%;display:block;overflow:visible}',
    '.rl-wheel{transform-origin:0 0;will-change:transform}',
    '.rl-seg text{fill:#fff;stroke:rgba(0,0,0,.38);stroke-width:2.4px;paint-order:stroke;font-weight:900;text-anchor:middle;dominant-baseline:central;font-family:inherit}',
    '.rl-seg .rl-em{stroke:none;font-size:15px}',
    '.rl-seg .rl-big{font-size:16px}',
    '.rl-seg .rl-sm{font-size:8.5px;stroke-width:2px}',
    '.rl-seg .rl-bg{stroke:rgba(255,255,255,.55);stroke-width:1.2px}',
    // iPhone(Safari)は SVG の部品に CSS の filter が効かないので、上に重ねた板の色と濃さで光らせる
    '.rl-ov{fill:#000;opacity:0;pointer-events:none;transition:opacity .3s ease}',
    '.rl-stage.won .rl-seg:not(.win) .rl-ov{opacity:.38}',
    '.rl-seg.win .rl-ov{fill:#fff;stroke:#fff;stroke-width:4px;animation:rlWinOv .5s ease-in-out infinite alternate}',
    '@keyframes rlWinOv{from{opacity:.05}to{opacity:.42}}',
    // ふちの電球
    '.rl-bulb{fill:#ffe27a;stroke:rgba(0,0,0,.25);stroke-width:.6px;transition:opacity .08s}',
    '.rl-stage .rl-bulb{animation:rlBlink 1.2s steps(1) infinite}',
    '.rl-stage .rl-bulb.odd{animation-delay:.6s}',
    '@keyframes rlBlink{0%{opacity:1}50%{opacity:.28}}',
    '.rl-stage.spin .rl-bulb{animation-duration:.24s}.rl-stage.spin .rl-bulb.odd{animation-delay:.12s}',
    '.rl-stage.won .rl-bulb{animation:rlAll .32s steps(1) infinite}',
    '@keyframes rlAll{0%{opacity:1;fill:#fff7c2}50%{opacity:.35}}',
    // 針（カチカチ当たると、はねる）
    '.rl-ptr{transform-origin:0 -114px;transform-box:view-box}',
    '.rl-ptr.flick{animation:rlFlick .14s ease-out}',
    '@keyframes rlFlick{0%{transform:rotate(0)}35%{transform:rotate(-16deg)}100%{transform:rotate(0)}}',
    // 回す前の「ため」と、止まった瞬間の「どん」
    '.rl-stage.wind{animation:rlWind .3s ease-out}',
    '@keyframes rlWind{50%{scale:.96}}',
    '.rl-stage.won{animation:rlThud .5s cubic-bezier(.34,1.7,.5,1)}',
    '@keyframes rlThud{0%{scale:1}25%{scale:1.06}100%{scale:1}}',
    // 真ん中の丸
    '.rl-hub{fill:var(--sf);stroke:var(--ac2);stroke-width:3px}',
    '.rl-hubt{fill:var(--ink);font-weight:900;font-size:11px;text-anchor:middle;dominant-baseline:central;font-family:inherit}',
    '.rl-hubs{fill:var(--sub);font-weight:700;font-size:6.5px;text-anchor:middle;dominant-baseline:central;font-family:inherit}',
    '.rl-legend{font-size:.74em;color:var(--sub);text-align:center;margin:-4px 0 10px}',
    // 結果の表示
    '#rouletteDisplay.rl-live{background:color-mix(in srgb,var(--soft) 70%,var(--sf))!important;border-color:var(--line)!important;color:var(--ink)!important}',
    '#rouletteDisplay.rl-tense{animation:rlBeat .5s ease-in-out infinite}',
    '@keyframes rlBeat{0%,100%{scale:1}30%{scale:1.04}}',
    '#rouletteDisplay.rl-done{flex-direction:column;gap:4px;font-size:1.05em;line-height:1.35;animation:rlPop .6s cubic-bezier(.34,1.7,.5,1)}',
    '@keyframes rlPop{0%{scale:.6;opacity:0}100%{scale:1;opacity:1}}',
    '.rl-badge{display:inline-block;font-size:.62em;letter-spacing:.08em;padding:2px 10px;border-radius:999px;color:#fff;background:var(--ac);text-shadow:none}',
    '.rl-badge.jp{background:linear-gradient(90deg,#e0a800,#ff6b3d,#e0a800);background-size:200% 100%;animation:rlShine 1s linear infinite}',
    '@keyframes rlShine{to{background-position:-200% 0}}',
    // 光る画面と紙吹雪
    '.rl-flash{position:fixed;inset:0;pointer-events:none;z-index:2147482000;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.95),rgba(255,236,170,.55) 45%,transparent 75%);opacity:0;animation:rlFlash .7s ease-out}',
    '@keyframes rlFlash{15%{opacity:1}100%{opacity:0}}',
    '.rl-fx{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482001}',
    // 回している間は、まわりを少し暗く
    '#rouletteModal.rl-dim{background:rgba(10,10,20,.62)}',
    '@keyframes rlGlint{0%,78%{left:-60%}92%,100%{left:130%}}',
    // 激アツ予告：赤く光って「激アツ!?」の文字がドン！と出る。電球も赤くなる
    '.rl-stage.hot .rl-bulb{fill:#ff3b3b;animation-duration:.12s!important}',
    '.rl-stage.hot.spin .rl-bulb.odd{animation-delay:.06s!important}',
    '.rl-stage.hot{border-radius:50%;animation:rlFire .35s ease-in-out infinite alternate}',
    '@keyframes rlFire{from{box-shadow:0 0 10px 2px rgba(255,60,0,.6)}to{box-shadow:0 0 34px 10px rgba(255,200,0,.9),0 0 14px 4px rgba(255,0,0,.7)}}',
    '#rouletteModal .modal-content.rl-hotbox{animation:rlBox .3s ease-in-out infinite alternate}',
    '#rouletteModal .modal-content.rl-hotbox.rl-shake{animation:rlShake .45s linear 2,rlBox .3s ease-in-out infinite alternate}',
    '@keyframes rlBox{from{box-shadow:0 0 0 3px #ff2a2a,0 0 30px rgba(255,40,40,.6)}to{box-shadow:0 0 0 5px #ffd23f,0 0 60px rgba(255,180,0,.9)}}',
    '.rl-hotfx{position:fixed;inset:0;pointer-events:none;z-index:2147482002;display:flex;align-items:center;justify-content:center;overflow:hidden}',
    '.rl-hotfx .st{position:absolute;inset:0;animation:rlStrobe 1.2s steps(1) forwards}',
    '@keyframes rlStrobe{0%{background:rgba(255,255,255,.9)}8%{background:rgba(255,0,0,.55)}16%{background:rgba(255,255,255,.7)}24%{background:rgba(255,0,0,.5)}32%{background:rgba(255,220,0,.45)}40%{background:rgba(255,0,0,.4)}55%{background:rgba(255,0,0,.25)}75%{background:rgba(255,0,0,.12)}100%{background:transparent}}',
    '.rl-hotfx .sun{position:absolute;width:220vmax;height:220vmax;left:50%;top:50%;margin:-110vmax 0 0 -110vmax;background:repeating-conic-gradient(rgba(255,215,0,.55) 0 7deg,rgba(255,40,40,.35) 7deg 14deg);-webkit-mask:radial-gradient(circle,#000 0,#000 18%,transparent 55%);mask:radial-gradient(circle,#000 0,#000 18%,transparent 55%);animation:rlSun 2.4s linear forwards}',
    '@keyframes rlSun{0%{rotate:0deg;opacity:0;scale:.4}12%{opacity:1;scale:1}80%{opacity:1}100%{rotate:160deg;opacity:0;scale:1.2}}',
    '.rl-hotfx .tx{position:relative;display:flex;align-items:baseline;gap:.02em;rotate:-8deg;animation:rlOut 2.4s ease-in forwards}',
    '@keyframes rlOut{0%,82%{scale:1;opacity:1}100%{scale:1.5;opacity:0}}',
    '.rl-hotfx .tx b{font-size:min(20vw,100px);font-weight:900;font-style:italic;line-height:1;background:linear-gradient(180deg,#fffbe0 0%,#ffe14d 35%,#ff9a00 60%,#e01010 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:2.5px #7a0000;filter:drop-shadow(0 4px 0 #5a0000) drop-shadow(0 0 16px rgba(255,60,0,.9));opacity:0;animation:rlSlam2 .42s cubic-bezier(.2,1.8,.4,1) forwards;white-space:nowrap}',
    '.rl-hotfx .tx b:nth-child(2){animation-delay:.32s}.rl-hotfx .tx b:nth-child(3){animation-delay:.64s;font-size:min(15vw,76px)}',
    '@keyframes rlSlam2{0%{scale:3.2;opacity:0}60%{scale:.92;opacity:1}100%{scale:1;opacity:1}}',
    '.rl-hotfx .sub{position:absolute;top:calc(50% + min(16vw,80px));font-weight:900;font-size:min(5vw,22px);color:#fff;letter-spacing:.2em;text-shadow:0 0 8px #ff0000,0 2px 0 #7a0000;opacity:0;animation:rlSub 1.6s .9s ease-out forwards}',
    '@keyframes rlSub{0%{opacity:0;translate:0 10px}20%{opacity:1;translate:0 0}80%{opacity:1}100%{opacity:0}}',
        '.rl-shake{animation:rlShake .45s linear 2}',
    '@keyframes rlShake{0%,100%{translate:0 0}20%{translate:-7px 3px}40%{translate:6px -4px}60%{translate:-5px -2px}80%{translate:4px 3px}}',
    '.rl-x{}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  /* ---------- 音（Web Audio。外部の音ファイルは使わない） ---------- */
  var ac = null, master = null;
  function audio() {
    try {
      // iPhone：マナーモード（横のスイッチ）でも鳴るようにする（iOS 17 以降）
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {}
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
      }
      if (ac.state !== 'running') ac.resume();
    } catch (e) { ac = null }
    return ac;
  }
  function tone(t, f, dur, type, vol, f2) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function noise(t, dur, vol, fType, freq, freq2, q) {
    var n = Math.max(1, Math.floor(ac.sampleRate * dur)), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = ac.createBufferSource(); s.buffer = b;
    var f = ac.createBiquadFilter(); f.type = fType || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(freq, t); if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    var g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  var SE = {
    // 回し始め：「ギュイーン」
    start: function () {
      if (!audio()) return; var t = ac.currentTime;
      noise(t, .55, .35, 'bandpass', 400, 3200, 1.4);
      tone(t, 180, .5, 'sawtooth', .07, 720);
    },
    // 針が当たる「カチッ」（木の板を弾くような音。遅いほど少し低く）
    tick: function (slow) {
      if (!ac) return; var t = ac.currentTime;
      noise(t, .03, .5, 'bandpass', 2600 - slow * 900, 0, 3);
      tone(t, 1300 - slow * 500, .035, 'square', .05);
    },
    // 激アツ予告の「ウーウー！」と「ギュイン！」
    hot: function () {
      if (!ac) return; var t = ac.currentTime;
      // ドン・ドン・ドン！（文字が出るたび）
      [0, .32, .64].forEach(function (d, i) { tone(t + d, 90 - i * 10, .35, 'sine', .7, 40); noise(t + d, .2, .35, 'lowpass', 1200, 200, .7); tone(t + d, 660 * (1 + i * .25), .18, 'square', .06) });
      // ウーウー（サイレン）
      for (var k = 0; k < 5; k++) { tone(t + .9 + k * .26, 880, .24, 'sawtooth', .06, 1400) }
      // ギュイーン！
      tone(t + .9, 200, 1.2, 'square', .06, 2400); noise(t + .9, 1.1, .2, 'bandpass', 600, 7000, 1.2);
    },
    // 止まる直前の「ドキドキ」（心臓の音）
    beat: function () {
      if (!ac) return; var t = ac.currentTime;
      tone(t, 70, .16, 'sine', .5, 45); tone(t + .17, 62, .2, 'sine', .38, 40);
    },
    // 結果の音。ぜんぶ同じ確率だけど、結果によって盛り上がり方を変える
    win: function (tier) {
      if (!ac) return; var t = ac.currentTime + .02;
      function chord(at, fs, dur, vol, type) { fs.forEach(function (f) { tone(at, f, dur, type || 'sawtooth', vol) }) }
      function coins(at, n) { for (var i = 0; i < n; i++) { var s = at + i * .07 + Math.random() * .03; tone(s, 1975 + Math.random() * 600, .18, 'square', .045); tone(s + .045, 2637 + Math.random() * 400, .22, 'triangle', .05) } }
      // ドン！
      tone(t, 110, .35, 'sine', .6, 50); noise(t, .25, .25, 'lowpass', 900, 200, .7);
      if (tier === 3) {        // 全奢り：大当たり。ファンファーレ＋小銭がジャラジャラ
        var C = [523.25, 659.25, 783.99, 1046.5];
        [0, .12, .24].forEach(function (d, i) { tone(t + .08 + d, [523.25, 659.25, 783.99][i], .14, 'square', .1) });
        chord(t + .42, C, .9, .06); chord(t + .42, [1046.5, 1318.5, 1568], .9, .04, 'triangle');
        [0, .12, .24].forEach(function (d, i) { tone(t + 1.35 + d, [587.33, 739.99, 880][i], .14, 'square', .1) });
        chord(t + 1.7, [587.33, 739.99, 880, 1174.7, 1480], 1.6, .06); chord(t + 1.7, [1174.7, 1480, 1760], 1.6, .04, 'triangle');
        coins(t + .45, 22);
      } else if (tier === 2) { // 9:1：大波乱
        [0, .1, .2].forEach(function (d, i) { tone(t + .08 + d, [523.25, 659.25, 783.99][i], .13, 'square', .09) });
        chord(t + .38, [523.25, 659.25, 783.99, 1046.5], 1.1, .06); chord(t + .38, [1046.5, 1318.5], 1.1, .04, 'triangle');
        coins(t + .4, 8);
      } else if (tier === 1) { // 7:3：まずまず
        [0, .11, .22].forEach(function (d, i) { tone(t + .08 + d, [659.25, 783.99, 1046.5][i], .2, 'triangle', .14) });
        chord(t + .36, [783.99, 987.77, 1174.7], .7, .07, 'triangle');
      } else {                 // 折半：平和な「ピンポーン♪」
        tone(t + .05, 880, .7, 'sine', .22); tone(t + .38, 698.46, 1, 'sine', .22);
        tone(t + .05, 1760, .5, 'sine', .05); tone(t + .38, 1396.9, .7, 'sine', .05);
      }
    }
  };

  /* ---------- ブルッ ---------- */
  function vib(p) {
    if (navigator.vibrate) { try { navigator.vibrate(p) } catch (e) {} return }
    // iPhone は振動の長さを決められないので、パターンの「ブルッ」の回数だけ軽く鳴らす（feel.js のしくみ）
    if (!window.kbBuzz) return;
    var a = [].concat(p), at = 0;
    for (var i = 0; i < a.length; i += 2) { (function (d) { setTimeout(function () { window.kbBuzz() }, d) })(at); at += (a[i] || 0) + (a[i + 1] || 0) }
  }

  /* ---------- 円盤を作る ---------- */
  // 各マスの色・ラベル（rouletteOptions の並び順に対応。色はテーマから）
  function look(o) {
    var y = o.splitType === 'EQUAL' ? 5 : o.ratioY, side = y > 5 ? 'ac' : y < 5 ? 'st' : '';
    var lvl = { 10: 3, 9: 2, 7: 1, 5: 0, 3: 1, 1: 2, 0: 3 }[y];
    var fill = !side ? 'color-mix(in srgb,var(--sub) 70%,var(--ink))'
      : lvl === 3 ? 'var(--' + side + ')'
      : 'color-mix(in srgb,var(--' + side + ') ' + (lvl === 2 ? '84%,#000' : '72%,#fff') + ')';
    var em = (o.text.match(/^\S+/) || [''])[0];
    return { tier: lvl, fill: fill, em: em, big: y + ':' + (10 - y), sm: lvl === 3 ? '全奢り' : lvl === 0 ? '折半' : '' };
  }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function polar(r, deg) { var a = (deg - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)] }

  var st = null; // いまの円盤の状態
  function build(container, options) {
    var N = options.length, seg = 360 / N, R = 96;
    container.innerHTML = '';
    var stage = document.createElement('div'); stage.className = 'rl-stage'; container.appendChild(stage);
    var svg = el('svg', { viewBox: '-120 -124 240 244', 'aria-hidden': 'true' }, stage);
    // 影と外わく
    el('circle', { r: 112, cy: 3, fill: 'rgba(0,0,0,.18)' }, svg);
    el('circle', { r: 110, fill: 'var(--ac2)' }, svg);
    el('circle', { r: 110, fill: 'none', stroke: 'rgba(255,255,255,.25)', 'stroke-width': 1.5 }, svg);
    var wheel = el('g', { class: 'rl-wheel' }, svg);
    var segs = [];
    options.forEach(function (o, i) {
      var L = look(o), g = el('g', { class: 'rl-seg' }, wheel);
      var a0 = i * seg - seg / 2, a1 = a0 + seg, p0 = polar(R, a0), p1 = polar(R, a1);
      var dPath = 'M0 0L' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) + 'A' + R + ' ' + R + ' 0 0 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + 'Z';
      el('path', { class: 'rl-bg', d: dPath, style: 'fill:' + L.fill }, g);
      var tg = el('g', { transform: 'rotate(' + (i * seg) + ')' }, g);
      el('text', { class: 'rl-em', y: -80 }, tg).textContent = L.em;
      el('text', { class: 'rl-big', y: -60 }, tg).textContent = L.big;
      if (L.sm) el('text', { class: 'rl-sm', y: -45 }, tg).textContent = L.sm;
      el('path', { class: 'rl-ov', d: dPath }, g);
      segs.push(g);
    });
    // つやの光
    el('path', { d: 'M-80 -52A96 96 0 0 1 52 -80A110 110 0 0 0 -80 -52Z', fill: 'rgba(255,255,255,.18)', 'pointer-events': 'none' }, svg);
    // ふちの電球
    for (var b = 0; b < 16; b++) { var p = polar(103, b * 22.5 + 11.25); el('circle', { class: 'rl-bulb' + (b % 2 ? ' odd' : ''), cx: p[0].toFixed(2), cy: p[1].toFixed(2), r: 3.4 }, svg) }
    // 真ん中
    el('circle', { class: 'rl-hub', r: 25 }, svg);
    el('text', { class: 'rl-hubt', y: -3 }, svg).textContent = 'ゆ：う';
    el('text', { class: 'rl-hubs', y: 9 }, svg).textContent = '負担の割合';
    // 針（上）
    var ptr = el('g', { class: 'rl-ptr' }, svg);
    el('path', { d: 'M-11 -122L11 -122L0 -94Z', fill: '#ffcf3a', stroke: 'rgba(0,0,0,.45)', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, ptr);
    el('circle', { cx: 0, cy: -116, r: 3, fill: '#fff6cf' }, ptr);
    var legend = document.createElement('div'); legend.className = 'rl-legend';
    legend.textContent = '数字は「ゆうすけ：うらら」の負担の割合';
    container.appendChild(legend);
    st = { stage: stage, wheel: wheel, segs: segs, ptr: ptr, N: N, seg: seg, angle: st ? st.angle % 360 : 0, raf: 0, opts: options };
    setAngle(st.angle);
    return st;
  }
  function setAngle(a) { st.angle = a; st.wheel.setAttribute('transform', 'rotate(' + a.toFixed(3) + ')') }
  function idxAt(a) { var r = ((-a % 360) + 360) % 360; return Math.round(r / st.seg) % st.N }

  /* ---------- 紙吹雪・金貨 ---------- */
  function themeColors() {
    var cs = getComputedStyle(document.documentElement);
    return ['--ac', '--st', '--ac2', '--soft'].map(function (k) { return cs.getPropertyValue(k).trim() || '#f6b' }).concat(['#ffd23f', '#ffffff']);
  }
  function burst(tier) {
    if (reduce) return;
    var cv = document.createElement('canvas'); cv.className = 'rl-fx';
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; document.body.appendChild(cv);
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var cols = themeColors(), parts = [];
    var nConf = [26, 60, 90, 120][tier], nCoin = [0, 0, 10, 46][tier];
    var cx = W / 2, cy = H * .42;
    function add(coin) {
      var a = Math.random() * Math.PI * 2, v = 5 + Math.random() * 9;
      parts.push({ coin: coin, x: coin ? Math.random() * W : cx, y: coin ? -20 - Math.random() * H * .6 : cy,
        vx: coin ? (Math.random() - .5) * 1.5 : Math.cos(a) * v, vy: coin ? 2 + Math.random() * 3 : Math.sin(a) * v - 4,
        r: coin ? 9 + Math.random() * 5 : 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - .5) * .4,
        c: cols[Math.floor(Math.random() * cols.length)], life: 0 });
    }
    for (var i = 0; i < nConf; i++) add(false);
    for (i = 0; i < nCoin; i++) add(true);
    var t0 = performance.now();
    (function frame(now) {
      var el = now - t0; g.clearRect(0, 0, W, H);
      parts.forEach(function (p) {
        p.vy += p.coin ? .18 : .22; p.vx *= .985; p.vy *= p.coin ? .995 : .985;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        var fade = Math.max(0, Math.min(1, (3200 - el) / 600));
        g.save(); g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.rot);
        if (p.coin) {
          // くるくる回る金貨
          var sx = Math.abs(Math.cos(p.rot * 2.2)) * .9 + .1;
          g.scale(sx, 1); g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fillStyle = '#E9B82A'; g.fill();
          g.lineWidth = 1.6; g.strokeStyle = '#B8860B'; g.stroke();
          g.beginPath(); g.arc(0, 0, p.r * .66, 0, 7); g.strokeStyle = '#FFE27A'; g.lineWidth = 1.2; g.stroke();
          if (sx > .5) { g.fillStyle = '#9a6d00'; g.font = '900 ' + (p.r * 1.1).toFixed(0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('¥', 0, 1) }
        } else {
          g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2.4, p.r * 2, p.r / 1.2);
        }
        g.restore();
      });
      if (el < 3200) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  function hotFx() {
    var f = document.createElement('div'); f.className = 'rl-hotfx';
    f.innerHTML = '<div class="st"></div><div class="sun"></div><div class="tx"><b>激</b><b>アツ</b><b>!?</b></div><div class="sub">CHANCE!!</div>';
    document.body.appendChild(f); setTimeout(function () { f.remove() }, 2500);
    var m = document.querySelector('#rouletteModal .modal-content');
    if (m) { m.classList.remove('rl-shake'); void m.offsetWidth; m.classList.add('rl-shake'); m.classList.add('rl-hotbox') }
    sparks();
    SE.hot(); vib([80, 40, 80, 40, 80, 40, 200]);
  }
  // 激アツの火花：真ん中から金色の火花が飛び散る
  function sparks() {
    var cv = document.createElement('canvas'); cv.className = 'rl-fx';
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; document.body.appendChild(cv);
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var ps = [], t0 = performance.now();
    function shot(delay) { for (var i = 0; i < 40; i++) { var a = Math.random() * 6.283, v = 6 + Math.random() * 12; ps.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: delay, l: 0, c: ['#fff6b0', '#ffd23f', '#ff8a00', '#ff2a2a'][i % 4] }) } }
    shot(0); shot(320); shot(640);
    (function fr(now) {
      var el = now - t0; g.clearRect(0, 0, W, H);
      ps.forEach(function (p) {
        if (el < p.d) return;
        p.vx *= .96; p.vy = p.vy * .96 + .25; p.x += p.vx; p.y += p.vy; p.l++;
        var al = Math.max(0, 1 - p.l / 55); if (!al) return;
        g.globalAlpha = al; g.strokeStyle = p.c; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2); g.stroke();
      });
      if (el < 1900) requestAnimationFrame(fr); else cv.remove();
    })(t0);
  }
  function flash() { if (reduce) return; var f = document.createElement('div'); f.className = 'rl-flash'; document.body.appendChild(f); setTimeout(function () { f.remove() }, 750) }

  /* ---------- 回す ---------- */
  function cancel() {
    if (!st) return;
    cancelAnimationFrame(st.raf); st.raf = 0; clearTimeout(st.to);
    st.stage.classList.remove('spin', 'won', 'wind', 'hot');
    st.segs.forEach(function (s) { s.classList.remove('win') });
    var m = document.getElementById('rouletteModal'); if (m) m.classList.remove('rl-dim');
    var mc = document.querySelector('#rouletteModal .modal-content'); if (mc) mc.classList.remove('rl-hotbox');
  }
  // target：止める結果の番号（すでに決まっている）。onTick(i)：針の下のマスが変わった時。onDone()：止まった時
  function spin(target, onTick, onDone, onTense) {
    cancel();
    var s = st, seg = s.seg;
    audio(); SE.start(); vib(15);
    s.stage.classList.add('wind');
    var m = document.getElementById('rouletteModal'); if (m) m.classList.add('rl-dim');
    // ちょっと逆に引いて「ため」を作ってから回す
    var a0 = s.angle, back = reduce ? 0 : 14, windMs = reduce ? 0 : 280;
    // 止まる場所：結果のマスの中で、少しずらす（ギリギリで止まることもある）
    var jitter = (Math.random() - .5) * seg * (Math.random() < .35 ? .86 : .5);
    var want = -(target * seg + jitter);
    var turns = reduce ? 2 : 6 + Math.floor(Math.random() * 2);
    var end = a0 - (((a0 - want) % 360) + 360) % 360 + 360 * turns; // 時計回りに進む
    if (end <= a0 + 360) end += 360;
    // 激アツ予告：全奢りのときほど出やすい（結果はもう決まっているので、確率は変わらない）
    var tierT = look(s.opts[target]).tier, hot = !reduce && Math.random() < [.05, .08, .2, .6][tierT];
    var D = reduce ? 1500 : (hot ? 7200 : 5600), t0 = performance.now(), last = idxAt(a0), lastSnd = 0, tense = false, beatAt = 0;
    function frame(now) {
      var t = now - t0;
      if (t < windMs) {
        var w = t / windMs; setAngle(a0 - back * Math.sin(w * Math.PI / 2));
      } else {
        if (s.stage.classList.contains('wind')) { s.stage.classList.remove('wind'); s.stage.classList.add('spin'); if (hot) { s.stage.classList.add('hot'); hotFx() } }
        var p = Math.min(1, (t - windMs) / D);
        // 最初は一気に、最後はじわじわ（最後の1割はかなりゆっくり）
        var e = 1 - Math.pow(1 - p, 4.2);
        setAngle(a0 - back + (end - a0 + back) * e);
        var i = idxAt(s.angle);
        if (i !== last) {
          last = i;
          var slow = Math.max(0, (p - .55) / .45);
          if (now - lastSnd > 38) { SE.tick(slow); lastSnd = now }
          s.ptr.classList.remove('flick'); void s.ptr.getBBox(); s.ptr.classList.add('flick');
          if (p > .72) vib(10);
          onTick && onTick(i);
        }
        if (!tense && p > .8) { tense = true; onTense && onTense(true) }
        if (tense && !reduce && now - beatAt > 620 && p < .985) { SE.beat(); beatAt = now }
        if (p >= 1) {
          s.raf = 0;
          s.stage.classList.remove('spin', 'hot');
          var mc = document.querySelector('#rouletteModal .modal-content'); if (mc) mc.classList.remove('rl-hotbox');
          onTense && onTense(false);
          var tier = look(s.opts[target]).tier;
          s.segs[target].classList.add('win');
          void s.stage.offsetWidth; s.stage.classList.add('won');
          if (m) m.classList.remove('rl-dim');
          SE.win(tier); flash(); burst(tier);
          vib([[30], [40, 50, 40], [60, 60, 60, 60, 160], [80, 60, 80, 60, 80, 60, 240]][tier]);
          onDone && onDone(tier);
          return;
        }
      }
      s.raf = requestAnimationFrame(frame);
    }
    s.raf = requestAnimationFrame(frame);
  }
  var BADGE = ['⚖️ へいわ', '🎯 まずまず', '🔥 大波乱！', '💰 JACKPOT!!'];
  window.KBRoulette = { build: build, spin: spin, cancel: cancel, tierOf: function (o) { return look(o).tier }, badge: function (t) { return BADGE[t] }, sound: SE };
})();
