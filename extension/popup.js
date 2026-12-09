chrome.storage.local.get(['pending', 'inflight', 'seen', 'lastSync', 'prefs'], r => {
  const chars = new Set([...Object.keys((r.pending || {}).c || {}), ...Object.keys((r.inflight || {}).c || {})]);
  const vids = new Set([...Object.keys((r.pending || {}).items || {}), ...Object.keys((r.inflight || {}).items || {})]);
  document.getElementById('wait').textContent = chars.size;
  document.getElementById('vids').textContent = vids.size ? vids.size + (vids.size === 1 ? ' video' : ' videos') + ' to add to your Screening room' : '';
  document.getElementById('seen').textContent = (r.seen || []).length;
  document.getElementById('last').textContent = r.lastSync ? 'Last synced ' + new Date(r.lastSync).toLocaleString() : 'Not synced yet. Open your notebook site once.';
  const prefs = Object.assign({ ap: true, py: true, en: 'shown', on: true }, r.prefs || {});
  const tog = document.getElementById('tog');
  const label = () => { tog.textContent = prefs.on ? 'Turn off on video sites' : 'Turn on on video sites'; };
  label();
  tog.onclick = () => { prefs.on = !prefs.on; chrome.storage.local.set({ prefs }); label(); };
});
