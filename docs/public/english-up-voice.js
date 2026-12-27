/*!
 * english-up · 少儿点读发音设置（唯一真相源）
 * ------------------------------------------------------------------
 * 用法：
 *   1) 离线 demo：由 build_mnemonics.py / build_topic_spreads.py 内联进单文件 HTML
 *   2) 网站：作为 /english-up/english-up-voice.js 由 VitePress head 引入
 *   全局对象：window.EnglishUpVoice
 *
 * 设计要点：
 *   - 只列 lang 以 en 开头的语音；按名字推断性别，默认「女声」
 *   - 默认语速 0.70（比原来的 0.80 慢一档），音高 1.00 不变声
 *   - 默认优先离线语音（file:// 打开也能读），可一键切「自然语音（需联网）」
 *   - 设置存 localStorage，同一个浏览器里 demo / 网站各自记住自己的选择
 *   - getVoices() 在 Chrome/Edge 异步填充，监听 voiceschanged 自动重选
 */
(function (w) {
  'use strict';
  if (!w) return;

  var KEY = 'english-up-voice-v1'; // 无多档案模块时的回落键（站点 / 旧版兼容）
  function storageKey() {
    return (w.EnglishUpProfile && w.EnglishUpProfile.key)
      ? w.EnglishUpProfile.key(KEY) : KEY;
  }
  var DEFAULTS = {
    gender: 'female',   // female | male | all
    voiceURI: '',       // 空 = 按偏好自动选
    rate: 0.70,
    pitch: 1.00,
    preferLocal: true   // true=离线优先, false=自然语音优先
  };

  // 常见系统语音的性别线索（名称小写子串）。未知的一律标「未标注」，不猜测。
  var FEMALE = ('zira|aria|jenny|ana|samantha|karen|victoria|serena|moira|tessa|fiona|susan|'
    + 'allison|ava|zoe|salli|joanna|kimberly|kendra|ivy|emma|hazel|libby|sonya|michelle|'
    + 'catherine|nora|clara|grace|lily|sophia|eva|female|google us english|女声').split('|');
  var MALE = ('david|mark|guy|alex|daniel|george|ryan|oliver|thomas|james|william|benjamin|'
    + 'richard|christopher|eric|paul|michael|google uk english male|male|男声').split('|');

  var state = read();
  var panels = [];
  var readyCbs = [];
  var lastText = '';
  var ready = false;

  function read() {
    try {
      return Object.assign({}, DEFAULTS, JSON.parse(w.localStorage.getItem(storageKey()) || '{}'));
    } catch (e) { return Object.assign({}, DEFAULTS); }
  }
  function save() { try { w.localStorage.setItem(storageKey(), JSON.stringify(state)); } catch (e) {} }
  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function hasTTS() { return !!(w.speechSynthesis && w.SpeechSynthesisUtterance); }

  function genderOf(name) {
    var n = (name || '').toLowerCase();
    if (/female|woman|girl|女声/.test(n)) return 'female';
    if (/\bmale\b|\bman\b|\bboy\b|男声/.test(n)) return 'male';
    for (var i = 0; i < FEMALE.length; i++) if (n.indexOf(FEMALE[i]) >= 0) return 'female';
    for (var j = 0; j < MALE.length; j++) if (n.indexOf(MALE[j]) >= 0) return 'male';
    return 'unknown';
  }
  function accentOf(lang) {
    var s = (lang || '').toLowerCase();
    if (s.indexOf('en-us') === 0) return '美式';
    if (s.indexOf('en-gb') === 0) return '英式';
    if (s.indexOf('en-au') === 0) return '澳式';
    if (s.indexOf('en-ca') === 0) return '加式';
    return s.indexOf('en') === 0 ? '英语' : '其他';
  }
  function genderLabel(g) { return { female: '女声', male: '男声', unknown: '未标注' }[g] || g; }

  function voices() {
    if (!hasTTS()) return [];
    var all = [];
    try { all = w.speechSynthesis.getVoices() || []; } catch (e) { return []; }
    return all.filter(function (v) { return /^en([-_]|$)/i.test(v.lang || ''); })
      .map(function (v) {
        var name = v.name || '';
        return {
          voice: v,
          voiceURI: v.voiceURI || name,
          name: name,
          lang: v.lang || 'en-US',
          gender: genderOf(name),
          accent: accentOf(v.lang),
          natural: /natural|neural|online|premium|enhanced/i.test(name),
          local: !!v.localService
        };
      });
  }

  function score(x) {
    var s = 0;
    if (x.local && state.preferLocal) s += 5;
    if (x.natural && !state.preferLocal) s += 5;
    if (x.local) s += 2;
    if (x.natural) s += 1;
    if (/^en[-_]us/i.test(x.lang)) s += 3;
    else if (/^en[-_]gb/i.test(x.lang)) s += 2;
    if (state.gender !== 'all' && x.gender === state.gender) s += 4;
    return s;
  }

  function pick() {
    var list = voices();
    if (!list.length) return null;
    var saved = state.voiceURI && list.filter(function (x) { return x.voiceURI === state.voiceURI; })[0];
    if (saved) return saved;
    var pool = state.gender === 'all' ? list : list.filter(function (x) { return x.gender === state.gender; });
    // 选了女声但系统没有：退回全部英语语音，绝不悄悄换成男声；UI 会给出安装提示
    if (!pool.length) pool = list;
    return pool.slice().sort(function (a, b) { return score(b) - score(a); })[0];
  }

  function speak(text, opts) {
    if (!text || !hasTTS()) return false;
    opts = opts || {};
    lastText = String(text);
    var u = new w.SpeechSynthesisUtterance(lastText);
    var v = pick();
    if (v) { u.voice = v.voice; u.lang = v.lang; } else { u.lang = 'en-US'; }
    u.rate = clamp(opts.rate != null ? opts.rate : state.rate, 0.4, 1.2);
    u.pitch = clamp(opts.pitch != null ? opts.pitch : state.pitch, 0.5, 1.5);
    u.volume = 1;
    try { w.speechSynthesis.cancel(); } catch (e) {}
    try { w.speechSynthesis.speak(u); } catch (e) { return false; }
    return true;
  }
  function speakSlower() { if (lastText) return speak(lastText, { rate: Math.max(0.45, state.rate - 0.12) }); return false; }

  function set(patch) {
    Object.assign(state, patch || {});
    state.rate = clamp(Number(state.rate) || DEFAULTS.rate, 0.5, 1.1);
    state.pitch = clamp(Number(state.pitch) || DEFAULTS.pitch, 0.8, 1.3);
    save(); refresh();
  }
  function reset() { state = Object.assign({}, DEFAULTS); save(); refresh(); }
  function get() { return Object.assign({}, state); }
  function onReady(cb) { if (ready) { try { cb(); } catch (e) {} } else readyCbs.push(cb); }
  function refresh() { panels.forEach(function (f) { try { f(); } catch (e) {} }); }

  /* ── 面板 UI ─────────────────────────────────────────────── */
  var CSS = [
    '.vs-panel{--vs-bg:#fff;--vs-ink:#1f2937;--vs-mut:#64748b;--vs-line:#e2e8f0;--vs-soft:#f8fafc;--vs-acc:#3451b2;',
    'background:var(--vs-bg);color:var(--vs-ink);border:1px solid var(--vs-line);border-radius:14px;',
    'padding:16px 18px;margin:0 0 20px;font:14px/1.6 system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif}',
    '.dark .vs-panel{--vs-bg:#1e2430;--vs-ink:#e5e9f0;--vs-mut:#94a3b8;--vs-line:#394152;--vs-soft:#252c3a;--vs-acc:#8fa8ff}',
    '.vs-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}',
    '.vs-title{font-weight:700;font-size:15px}.vs-state{font-size:12px;color:var(--vs-mut)}',
    '.vs-row{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:8px 0}',
    '.vs-f{display:flex;align-items:center;gap:8px;font-size:13px;flex:1;min-width:230px}',
    '.vs-f>span{white-space:nowrap;color:var(--vs-mut)}',
    '.vs-panel select,.vs-panel input[type=range]{font:inherit;color:var(--vs-ink);background:var(--vs-soft);',
    'border:1px solid var(--vs-line);border-radius:8px;padding:5px 8px;flex:1;min-width:0}',
    '.vs-panel input[type=range]{padding:0;accent-color:var(--vs-acc);height:22px}',
    '.vs-val{font-size:12px;font-weight:700;color:var(--vs-acc);min-width:46px;text-align:right}',
    '.vs-btns{gap:8px}.vs-panel button{border:1px solid var(--vs-line);background:var(--vs-soft);color:var(--vs-ink);',
    'border-radius:8px;padding:6px 12px;font-size:13px;cursor:pointer;font-family:inherit;white-space:nowrap}',
    '.vs-panel button:hover{border-color:var(--vs-acc)}.vs-panel button.vs-pri{background:var(--vs-acc);color:#fff;border-color:var(--vs-acc)}',
    '.vs-chk{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--vs-mut);cursor:pointer;white-space:nowrap}',
    '.vs-tip{font-size:12px;color:var(--vs-mut);line-height:1.7;margin:8px 0 0}',
    '.vs-warn{font-size:12px;color:#b45309;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:8px 12px;margin:8px 0 0}'
  ].join('');

  function ensureCSS() {
    if (document.getElementById('english-up-voice-style')) return;
    var s = document.createElement('style');
    s.id = 'english-up-voice-style'; s.textContent = CSS;
    (document.head || document.body).appendChild(s);
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function mount(target, opts) {
    if (!w.document) return null;
    opts = opts || {};
    ensureCSS();
    var host = typeof target === 'string' ? document.querySelector(target) : (target || null);
    if (!host) {
      // 没给容器时，插在最外层内容区之前；单文件 demo 与 VitePress 页面都适用
      host = document.querySelector('.wrap, .vp-doc, main, body');
    }
    var box = el('div', 'vs-panel');
    var head = el('div', 'vs-head');
    var title = el('span', 'vs-title', opts.title || '🔊 发音设置');
    var status = el('span', 'vs-state', '');
    head.appendChild(title); head.appendChild(status); box.appendChild(head);

    var row1 = el('div', 'vs-row');
    var fG = el('label', 'vs-f'); fG.appendChild(el('span', '', '声音偏好'));
    var selG = el('select');
    [['female', '女声（默认）'], ['male', '男声'], ['all', '全部语音']].forEach(function (p) {
      var o = el('option', '', p[1]); o.value = p[0]; selG.appendChild(o);
    });
    fG.appendChild(selG); row1.appendChild(fG);
    var fV = el('label', 'vs-f'); fV.appendChild(el('span', '', '发音人'));
    var selV = el('select'); fV.appendChild(selV); row1.appendChild(fV);
    box.appendChild(row1);

    var row2 = el('div', 'vs-row');
    var fR = el('label', 'vs-f'); fR.appendChild(el('span', '', '语速'));
    var rngR = el('input'); rngR.type = 'range'; rngR.min = '0.5'; rngR.max = '1.1'; rngR.step = '0.05';
    var valR = el('b', 'vs-val', '');
    fR.appendChild(rngR); fR.appendChild(valR); row2.appendChild(fR);
    var fP = el('label', 'vs-f'); fP.appendChild(el('span', '', '音调'));
    var rngP = el('input'); rngP.type = 'range'; rngP.min = '0.8'; rngP.max = '1.3'; rngP.step = '0.05';
    var valP = el('b', 'vs-val', '');
    fP.appendChild(rngP); fP.appendChild(valP); row2.appendChild(fP);
    box.appendChild(row2);

    var row3 = el('div', 'vs-row vs-btns');
    var bTest = el('button', 'vs-pri', '🔊 试听一句');
    var bSlow = el('button', '', '🐢 更慢重听');
    var b06 = el('button', '', '慢速 0.60×');
    var bReset = el('button', '', '↺ 恢复默认');
    var chk = el('label', 'vs-chk');
    var cb = el('input'); cb.type = 'checkbox';
    chk.appendChild(cb); chk.appendChild(document.createTextNode('优先离线语音'));
    [bTest, bSlow, b06, bReset, chk].forEach(function (x) { row3.appendChild(x); });
    box.appendChild(row3);

    var tip = el('p', 'vs-tip',
      '发音人来自浏览器/系统自带的语音库，不上传任何音频；选择会被记住。'
      + '想要更自然的女声，可在 Windows「设置 → 时间和语言 → 语音」添加 English (United States) 语音，'
      + '或改用 Edge 浏览器获得 Aria / Jenny 等自然语音（取消勾选「优先离线语音」即可优先选用）。');
    box.appendChild(tip);
    var warn = el('p', 'vs-warn');
    warn.style.display = 'none'; box.appendChild(warn);

    // 放在宿主内容最前面
    host.insertBefore(box, host.firstChild);

    function fillVoices() {
      var list = voices();
      var cur = pick();
      selV.innerHTML = '';
      if (!list.length) {
        var o = el('option', '', '浏览器未提供英语语音'); o.value = ''; selV.appendChild(o);
      }
      list.forEach(function (x) {
        var o = el('option', '', x.name + ' · ' + genderLabel(x.gender) + ' · ' + x.accent
          + (x.natural ? ' · 自然语音' : '') + (x.local ? ' · 离线' : ' · 在线'));
        o.value = x.voiceURI; selV.appendChild(o);
      });
      if (cur) selV.value = cur.voiceURI;

      var femaleCount = list.filter(function (x) { return x.gender === 'female'; }).length;
      if (state.gender === 'female' && femaleCount === 0) {
        warn.style.display = '';
        warn.textContent = '⚠️ 当前浏览器没有识别到英语女声，已退回系统默认英语语音。'
          + '添加英语语音包或换用 Edge 后，回到本页刷新即可出现女声选项。';
      } else { warn.style.display = 'none'; warn.textContent = ''; }

      status.textContent = '当前：' + (cur ? cur.name + '（' + genderLabel(cur.gender) + ' · ' + cur.accent + '）' : '系统默认')
        + ' · ' + Number(state.rate).toFixed(2) + '×';
      selG.value = state.gender;
      rngR.value = String(state.rate); rngP.value = String(state.pitch);
      valR.textContent = Number(state.rate).toFixed(2) + '×';
      valP.textContent = Number(state.pitch).toFixed(2);
      cb.checked = !!state.preferLocal;
    }
    panels.push(fillVoices);
    fillVoices();

    selG.addEventListener('change', function () { set({ gender: selG.value, voiceURI: '' }); });
    selV.addEventListener('change', function () { set({ voiceURI: selV.value }); });
    rngR.addEventListener('input', function () { set({ rate: parseFloat(rngR.value) }); });
    rngP.addEventListener('input', function () { set({ pitch: parseFloat(rngP.value) }); });
    cb.addEventListener('change', function () { set({ preferLocal: cb.checked, voiceURI: '' }); });
    bTest.addEventListener('click', function () { speak(opts.sample || 'Hello! I see a rabbit.'); });
    bSlow.addEventListener('click', function () { if (!speakSlower()) speak(opts.sample || 'Hello! I see a rabbit.'); });
    b06.addEventListener('click', function () { set({ rate: 0.60 }); speak(opts.sample || 'Hello! I see a rabbit.'); });
    bReset.addEventListener('click', reset);
    return box;
  }

  function initVoices() {
    var list = voices();
    if (list.length && !ready) {
      ready = true;
      readyCbs.splice(0).forEach(function (cb) { try { cb(); } catch (e) {} });
    }
    refresh();
  }
  if (hasTTS()) {
    w.speechSynthesis.addEventListener
      ? w.speechSynthesis.addEventListener('voiceschanged', initVoices)
      : (w.speechSynthesis.onvoiceschanged = initVoices);
    // Chrome 有时不触发 voiceschanged，用一次短轮询兜底（最多 ~2 秒）
    var tries = 0;
    var timer = w.setInterval(function () {
      tries++;
      if (voices().length || tries > 20) { w.clearInterval(timer); initVoices(); }
    }, 100);
  }

  w.EnglishUpVoice = {
    get: get, set: set, reset: reset, voices: voices, pick: pick,
    speak: speak, speakSlower: speakSlower, mount: mount, onReady: onReady, DEFAULTS: DEFAULTS
  };
})(typeof window !== 'undefined' ? window : null);
