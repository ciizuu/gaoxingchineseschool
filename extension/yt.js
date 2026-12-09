// Hanzi Reader panel under the YouTube player: interactive Chinese subtitles,
// pinyin, sound, English, auto-pause, transcript, and character logging for the notebook.
(() => {
  const HAN = /[㐀-鿿]/, PY = self.HZPY || {};
  const SITE = 'https://ciizuu.github.io/gaoxingchineseschool/';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = t => { t = Math.max(0, t | 0); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const prefs = { ap: true, py: true, en: 'shown', on: true };
  let SEEN = new Set(), KNOWN = new Set();
  const LOCAL = {};
  chrome.storage.local.get(['prefs', 'seen', 'known'], r => {
    Object.assign(prefs, r.prefs || {}); SEEN = new Set(r.seen || []); KNOWN = new Set(r.known || []);
    if (panel) syncButtons();
  });
  const savePrefs = () => chrome.storage.local.set({ prefs });

  let V = null, panel = null, raf = 0;
  const video = () => document.querySelector('#movie_player video') || document.querySelector('video');
  const send = (type, extra) => window.postMessage(Object.assign({ __hzc: 1, type }, extra || {}), '*');
  const withFmt = u => (/[?&]fmt=/.test(u) ? u.replace(/([?&])fmt=[^&]*/, '$1fmt=json3') : u + '&fmt=json3');

  window.addEventListener('message', e => {
    if (e.source !== window || !e.data || e.data.__hz !== 1) return;
    const { type, data } = e.data;
    if (type === 'info') onInfo(data || {});
    if (type === 'track') onTrack(data || {});
  });

  /* ---------- finding subtitles ---------- */
  function start() {
    const vid = location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
    if (!vid || !prefs.on) { removePanel(); V = null; return; }
    if (V && V.vid === vid && panel && document.contains(panel)) return;
    V = { vid, title: '', author: '', cues: [], en: [], mode: 'wait', idx: -1, lp: -1, logged: new Set(), tries: 0, wantTl: false };
    mountPanel();
    status('Looking for Chinese subtitles…');
    setTimeout(() => send('info'), 600);
    setTimeout(() => { if (V && V.vid === vid && !V.cues.length) { V.mode = 'live'; status('No Chinese subtitle file came through. Turn on Chinese subtitles (CC) in the player and the lines will appear here as they play.'); } }, 7000);
  }
  function pickZh(tr) {
    const rank = t => (t.kind === 'asr' ? 10 : 0) + (/hans|cn|sg/i.test(t.lang) || /^zh$/i.test(t.lang) ? 0 : /hant|tw|hk|mo/i.test(t.lang) ? 3 : 1);
    return tr.filter(t => /^zh/i.test(t.lang)).sort((a, b) => rank(a) - rank(b))[0];
  }
  function onInfo(d) {
    if (!V) return;
    if (d.vid && d.vid !== V.vid) { if (V.tries++ < 10) setTimeout(() => send('info'), 700); return; }
    V.title = d.title || document.title.replace(/ - YouTube$/, ''); V.author = d.author || '';
    const tr = d.tracks || [], z = pickZh(tr);
    if (!z) { V.mode = 'live'; status('This video has no Chinese subtitles. If the CC menu offers auto-translate to Chinese, turn that on; otherwise try another video.'); return; }
    send('fetch', { url: withFmt(z.url) });
    const en = tr.find(t => /^en/i.test(t.lang) && t.kind !== 'asr') || tr.find(t => /^en/i.test(t.lang));
    if (en) send('fetch', { url: withFmt(en.url) }); else V.wantTl = true;
  }
  function parse(events) {
    const out = [];
    for (const ev of events || []) {
      if (!ev.segs) continue;
      const t = ev.segs.map(s => s.utf8 || '').join('').replace(/\s*\n+\s*/g, ' ').trim();
      if (!t) continue;
      const s = (ev.tStartMs || 0) / 1000;
      out.push({ s, e: s + (ev.dDurationMs || 2500) / 1000, t });
    }
    return out.sort((a, b) => a.s - b.s);
  }
  function onTrack(d) {
    if (!V || (d.vid && d.vid !== V.vid)) return;
    const c = parse(d.events);
    if (!c.length) return;
    if ((d.tlang && /^en/i.test(d.tlang)) || (/^en/i.test(d.lang) && !d.tlang)) {
      V.en = c; mergeEn(); renderList(); setCur(V.idx, true); return;
    }
    if (/^zh/i.test(d.lang) && (!d.tlang || /^zh/i.test(d.tlang))) {
      const z = c.filter(x => HAN.test(x.t)).map(x => ({ s: x.s, e: x.e, zh: x.t, en: '' }));
      if (!z.length || (V.mode === 'full' && V.cues.length >= z.length)) return;
      V.cues = z; V.mode = 'full'; mergeEn(); renderList(); status(''); dirty();
      if (V.wantTl && !V.en.length) { V.wantTl = false; send('fetch', { url: withFmt(d.url).replace(/&tlang=[^&]*/, '') + '&tlang=en' }); }
      tick();
    }
  }
  function mergeEn() {
    if (!V.en.length) return;
    for (const c of V.cues) { const o = V.en.filter(x => x.s < c.e - 0.05 && x.e > c.s + 0.05).map(x => x.t); if (o.length) c.en = o.join(' '); }
  }
  // Fallback: read the captions YouTube is showing on screen.
  let lastCap = '';
  setInterval(() => {
    if (!V || V.mode !== 'live') return;
    const txt = [...document.querySelectorAll('.ytp-caption-segment')].map(s => s.textContent).join(' ').trim();
    if (!txt || txt === lastCap || !HAN.test(txt)) return;
    lastCap = txt;
    const v = video(), t = v ? v.currentTime : 0, prev = V.cues[V.cues.length - 1];
    if (prev && prev.e > t) prev.e = t;
    V.cues.push({ s: t, e: t + 4, zh: txt, en: '' });
    status(''); renderList(); setCur(V.cues.length - 1, true);
  }, 300);

  /* ---------- panel ---------- */
  function mountPanel() {
    removePanel();
    const anchor = document.querySelector('ytd-watch-flexy #below');
    if (!anchor) { setTimeout(() => { if (V && !panel) mountPanel(); }, 500); return; }
    panel = document.createElement('div');
    panel.id = 'hzr';
    panel.innerHTML = `<div class="hz-top"><span class="hz-logo">字</span><b>Hanzi Reader</b><span class="hz-status"></span><span class="hz-sp"></span>
      <button data-a="ap"></button><button data-a="py"></button><button data-a="en"></button><a class="hz-nb" href="${SITE}#notebook" target="_blank" rel="noopener">My notebook ↗</a></div>
      <div class="hz-cur"><div class="hz-zh"></div><div class="hz-en"></div></div>
      <div class="hz-ctl"><button data-a="prev">⏮ Previous line</button><button data-a="rep">↻ Replay line</button><button data-a="next">Next line ⏭</button><span class="hz-count"></span></div>
      <div class="hz-pop" hidden></div>
      <details class="hz-tl"><summary>Transcript</summary><div class="hz-list"></div></details>`;
    anchor.prepend(panel);
    panel.addEventListener('click', onClick);
    syncButtons(); renderList();
  }
  function removePanel() { if (panel) panel.remove(); panel = null; }
  const $ = s => panel && panel.querySelector(s);
  function status(t) { const s = $('.hz-status'); if (s) s.textContent = t; const z = $('.hz-zh'); if (z && t && (!V || !V.cues.length)) z.textContent = ''; }
  function syncButtons() {
    if (!panel) return;
    $('[data-a=ap]').textContent = 'Auto-pause: ' + (prefs.ap ? 'on' : 'off');
    $('[data-a=py]').textContent = 'Pinyin: ' + (prefs.py ? 'on' : 'off');
    $('[data-a=en]').textContent = 'English: ' + prefs.en;
    panel.classList.toggle('hz-nopy', !prefs.py);
    const en = $('.hz-en'); if (en) en.className = 'hz-en' + (prefs.en === 'blurred' ? ' hz-blur' : prefs.en === 'hidden' ? ' hz-hide' : '');
  }
  function ruby(line) {
    return [...line].map(c => HAN.test(c)
      ? `<ruby class="hz-h${SEEN.has(c) || LOCAL[c] ? '' : ' hz-new'}${KNOWN.has(c) ? ' hz-known' : ''}" data-c="${c}">${c}<rt>${esc(PY[c] || '')}</rt></ruby>`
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
    if (prefs.ap && c && !v.paused && V.lp !== i && t >= c.e - 0.08 && t < c.e + 0.6) { v.pause(); V.lp = i; }
  }
  function loop() { cancelAnimationFrame(raf); const step = () => { tick(); const v = video(); if (v && !v.paused) raf = requestAnimationFrame(step); }; step(); }
  document.addEventListener('play', e => { if (e.target && e.target.tagName === 'VIDEO') loop(); }, true);
  document.addEventListener('seeked', e => { if (e.target && e.target.tagName === 'VIDEO') tick(); }, true);
  function jump(i) {
    const v = video(); if (!V || !v || !V.cues.length) return;
    i = Math.max(0, Math.min(V.cues.length - 1, i)); V.lp = -1; v.currentTime = V.cues[i].s + 0.01; v.play().catch(() => {});
  }

  /* ---------- sound and character card ---------- */
  let zhVoice = null;
  const pickVoice = () => { const vs = speechSynthesis.getVoices(); zhVoice = vs.find(x => /^zh[-_]CN/i.test(x.lang)) || vs.find(x => /^(zh|cmn)/i.test(x.lang)) || null; };
  try { pickVoice(); speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {}
  function say(t) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-CN'; if (zhVoice) u.voice = zhVoice; u.rate = 0.8; speechSynthesis.speak(u); } catch (e) {} }
  function card(c) {
    const pop = $('.hz-pop'); const v = video(); if (v) v.pause();
    const where = SEEN.has(c) ? 'Already in your notebook' : LOCAL[c] ? 'New today: it goes into your notebook when you open the site' : 'New character';
    pop.innerHTML = `<div class="hz-big">${c}</div><div><div class="hz-py">${esc(PY[c] || '')}</div><div class="hz-where">${where}${KNOWN.has(c) ? ' · 优 mastered' : ''}${LOCAL[c] ? ' · seen ' + LOCAL[c] + '× in this session' : ''}</div>
      <div class="hz-row"><button data-say="${c}">🔊 Play sound</button><a href="https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=${encodeURIComponent(c)}" target="_blank" rel="noopener">Meaning ↗</a><button data-a="close">Close</button></div></div>`;
    pop.hidden = false; say(c);
  }
  function onClick(e) {
    const t = e.target;
    const h = t.closest('ruby[data-c]'); if (h) { card(h.dataset.c); return; }
    const s = t.closest('[data-say]'); if (s) { say(s.dataset.say); return; }
    const ln = t.closest('[data-ln]'); if (ln) { jump(+ln.dataset.ln); return; }
    const a = t.closest('[data-a]'); if (!a) { if (t.closest('.hz-en')) t.closest('.hz-en').classList.remove('hz-blur'); return; }
    const k = a.dataset.a;
    if (k === 'ap') prefs.ap = !prefs.ap;
    if (k === 'py') prefs.py = !prefs.py;
    if (k === 'en') { const o = ['shown', 'blurred', 'hidden']; prefs.en = o[(o.indexOf(prefs.en) + 1) % 3]; }
    if (k === 'prev') jump(V.idx - 1);
    if (k === 'rep') jump(V.idx);
    if (k === 'next') jump(V.idx + 1);
    if (k === 'close') { $('.hz-pop').hidden = true; return; }
    if (['ap', 'py', 'en'].includes(k)) { savePrefs(); syncButtons(); }
  }
  document.addEventListener('keydown', e => {
    if (!panel || !V || !V.cues.length || /INPUT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.shiftKey && e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); jump(V.idx - 1); }
    else if (e.shiftKey && e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); jump(V.idx + 1); }
    else if (e.shiftKey && (e.key === 'R' || e.key === 'r')) { e.preventDefault(); jump(V.idx); }
  }, true);

  /* ---------- saving for the notebook ---------- */
  let buf = { c: {}, lines: 0 }, ft = 0;
  function logLine(c) {
    const id = 'yt' + V.vid; buf.lines++;
    for (const ch of c.zh) {
      if (!HAN.test(ch)) continue;
      const x = buf.c[ch] || (buf.c[ch] = { n: 0, s: {}, f: Date.now() });
      x.n++; x.s[id] = (x.s[id] || 0) + 1; LOCAL[ch] = (LOCAL[ch] || 0) + 1;
    }
    dirty();
  }
  function dirty() { clearTimeout(ft); ft = setTimeout(flush, 1500); }
  function itemOf() {
    return {
      id: 'yt' + V.vid, kind: 'show', genre: 'YouTube', title: (V.title || 'YouTube video').slice(0, 200), tn: '',
      by: 'YouTube' + (V.author ? ' · ' + V.author.slice(0, 80) : ''), blurb: V.cues.length + ' subtitle lines', level: 1,
      cues: V.cues.slice(0, 4000).map(c => ({ s: +c.s.toFixed(2), e: +c.e.toFixed(2), zh: c.zh.slice(0, 300), en: (c.en || '').slice(0, 300) })),
      src: { type: 'yt', id: V.vid }
    };
  }
  function flush() {
    const b = buf; buf = { c: {}, lines: 0 };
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
      chrome.storage.local.set({ pending: p });
    });
  }
  addEventListener('pagehide', flush);

  /* ---------- navigation ---------- */
  document.addEventListener('yt-navigate-finish', start);
  chrome.storage.onChanged.addListener(ch => {
    if (ch.prefs && ch.prefs.newValue && ch.prefs.newValue.on !== prefs.on) { prefs.on = ch.prefs.newValue.on; start(); }
    if (ch.seen) SEEN = new Set(ch.seen.newValue || []);
    if (ch.known) KNOWN = new Set(ch.known.newValue || []);
  });
  start();
})();
