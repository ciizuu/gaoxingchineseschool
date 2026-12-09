// Runs on the Hanzi Reader website. Hands characters and videos saved on YouTube
// to the website's notebook, and gets back the list of characters already in it.
(() => {
  const root = document.documentElement;
  root.dataset.hzExt = '1';
  const empty = p => !p || (!Object.keys(p.c || {}).length && !Object.keys(p.items || {}).length && !p.lines && !(p.quiz || []).length && !Object.keys(p.done || {}).length);

  async function sendBatch() {
    const st = await chrome.storage.local.get(['pending', 'inflight']);
    let batch = st.inflight;
    if (!batch && !empty(st.pending)) {
      batch = Object.assign({ id: 'b' + Date.now() }, st.pending);
      await chrome.storage.local.set({ inflight: batch, pending: { c: {}, items: {}, lines: 0, days: [], quiz: [], done: {} } });
    }
    document.dispatchEvent(new CustomEvent('hanzi-ext-batch', { detail: JSON.stringify(batch || {}) }));
  }
  document.addEventListener('hanzi-site-ack', async e => {
    try {
      const d = JSON.parse(e.detail);
      const st = await chrome.storage.local.get('inflight');
      const upd = { seen: d.seen || [], known: d.known || [], qs: d.qs || {}, tone: !!d.tone, lastSync: Date.now() };
      if (st.inflight && st.inflight.id === d.id) upd.inflight = null;
      await chrome.storage.local.set(upd);
      if (upd.inflight === null) { const p = (await chrome.storage.local.get('pending')).pending; if (!empty(p)) sendBatch(); }
    } catch (err) {}
  });
  if (root.dataset.hzReady) sendBatch();
  else document.addEventListener('hanzi-site-ready', sendBatch, { once: true });
})();
