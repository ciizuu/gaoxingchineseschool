// Runs inside the video site's own page. It spots subtitle files as the player loads them
// (WebVTT, SRT, TTML/DFXP, YouTube json3), lists YouTube's caption tracks, and drives
// Netflix's player (Netflix breaks if the video element is seeked directly).
(() => {
  const post = (type, data) => window.postMessage({ __hz: 1, type, data }, '*');
  const isYT = location.hostname.endsWith('youtube.com');
  const MAX = 4e6;
  const seenHosts = new Set();
  const ytCap = u => isYT && String(u || '').includes('/api/timedtext');
  const textual = ct => /text|xml|vtt|ttml|srt|subrip/i.test(ct || '');
  const looksSub = t => {
    const h = t.slice(0, 3000);
    return /^﻿?\s*WEBVTT/.test(t) || (/<tt[\s>:]/.test(h) && /<(\w+:)?p[\s>]/.test(t)) || /\d{1,2}:\d{2}[,.]\d{3}\s*-->\s*/.test(h);
  };

  function ytHandle(url, text) {
    try {
      const u = new URL(url, location.href), j = JSON.parse(text);
      post('track', { url: u.href, lang: u.searchParams.get('lang') || '', tlang: u.searchParams.get('tlang') || '', vid: u.searchParams.get('v') || '', events: j.events || [] });
    } catch (e) {}
  }
  function got(url, text) {
    if (!text || text.length > MAX) return;
    if (ytCap(url)) return ytHandle(url, text);
    if (looksSub(text)) {
      try { seenHosts.add(new URL(url, location.href).host); } catch (e) {}
      post('subs', { url: String(url || ''), text });
    }
  }

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : args[0] && args[0].url;
      const ct = res.headers.get('content-type') || '', cl = +(res.headers.get('content-length') || 0);
      if (ytCap(url) || textual(ct) || (/octet-stream/i.test(ct) && cl > 0 && cl < MAX)) res.clone().text().then(t => got(url, t)).catch(() => {});
    } catch (e) {}
    return res;
  };
  const open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.__hzu = String(u); return open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', () => {
      try {
        const ct = this.getResponseHeader('content-type') || '', rt = this.responseType;
        if (!(ytCap(this.__hzu) || textual(ct) || /octet-stream/i.test(ct))) return;
        if (rt === '' || rt === 'text') got(this.__hzu, this.responseText);
        else if (rt === 'arraybuffer' && this.response && this.response.byteLength < MAX) {
          const head = new TextDecoder().decode(new Uint8Array(this.response, 0, Math.min(200, this.response.byteLength)));
          if (/WEBVTT|<\?xml|<tt|-->/.test(head)) got(this.__hzu, new TextDecoder().decode(this.response));
        }
      } catch (e) {}
    });
    return send.apply(this, arguments);
  };

  function nf(fn) {
    try {
      const vp = window.netflix.appContext.state.playerApp.getAPI().videoPlayer;
      const ids = vp.getAllPlayerSessionIds(), p = vp.getVideoPlayerBySessionId(ids[ids.length - 1]);
      if (p) { fn(p); return true; }
    } catch (e) {}
    return false;
  }
  const bigVideo = () => [...document.querySelectorAll('video')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];

  window.addEventListener('message', async e => {
    if (e.source !== window || !e.data || e.data.__hzc !== 1) return;
    const d = e.data;
    if (d.type === 'fetch') {
      let ok = ytCap(d.url);
      try { ok = ok || seenHosts.has(new URL(d.url, location.href).host); } catch (err) {}
      if (!ok) return;
      try { const same = new URL(d.url, location.href).origin === location.origin; const r = await origFetch(d.url, { credentials: same ? 'include' : 'omit' }); if (r.ok) got(d.url, await r.text()); } catch (err) {}
    }
    if (d.type === 'seek' && isFinite(d.t)) { if (!nf(p => p.seek(Math.round(d.t * 1000)))) { const v = bigVideo(); if (v) v.currentTime = d.t; } }
    if (d.type === 'play') { if (!nf(p => p.play())) { const v = bigVideo(); if (v) v.play().catch(() => {}); } }
    if (d.type === 'pause') { if (!nf(p => p.pause())) { const v = bigVideo(); if (v) v.pause(); } }
    if (d.type === 'info' && isYT) {
      try {
        const p = document.getElementById('movie_player');
        const pr = (p && p.getPlayerResponse && p.getPlayerResponse()) || window.ytInitialPlayerResponse || {};
        const tr = (((pr.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks) || [];
        const vd = pr.videoDetails || {};
        post('info', { vid: vd.videoId || '', title: vd.title || '', author: vd.author || '', tracks: tr.map(t => ({ url: t.baseUrl, lang: t.languageCode || '', kind: t.kind || '' })) });
      } catch (err) { post('info', {}); }
    }
  });
})();
