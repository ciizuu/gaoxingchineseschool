// Runs in YouTube's own page. It reads the video's caption list and passes subtitle
// files to the extension: either ones it fetches, or ones the player itself loads when CC is on.
(() => {
  const post = (type, data) => window.postMessage({ __hz: 1, type, data }, '*');
  const isCap = u => typeof u === 'string' && u.includes('/api/timedtext');

  function handle(url, text) {
    try {
      const u = new URL(url, location.href);
      const j = JSON.parse(text);
      post('track', {
        url: u.href,
        lang: u.searchParams.get('lang') || '',
        tlang: u.searchParams.get('tlang') || '',
        kind: u.searchParams.get('kind') || '',
        vid: u.searchParams.get('v') || '',
        events: j.events || []
      });
    } catch (e) { /* not a json3 caption file */ }
  }

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : args[0] && args[0].url;
      if (isCap(url)) res.clone().text().then(t => handle(url, t)).catch(() => {});
    } catch (e) {}
    return res;
  };
  const open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) { this.__hzu = String(u); return open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function () {
    if (isCap(this.__hzu)) this.addEventListener('load', () => { try { handle(this.__hzu, this.responseText); } catch (e) {} });
    return send.apply(this, arguments);
  };

  window.addEventListener('message', async e => {
    if (e.source !== window || !e.data || e.data.__hzc !== 1) return;
    const d = e.data;
    if (d.type === 'fetch' && isCap(d.url)) {
      try {
        const r = await origFetch(d.url, { credentials: 'include' });
        const t = await r.text();
        if (t) handle(d.url, t); else post('fail', { url: d.url });
      } catch (err) { post('fail', { url: d.url }); }
    }
    if (d.type === 'info') {
      try {
        const p = document.getElementById('movie_player');
        const pr = (p && p.getPlayerResponse && p.getPlayerResponse()) || window.ytInitialPlayerResponse || {};
        const tr = (((pr.captions || {}).playerCaptionsTracklistRenderer || {}).captionTracks) || [];
        const vd = pr.videoDetails || {};
        post('info', {
          vid: vd.videoId || '', title: vd.title || '', author: vd.author || '',
          tracks: tr.map(t => ({ url: t.baseUrl, lang: t.languageCode || '', kind: t.kind || '' }))
        });
      } catch (err) { post('info', {}); }
    }
  });
})();
