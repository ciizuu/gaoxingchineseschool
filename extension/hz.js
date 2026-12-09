// Hanzi Reader panel for YouTube, Netflix, iQIYI and Viki: interactive Chinese subtitles,
// pinyin, sound, English, auto-pause, transcript, and character logging for the notebook.
(() => {
  const HAN = /[㐀-鿿]/, PY = self.HZPY || {};
  const SITE = 'https://ciizuu.github.io/gaoxingchineseschool/';
  const H = location.hostname;
  const NAME = H.includes('youtube') ? 'YouTube' : H.includes('netflix') ? 'Netflix' : H.includes('viki') ? 'Viki' : 'iQIYI';
  const PFX = { YouTube: 'yt', Netflix: 'nf', Viki: 'vk', iQIYI: 'iq' }[NAME];
  const IS_YT = NAME === 'YouTube';
  const CAPSEL = {
    YouTube: '.ytp-caption-segment',
    Netflix: '.player-timedtext-text-container',
    Viki: '.vjs-text-track-display div div, .vjs-text-track-cue',
    iQIYI: '[class*="subtitle" i] span, [class*="subtitle" i] p, [class*="caption" i] span'
  }[NAME];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = t => { t = Math.max(0, t | 0); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const prefs = { ap: true, py: true, en: 'shown', on: true, min: false };
  let SEEN = new Set(), KNOWN = new Set(), QS = {}, TONE = false;
  const LOCAL = {};
  chrome.storage.local.get(['prefs', 'seen', 'known', 'qs', 'tone'], r => {
    TONE = !!r.tone;
    Object.assign(prefs, r.prefs || {}); SEEN = new Set(r.seen || []); KNOWN = new Set(r.known || []); QS = r.qs || {};
    if (panel) syncButtons(); start();
  });
  const savePrefs = () => chrome.storage.local.set({ prefs });

  let V = null, panel = null, raf = 0;
  const video = () => [...document.querySelectorAll('video')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
  const send = (type, extra) => window.postMessage(Object.assign({ __hzc: 1, type }, extra || {}), '*');
  const ctl = {
    seek: t => { if (NAME === 'Netflix') send('seek', { t }); else { const v = video(); if (v) v.currentTime = t; } },
    play: () => { if (NAME === 'Netflix') send('play'); else { const v = video(); if (v) v.play().catch(() => {}); } },
    pause: () => { if (NAME === 'Netflix') send('pause'); else { const v = video(); if (v) v.pause(); } }
  };

  window.addEventListener('message', e => {
    if (e.source !== window || !e.data || e.data.__hz !== 1) return;
    const { type, data } = e.data;
    if (type === 'info') onInfo(data || {});
    if (type === 'track') onYtTrack(data || {});
    if (type === 'subs' && data) onParsed(parseAny(data.text), data.url);
  });

  /* ---------- which video is this ---------- */
  function pageId() {
    const p = location.pathname; let m;
    if (IS_YT) return p === '/watch' ? new URLSearchParams(location.search).get('v') : null;
    if (NAME === 'Netflix') return (m = p.match(/\/watch\/(\d+)/)) ? m[1] : null;
    if (NAME === 'Viki') return (m = p.match(/\/videos\/(\w+)/)) ? m[1] : null;
    if ((m = p.match(/\/play\/([\w-]+)/))) return m[1].slice(-40);
    if ((m = p.match(/\/(v_\w+)\.html/))) return m[1];
    return null;
  }
  function pageTitle() {
    if (NAME === 'Netflix') { const t = document.querySelector('[data-uia="video-title"]'); if (t && t.textContent.trim()) return t.textContent.trim(); }
    return document.title.replace(/\s*[-|–_]\s*(YouTube|Netflix|Viki.*|iQIYI.*|iQ\.com.*|爱奇艺.*)$/i, '').trim() || NAME + ' video';
  }

  function start() {
    const id = prefs.on ? pageId() : null;
    Q = null;
    if (!id) { removePanel(); V = null; return; }
    if (V && V.vid === id && panel && document.contains(panel)) return;
    V = { vid: id, title: '', author: '', cues: [], en: [], mode: 'wait', idx: -1, lp: -1, logged: new Set(), tries: 0, wantTl: false, triedEn: false, tt: new Set() };
    mountPanel();
    status('Looking for Chinese subtitles…');
    if (IS_YT) setTimeout(() => send('info'), 600);
    const vid = id;
    setTimeout(() => {
      if (V && V.vid === vid && !V.cues.length) {
        V.mode = 'live';
        status(`Choose Chinese subtitles in the ${NAME} player. Lines will appear here as they play.`);
      }
    }, IS_YT ? 7000 : 4000);
  }

  /* ---------- reading subtitle files ---------- */
  function lines(s) { return s.split('\n').map(l => l.replace(/<[^>]*>/g, '').replace(/\{[^}]*\}/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim()).filter(Boolean); }
  const ts = v => { const p = v.trim().replace(',', '.').split(':').map(Number); return p.reduce((a, b) => a * 60 + b, 0); };
  function parseVtt(x) {
    const out = [];
    for (const b of x.replace(/\r/g, '').split(/\n\s*\n/)) {
      const L = b.split('\n'), i = L.findIndex(l => l.includes('-->'));
      if (i < 0) continue;
      const [a, z] = L[i].split('-->');
      const t = lines(L.slice(i + 1).join('\n')).join('\n');
      if (t) out.push({ s: ts(a), e: ts(z.trim().split(/\s+/)[0]), t });
    }
    return out;
  }
  function parseTtml(x) {
    const doc = new DOMParser().parseFromString(x, 'text/xml'), tt = doc.documentElement;
    const tr = +(tt.getAttribute('ttp:tickRate') || tt.getAttributeNS('http://www.w3.org/ns/ttml#parameter', 'tickRate')) || 10000000;
    const fr = +(tt.getAttribute('ttp:frameRate') || tt.getAttributeNS('http://www.w3.org/ns/ttml#parameter', 'frameRate')) || 30;
    const T = v => {
      if (!v) return NaN; v = v.trim();
      if (/t$/.test(v)) return parseFloat(v) / tr;
      if (/ms$/.test(v)) return parseFloat(v) / 1000;
      if (/s$/.test(v)) return parseFloat(v);
      const p = v.split(':').map(Number);
      return p.length === 4 ? p[0] * 3600 + p[1] * 60 + p[2] + p[3] / fr : p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : NaN;
    };
    const out = [];
    for (const p of doc.getElementsByTagNameNS('*', 'p')) {
      const s = T(p.getAttribute('begin')), e = T(p.getAttribute('end'));
      if (!isFinite(s)) continue;
      const parts = []; let cur = '';
      const walk = n => { for (const k of n.childNodes) { if (k.nodeType === 3) cur += k.nodeValue; else if (/(^|:)br$/i.test(k.nodeName)) { parts.push(cur); cur = ''; } else walk(k); } };
      walk(p); parts.push(cur);
      const t = parts.map(l => l.trim()).filter(Boolean).join('\n');
      if (t) out.push({ s, e: isFinite(e) ? e : s + 3, t });
    }
    return out;
  }
  function parseAny(x) {
    try {
      if (!x) return [];
      const r = /<tt[\s>:]/.test(x.slice(0, 3000)) ? parseTtml(x) : x.includes('-->') ? parseVtt(x) : [];
      return r.sort((a, b) => a.s - b.s);
    } catch (e) { return []; }
  }
  const zhPart = t => t.split('\n').filter(l => HAN.test(l)).join(' ');
  const enPart = t => t.split('\n').filter(l => !HAN.test(l)).join(' ');
  function enVariant(url) {
    const u = url.replace(/([\/_=.-])zh(?:[-_](?:hans|hant|cn|tw|hk|sg))?(?=[\/_.&?-]|$)/i, '$1en');
    return u !== url ? u : null;
  }
  function onParsed(c, url) {
    if (!V || !c.length) return;
    const han = c.filter(x => HAN.test(x.t)).length / c.length;
    if (han > 0.5) {
      const z = c.filter(x => HAN.test(x.t)).map(x => ({ s: x.s, e: x.e, zh: zhPart(x.t), en: enPart(x.t) }));
      if (V.mode === 'full' && V.cues.length >= z.length) return;
      V.cues = z; V.mode = 'full'; V.base = null; mergeEn(); renderList(); renderDiff(); status(''); dirty(); tick();
      if (url && !V.en.length && !V.triedEn && !z.some(q => q.en)) { V.triedEn = true; const u = enVariant(url); if (u) send('fetch', { url: u }); }
    } else if (han < 0.1 && c.length > 3) {
      V.en = c; mergeEn(); renderList(); setCur(V.idx, true);
    }
  }
  function mergeEn() {
    if (!V.en.length) return;
    for (const c of V.cues) { const o = V.en.filter(x => x.s < c.e - 0.05 && x.e > c.s + 0.05).map(x => x.t.replace(/\n/g, ' ')); if (o.length) c.en = o.join(' '); }
  }
  // Subtitle tracks the player has handed to the browser (Viki and others).
  setInterval(() => {
    const v = video(); if (!V || !v || !v.textTracks) return;
    for (const tr of v.textTracks) {
      if (!tr.cues || !tr.cues.length) continue;
      const key = tr.label + '|' + tr.language + '|' + tr.cues.length;
      if (V.tt.has(key)) continue; V.tt.add(key);
      onParsed([...tr.cues].map(q => ({ s: q.startTime, e: q.endTime, t: lines(q.text || '').join('\n') })).filter(q => q.t), '');
    }
  }, 1500);
  // Last resort: read the captions shown on screen.
  let lastCap = '';
  setInterval(() => {
    if (!V || V.mode !== 'live') return;
    const txt = [...document.querySelectorAll(CAPSEL)].map(s => s.textContent).join(' ').replace(/\s+/g, ' ').trim();
    if (!txt || txt === lastCap || !HAN.test(txt) || txt.length > 120) return;
    lastCap = txt;
    const v = video(), t = v ? v.currentTime : 0, prev = V.cues[V.cues.length - 1];
    if (prev && prev.e > t) prev.e = t;
    V.cues.push({ s: t, e: t + 4, zh: zhPart(txt) || txt, en: '' });
    status(''); renderList(); setCur(V.cues.length - 1, true);
  }, 300);

  /* ---------- YouTube caption list ---------- */
  const withFmt = u => (/[?&]fmt=/.test(u) ? u.replace(/([?&])fmt=[^&]*/, '$1fmt=json3') : u + '&fmt=json3');
  function onInfo(d) {
    if (!V || !IS_YT) return;
    if (d.vid && d.vid !== V.vid) { if (V.tries++ < 10) setTimeout(() => send('info'), 700); return; }
    V.title = d.title || ''; V.author = d.author || '';
    const tr = d.tracks || [];
    const rank = t => (t.kind === 'asr' ? 10 : 0) + (/hans|cn|sg/i.test(t.lang) || /^zh$/i.test(t.lang) ? 0 : /hant|tw|hk|mo/i.test(t.lang) ? 3 : 1);
    const z = tr.filter(t => /^zh/i.test(t.lang)).sort((a, b) => rank(a) - rank(b))[0];
    if (!z) { V.mode = 'live'; status('This video has no Chinese subtitles. If the CC menu offers auto-translate to Chinese, turn that on; otherwise try another video.'); return; }
    send('fetch', { url: withFmt(z.url) });
    const en = tr.find(t => /^en/i.test(t.lang) && t.kind !== 'asr') || tr.find(t => /^en/i.test(t.lang));
    if (en) send('fetch', { url: withFmt(en.url) }); else V.wantTl = true;
  }
  function onYtTrack(d) {
    if (!V || !IS_YT || (d.vid && d.vid !== V.vid)) return;
    const c = [];
    for (const ev of d.events || []) {
      if (!ev.segs) continue;
      const t = ev.segs.map(s => s.utf8 || '').join('').replace(/\s*\n+\s*/g, ' ').trim();
      if (t) c.push({ s: (ev.tStartMs || 0) / 1000, e: ((ev.tStartMs || 0) + (ev.dDurationMs || 2500)) / 1000, t });
    }
    if (!c.length) return;
    if ((d.tlang && /^en/i.test(d.tlang)) || (/^en/i.test(d.lang) && !d.tlang)) { V.en = c; mergeEn(); renderList(); setCur(V.idx, true); return; }
    if (/^zh/i.test(d.lang) && (!d.tlang || /^zh/i.test(d.tlang))) {
      onParsed(c, '');
      if (V.wantTl && !V.en.length) { V.wantTl = false; send('fetch', { url: withFmt(d.url).replace(/&tlang=[^&]*/, '') + '&tlang=en' }); }
    }
  }

  /* ---------- panel ---------- */
  function host() { return document.fullscreenElement || document.body; }
  function mountPanel() {
    removePanel();
    let anchor = null;
    if (IS_YT) {
      anchor = document.querySelector('ytd-watch-flexy #below');
      if (!anchor) { setTimeout(() => { if (V && !panel) mountPanel(); }, 500); return; }
    }
    panel = document.createElement('div');
    panel.id = 'hzr';
    if (!IS_YT) panel.className = 'hz-float';
    panel.innerHTML = `<div class="hz-top"><span class="hz-logo">字</span><b>Hanzi Reader</b><span class="hz-status"></span><span class="hz-sp"></span>
      <button data-a="ap"></button><button data-a="py"></button><button data-a="en"></button><a class="hz-nb" href="${SITE}#notebook" target="_blank" rel="noopener">My notebook ↗</a>${IS_YT ? '' : '<button data-a="min" class="hz-minb" aria-label="Minimise"></button>'}</div>
      <div class="hz-body"><div class="hz-diff" hidden></div><div class="hz-cur"><div class="hz-zh"></div><div class="hz-en"></div></div>
      <div class="hz-ctl"><button data-a="prev">⏮ Previous</button><button data-a="rep">↻ Replay</button><button data-a="next">Next ⏭</button><button data-a="quiz" class="hz-qbtn">✎ Quiz me</button><span class="hz-count"></span></div>
      <div class="hz-pop" hidden></div>
      <details class="hz-tl"><summary>Transcript</summary><div class="hz-list"></div></details></div><div class="hz-quiz" hidden></div>`;
    if (IS_YT) anchor.prepend(panel); else host().appendChild(panel);
    panel.addEventListener('click', onClick);
    syncButtons(); renderList();
  }
  document.addEventListener('fullscreenchange', () => { if (panel && !IS_YT) host().appendChild(panel); });
  function removePanel() { if (panel) panel.remove(); panel = null; }
  const $ = s => panel && panel.querySelector(s);
  function status(t) { const s = $('.hz-status'); if (s) s.textContent = t; }
  function syncButtons() {
    if (!panel) return;
    $('[data-a=ap]').textContent = 'Auto-pause: ' + (prefs.ap ? 'on' : 'off');
    $('[data-a=py]').textContent = 'Pinyin: ' + (prefs.py ? 'on' : 'off');
    $('[data-a=en]').textContent = 'English: ' + prefs.en;
    const mb = $('[data-a=min]'); if (mb) mb.textContent = prefs.min ? '▢' : '–';
    panel.classList.toggle('hz-min', !IS_YT && prefs.min);
    panel.classList.toggle('hz-nopy', !prefs.py);
    const en = $('.hz-en'); if (en) en.className = 'hz-en' + (prefs.en === 'blurred' ? ' hz-blur' : prefs.en === 'hidden' ? ' hz-hide' : '');
  }
  function ruby(line) {
    return [...line].map((c, i) => HAN.test(c)
      ? `<ruby class="hz-h${SEEN.has(c) || LOCAL[c] ? '' : ' hz-new'}${KNOWN.has(c) ? ' hz-known' : ''}" data-c="${c}" data-i="${i}">${c}<rt>${esc(PY[c] || '')}</rt></ruby>`
      : esc(c)).join('');
  }
  function renderList() {
    const l = $('.hz-list'); if (!l || !V) return;
    l.innerHTML = V.cues.map((c, i) => `<div class="hz-ln${i === V.idx ? ' on' : ''}" data-ln="${i}"><span>${fmt(c.s)}</span><div><div class="hz-lz">${esc(c.zh)}</div>${c.en ? `<div class="hz-le">${esc(c.en)}</div>` : ''}</div></div>`).join('');
    const n = $('.hz-count'); if (n) n.textContent = V.cues.length ? V.cues.length + ' lines' + (V.mode === 'live' ? ' so far' : '') : '';
  }
  function setCur(i, force) {
    if (!V || !panel || (i === V.idx && !force)) return;
    const old = $(`.hz-ln[data-ln="${V.idx}"]`); if (old) old.classList.remove('on');
    V.idx = i; const c = V.cues[i]; if (!c) return;
    $('.hz-zh').innerHTML = ruby(c.zh);
    $('.hz-en').textContent = c.en || '';
    const row = $(`.hz-ln[data-ln="${i}"]`);
    if (row) { row.classList.add('on'); const l = $('.hz-list'); if (l && l.parentElement.open) l.scrollTop = row.offsetTop - l.offsetTop - l.clientHeight / 3; }
    if (!V.logged.has(i)) { V.logged.add(i); logLine(c); }
  }
  function cueAt(t) { const C = V.cues; let lo = 0, hi = C.length - 1, r = -1; while (lo <= hi) { const k = (lo + hi) >> 1; if (C[k].s <= t + 0.05) { r = k; lo = k + 1; } else hi = k - 1; } return r; }
  function tick() {
    const v = video(); if (!V || !v || V.mode !== 'full' || !V.cues.length) return;
    const t = v.currentTime, i = cueAt(t); setCur(i);
    const c = V.cues[i];
    if (prefs.ap && c && !v.paused && V.lp !== i && t >= c.e - 0.08 && t < c.e + 0.6) { ctl.pause(); V.lp = i; }
  }
  function loop() { cancelAnimationFrame(raf); const step = () => { tick(); const v = video(); if (v && !v.paused) raf = requestAnimationFrame(step); }; step(); }
  document.addEventListener('play', e => { if (e.target && e.target.tagName === 'VIDEO') loop(); }, true);
  document.addEventListener('seeked', e => { if (e.target && e.target.tagName === 'VIDEO') tick(); }, true);
  function jump(i) {
    if (!V || !V.cues.length) return;
    i = Math.max(0, Math.min(V.cues.length - 1, i)); V.lp = -1; ctl.seek(V.cues[i].s + 0.01); setTimeout(ctl.play, NAME === 'Netflix' ? 150 : 0);
  }

  /* ---------- sound and character card ---------- */
  let zhVoice = null;
  const pickVoice = () => { const vs = speechSynthesis.getVoices(); zhVoice = vs.find(x => /^zh[-_]CN/i.test(x.lang)) || vs.find(x => /^(zh|cmn)/i.test(x.lang)) || null; };
  try { pickVoice(); speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {}
  function say(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; if (zhVoice) u.voice = zhVoice; u.rate = 0.8; speechSynthesis.speak(u); } catch (e) {} }
  /* dictionary: CC-CEDICT, CC BY-SA 4.0 */
  const DICT = {}, dwait = {};
  function dshard(w) { const n = w.codePointAt(0) % 64; if (DICT[n]) return Promise.resolve(DICT[n]);
    return dwait[n] = dwait[n] || fetch(chrome.runtime.getURL('dict/s' + String(n).padStart(2, '0') + '.json')).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => (DICT[n] = d)); }
  async function lookup(w) { const d = await dshard(w); return Array.isArray(d[w]) ? d[w] : null; }
  async function wordsAt(text, i) { const a = [...text], out = [];
    for (let L = 4; L >= 2; L--) for (let j = Math.max(0, i - L + 1); j <= i && j + L <= a.length; j++) {
      const w = a.slice(j, j + L); if (!w.every(c => HAN.test(c))) continue; const k = w.join('');
      if (out.some(o => o.w.includes(k))) continue; const r = await lookup(k); if (r) out.push({ w: k, r }); }
    return out.slice(0, 3); }
  const rows = (r, p) => [...r].sort((a, b) => (b[0] === p) - (a[0] === p)).slice(0, 3).map(([py, d]) => `<div><b class="hz-mpy">${esc(py)}</b> ${esc(d)}</div>`).join('');
  async function meaning(c, i) {
    const box = $('.hz-mean'); if (!box) return;
    const cue = V && V.cues[V.idx], ctxt = cue ? cue.zh : '';
    const [r, ws] = await Promise.all([lookup(c), ctxt && i >= 0 ? wordsAt(ctxt, i) : Promise.resolve([])]);
    if (!box.isConnected || box.dataset.c !== c) return;
    box.innerHTML = (r ? rows(r, PY[c] || '') : '<div class="hz-where">No dictionary entry.</div>')
      + (ws.length ? '<div class="hz-where" style="margin-top:6px;font-weight:800">Words it makes here</div>' + ws.map(o => `<div class="hz-wrow"><button data-say="${o.w}" class="hz-w">${o.w}</button><div>${rows(o.r.slice(0, 2), '')}</div></div>`).join('') : '')
      + '<div class="hz-where" style="font-size:10px;margin-top:4px">Definitions: CC-CEDICT, CC BY-SA 4.0</div>';
  }
  function card(c, i) {
    const pop = $('.hz-pop'); ctl.pause();
    const where = SEEN.has(c) ? 'Already in your notebook' : LOCAL[c] ? 'New: it goes into your notebook when you open the site' : 'New character';
    pop.innerHTML = `<div class="hz-big">${c}</div><div><div class="hz-py">${esc(PY[c] || '')}</div><div class="hz-where">${where}${KNOWN.has(c) ? ' · 优 mastered' : ''}${LOCAL[c] ? ' · seen ' + LOCAL[c] + '× this session' : ''}</div>
      <div class="hz-mean" data-c="${c}">Looking up…</div>
      <div class="hz-row"><button data-say="${c}">🔊 Play sound</button><button data-a="close">Close</button></div></div>`;
    pop.hidden = false; say(c); meaning(c, i);
  }
  function onClick(e) {
    e.stopPropagation();
    const t = e.target;
    const h = t.closest('ruby[data-c]'); if (h) { card(h.dataset.c, h.closest('.hz-zh') ? +h.dataset.i : -1); return; }
    const s = t.closest('[data-say]'); if (s) { say(s.dataset.say); return; }
    const ln = t.closest('[data-ln]'); if (ln) { jump(+ln.dataset.ln); return; }
    const a = t.closest('[data-a]'); if (!a) { if (t.closest('.hz-en')) t.closest('.hz-en').classList.remove('hz-blur'); return; }
    const k = a.dataset.a;
    if (k === 'ap') prefs.ap = !prefs.ap;
    if (k === 'py') prefs.py = !prefs.py;
    if (k === 'min') prefs.min = !prefs.min;
    if (k === 'en') { const o = ['shown', 'blurred', 'hidden']; prefs.en = o[(o.indexOf(prefs.en) + 1) % 3]; }
    if (k === 'prev') jump(V.idx - 1);
    if (k === 'rep') jump(V.idx);
    if (k === 'next') jump(V.idx + 1);
    if (k === 'close') { $('.hz-pop').hidden = true; return; }
    if (k === 'quiz') { startQuiz(); return; }
    if (k === 'qo') { answer(+a.dataset.i); return; }
    if (k === 'qnext') { Q.i++; renderQ(); return; }
    if (k === 'qclose') { closeQuiz(); return; }
    if (k === 'qhint') { const h = $('.hz-qh'); if (h) h.hidden = false; return; }
    if (['ap', 'py', 'en', 'min'].includes(k)) { savePrefs(); syncButtons(); }
  }
  document.addEventListener('keydown', e => {
    if (!panel || !V || !V.cues.length || /INPUT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable || !e.shiftKey) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); jump(V.idx - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); jump(V.idx + 1); }
    else if (e.key === 'R' || e.key === 'r') { e.preventDefault(); e.stopPropagation(); jump(V.idx); }
  }, true);

  /* ---------- saving for the notebook ---------- */
  let buf = { c: {}, lines: 0 }, ft = 0, qbuf = [], doneBuf = {};
  const itemId = () => PFX + String(V.vid).replace(/[^\w-]/g, '').slice(0, 40);
  function logLine(c) {
    const id = itemId(); buf.lines++;
    for (const ch of c.zh) {
      if (!HAN.test(ch)) continue;
      const x = buf.c[ch] || (buf.c[ch] = { n: 0, s: {}, f: Date.now() });
      x.n++; x.s[id] = (x.s[id] || 0) + 1; LOCAL[ch] = (LOCAL[ch] || 0) + 1;
    }
    dirty();
  }
  function dirty() { clearTimeout(ft); ft = setTimeout(flush, 1500); }
  function itemOf() {
    if (!V.title) V.title = pageTitle();
    return {
      id: itemId(), kind: 'show', genre: NAME, title: V.title.slice(0, 200), tn: '',
      by: NAME + (V.author ? ' · ' + V.author.slice(0, 80) : ''), blurb: V.cues.length + ' subtitle lines', level: 1,
      cues: V.cues.slice(0, 4000).map(c => ({ s: +c.s.toFixed(2), e: +c.e.toFixed(2), zh: c.zh.slice(0, 300), en: (c.en || '').slice(0, 300) })),
      src: IS_YT ? { type: 'yt', id: V.vid } : { type: 'ext', url: location.origin + location.pathname }
    };
  }
  function flush() {
    const b = buf; buf = { c: {}, lines: 0 };
    const qz = qbuf, dn = doneBuf; qbuf = []; doneBuf = {};
    const item = V && V.cues.length ? itemOf() : null;
    chrome.storage.local.get('pending', r => {
      const p = r.pending || {}; p.c = p.c || {}; p.items = p.items || {}; p.days = p.days || []; p.lines = p.lines || 0;
      for (const [ch, x] of Object.entries(b.c)) {
        const y = p.c[ch] || (p.c[ch] = { n: 0, s: {}, f: x.f });
        y.n += x.n; for (const [id, n] of Object.entries(x.s)) y.s[id] = (y.s[id] || 0) + n;
      }
      p.lines += b.lines;
      const d = new Date(), dy = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      if (b.lines && !p.days.includes(dy)) p.days.push(dy);
      if (item) p.items[item.id] = item;
      p.quiz = (p.quiz || []).concat(qz).slice(-2000); p.done = Object.assign(p.done || {}, dn);
      chrome.storage.local.set({ pending: p });
    });
  }
  addEventListener('pagehide', flush);

  /* ---------- difficulty ---------- */
  const LVN = [null, 'Beginner', 'Elementary', 'Intermediate', 'Upper-intermediate', 'Advanced'];
  function renderDiff() {
    const d = $('.hz-diff'); if (!d || !V) return;
    if (V.mode !== 'full' || !V.cues.length) { d.hidden = true; return; }
    if (!V.base) V.base = new Set([...SEEN, ...Object.keys(LOCAL)]);
    const tok = []; for (const c of V.cues) for (const ch of c.zh) if (HAN.test(ch)) tok.push(ch);
    const uq = [...new Set(tok)], u = uq.length, lv = u < 120 ? 1 : u < 300 ? 2 : u < 550 ? 3 : u < 900 ? 4 : 5;
    let k = 0; for (const c of tok) if (V.base.has(c)) k++;
    const pct = tok.length ? Math.round(100 * k / tok.length) : 0, nw = uq.filter(c => !V.base.has(c)).length;
    d.hidden = false;
    d.innerHTML = `<span class="hz-lv hz-l${lv}">Level ${lv} · ${LVN[lv]}</span> ` + (V.base.size
      ? `You know <b>${pct}%</b> of its characters · <b>${nw}</b> new <span class="hz-fit">${pct >= 85 ? 'Good fit' : pct >= 65 ? 'A bit of a challenge' : 'A stretch for now'}</span>`
      : `${u} different characters · open your notebook site once to see how many you already know`);
  }

  /* ---------- end-of-video quiz ---------- */
  let Q = null, SYL = null;
  const strip = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ü/g, 'v');
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function sylIndex() { if (SYL) return SYL; SYL = {}; for (const p of Object.values(PY)) { const k = strip(p); (SYL[k] = SYL[k] || new Set()).add(p); } return SYL; }
  function mk(c, t, sent, pool) {
    const py = PY[c] || '', tp = strip(py);
    const ok = x => x !== c && PY[x] && strip(PY[x]) !== tp;
    if (t === 'pinyin') {
      const o = TONE ? shuffle([...(sylIndex()[tp] || [])].filter(p => p !== py)).slice(0, 2) : [];
      const used = new Set([tp, ...o.map(strip)]);
      const more = shuffle(pool.filter(ok)).concat(shuffle([...SEEN].filter(ok)));
      for (const x of more) { if (o.length >= 3) break; const p = PY[x]; if (!o.includes(p) && (TONE || !used.has(strip(p)))) { o.push(p); used.add(strip(p)); } }
      return { c, t, py, ans: py, opts: shuffle([py, ...o]), sent };
    }
    let d = shuffle(pool.filter(ok)).slice(0, 3);
    if (d.length < 3) d = d.concat(shuffle([...SEEN].filter(x => ok(x) && !d.includes(x))).slice(0, 3 - d.length));
    if (d.length < 3) d = d.concat(shuffle([...'人大小天日月山水火口手我你他好学生中国家'].filter(x => ok(x) && !d.includes(x))).slice(0, 3 - d.length));
    return { c, t, py, ans: c, opts: shuffle([c, ...d]), sent };
  }
  function startQuiz() {
    if (!V || !V.cues.length) { flash('Subtitles haven’t loaded yet.'); return; }
    const watched = [...V.logged].map(i => V.cues[i]).filter(Boolean);
    const freq = {}; for (const c of watched) for (const ch of c.zh) if (HAN.test(ch) && PY[ch]) freq[ch] = (freq[ch] || 0) + 1;
    const pool = Object.keys(freq);
    if (watched.length < 3 || pool.length < 4) { flash('Watch a few more lines first, then take the quiz.'); return; }
    const sc = c => (KNOWN.has(c) ? 0 : 3) + (QS[c] ? 1.5 : 0) + Math.min(2, freq[c] / 2) + Math.random() * 2.5;
    const pick = pool.map(c => [c, sc(c)]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]);
    const T = ['listen', 'pinyin', 'blank'];
    Q = { qs: shuffle(pick).map((c, i) => {
      const sent = watched.find(q => q.zh.includes(c) && [...q.zh].filter(x => HAN.test(x)).length >= 3);
      let t = T[i % 3]; if (t === 'blank' && !sent) t = 'pinyin';
      return mk(c, t, sent, pool);
    }), i: 0, res: [], newM: [], lost: [], ans: false };
    ctl.pause(); $('.hz-body').hidden = true; $('.hz-quiz').hidden = false; renderQ();
  }
  function flash(t) { const s = $('.hz-status'); if (!s) return; s.textContent = t; setTimeout(() => { if (s.textContent === t) s.textContent = ''; }, 4000); }
  function renderQ() {
    const q = Q.qs[Q.i], n = Q.qs.length, box = $('.hz-quiz');
    if (!q) return endQuiz();
    let pr = '';
    if (q.t === 'listen') pr = `<p class="hz-qk">Listen. Which character is it?</p><button class="hz-play" data-say="${q.c}">🔊 Play sound</button> <button data-a="qhint">Show pinyin</button> <span class="hz-qh" hidden>${esc(q.py)}</span>`;
    if (q.t === 'pinyin') pr = `<p class="hz-qk">How do you say this character?</p><div class="hz-qchar">${q.c}</div>`;
    if (q.t === 'blank') pr = `<p class="hz-qk">Which character fills the gap?</p><p class="hz-qsent">${esc(q.sent.zh).split(q.c).join('<u>　</u>')}</p>${q.sent.en ? `<p class="hz-qen">${esc(q.sent.en)}</p>` : ''}`;
    box.innerHTML = `<div class="hz-qtop"><b>Video quiz · ${Q.i + 1} of ${n}</b><button data-a="qclose">Quit</button></div><div class="hz-qbar"><i style="width:${100 * Q.i / n}%"></i></div>${pr}
      <div class="hz-qopts${q.t === 'pinyin' ? ' py' : ''}">${q.opts.map((o, k) => `<button class="hz-qo" data-a="qo" data-i="${k}">${esc(o)}</button>`).join('')}</div><div class="hz-qfb"></div>`;
    Q.ans = false; if (q.t === 'listen') say(q.c);
  }
  function answer(k) {
    if (!Q || Q.ans) return; Q.ans = true;
    const q = Q.qs[Q.i], ok = q.opts[k] === q.ans; let note = '';
    panel.querySelectorAll('.hz-qo').forEach((b, j) => { b.disabled = true; if (q.opts[j] === q.ans) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
    if (ok) { QS[q.c] = (QS[q.c] || 0) + 1; if (QS[q.c] >= 2 && !KNOWN.has(q.c)) { KNOWN.add(q.c); Q.newM.push(q.c); note = ' Mastered! 优'; } else if (!KNOWN.has(q.c)) note = ' One more correct quiz answer to master it.'; }
    else { if (KNOWN.has(q.c)) { KNOWN.delete(q.c); Q.lost.push(q.c); note = ' It goes back to “learning”.'; } QS[q.c] = 0; }
    Q.res.push({ c: q.c, ok }); qbuf.push({ c: q.c, ok }); dirty(); say(q.c);
    $('.hz-qfb').innerHTML = `<div class="hz-fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Correct!' : 'Not quite.'}</b> ${q.c} is read <b>${esc(q.py)}</b>.${note}</div><button class="hz-next" data-a="qnext">${Q.i + 1 < Q.qs.length ? 'Next question' : 'See results'}</button>`;
  }
  function endQuiz() {
    const n = Q.res.length, k = Q.res.filter(r => r.ok).length, pct = n ? k / n : 0;
    if (n) { doneBuf[itemId()] = 1; dirty(); }
    const [st, en] = pct >= 0.9 ? ['优秀', 'Excellent!'] : pct >= 0.7 ? ['良好', 'Good job!'] : pct >= 0.5 ? ['及格', 'You passed!'] : ['加油', 'Keep going!'];
    $('.hz-quiz').innerHTML = `<div class="hz-qend"><div class="hz-stamp">${st}</div><div><div class="hz-qscore">${k} / ${n} · ${en}</div>
      ${Q.newM.length ? `<p>Newly mastered: <b class="hz-cn">${Q.newM.join(' ')}</b></p>` : ''}${Q.lost.length ? `<p>Back to learning: <b class="hz-cn">${Q.lost.join(' ')}</b></p>` : ''}
      <p class="hz-qen">Results go into your notebook the next time you open your Hanzi Reader site. A character is mastered after two quizzes in a row.</p>
      <div class="hz-row"><a href="${SITE}#notebook" target="_blank" rel="noopener">Open my notebook ↗</a><button data-a="qclose">Back to the video</button></div></div></div>`;
  }
  function closeQuiz() { Q = null; $('.hz-quiz').hidden = true; $('.hz-body').hidden = false; }
  document.addEventListener('ended', e => {
    if (!e.target || e.target.tagName !== 'VIDEO' || !V || V.mode === 'wait' || Q || !panel) return;
    if ([...V.logged].length < 3) return;
    $('.hz-zh').innerHTML = `<span class="hz-endmsg">That’s the end! 看完了！</span> <button data-a="quiz" class="hz-qbtn">✎ Take the quiz</button>`;
    $('.hz-en').textContent = '';
  }, true);

  /* ---------- navigation ---------- */
  if (IS_YT) document.addEventListener('yt-navigate-finish', start);
  let lastHref = location.href;
  setInterval(() => { if (location.href !== lastHref) { lastHref = location.href; if (V && V.cues.length) flush(); setTimeout(start, 800); } }, 1000);
  chrome.storage.onChanged.addListener(ch => {
    if (ch.prefs && ch.prefs.newValue && ch.prefs.newValue.on !== prefs.on) { prefs.on = ch.prefs.newValue.on; start(); }
    if (ch.seen) { SEEN = new Set(ch.seen.newValue || []); if (V) { V.base = null; renderDiff(); } }
    if (ch.known) KNOWN = new Set(ch.known.newValue || []);
    if (ch.qs) QS = ch.qs.newValue || {};
    if (ch.tone) TONE = !!ch.tone.newValue;
  });
})();
